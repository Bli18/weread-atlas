# -*- coding: utf-8 -*-
"""WeRead Passport: turn your WeChat Reading (微信读书) history into a year-in-review page on your own computer.
Standard library only.

  python3 weread.py              open the page; paste your key there to fetch or update
  python3 weread.py --demo       open the page with made-up data, no key needed
  python3 weread.py --build      rebuild from data already fetched, offline
  python3 weread.py --sheets     same, and pack covers into sprite sheets (for static hosting; needs Pillow)
  python3 weread.py --share      same as --sheets, but books hidden in Settings are really left out of the files
  python3 weread.py --import F   add what a page exported from the hosted version holds to data/
  python3 weread.py --background stay open and update by itself as often as the page says (macOS)

This program never writes the key to a file. The browser keeps it only if you tick “remember”; with --background it is in
the macOS Keychain."""
import sys, json, subprocess, time, re, csv, math, ssl, gzip, base64, pathlib, threading, webbrowser, collections
import datetime as dt, urllib.request, urllib.error
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler

ROOT = pathlib.Path(__file__).resolve().parent
O = ROOT / 'site'
COPY = ROOT / 'copy'          # every word on the page: zh.txt and en.txt, compiled into site/text.js
EDITOR = COPY / '.editor'     # git-ignored marker: only a computer that has it gets the in-page text editor
LIMIT, GAP = 60, 5            # at most 60 requests per run, 5 s apart; WeRead starts refusing after about 100 in a row
CST = dt.timezone(dt.timedelta(hours=8))

day = lambda t: dt.datetime.fromtimestamp(int(t), CST).strftime('%Y-%m-%d') if t else ''
today = lambda: dt.datetime.now(CST).strftime('%Y-%m-%d')


def use(folder):
    global D, B, CV
    D, B, CV = folder, folder / 'books', folder / 'covers'


use(ROOT / 'data')


def load(p, default=None):
    return json.loads(p.read_text(encoding='utf-8')) if p.exists() else default


def save(p, o):
    p.parent.mkdir(parents=True, exist_ok=True)
    t = p.with_suffix('.tmp')
    t.write_text(json.dumps(o, ensure_ascii=False), encoding='utf-8')
    t.replace(p)


# ---------- fetching ----------
class Stop(Exception):
    """Stop and tell the reader why. Everything fetched so far is already saved.
    Messages are keys of copy/*.txt, so the page can show them in either language."""
    def __init__(self, key, **o):
        super().__init__(key)
        self.msg = [key, o]


def progress(i, shelf, notes, one):
    """How far a book has been read, in percent; None if unknown."""
    if (shelf.get(i) or {}).get('finishReading'):
        return 100
    got = ((one.get('progress') or {}).get('data') or {}).get('book')
    detail = (one.get('detail') or {}).get('data') or {}
    for v in ((notes.get(i) or {}).get('readingProgress'), (got or {}).get('progress'), detail.get('readingProgress')):
        if v is not None:
            return v
    return 0 if got is not None else None


def is_web(b):
    """Web novels: WeRead files them under these two top-level categories."""
    return (b.get('category') or '').startswith(('男生小说', '女生小说'))


def fetch(key, say, opener=urllib.request.urlopen, sleep=time.sleep):
    """Fetch what is missing or has changed, most wanted first. Returns how many items are still left.
    say() is told what is going on; say(new=1) means there is something new to draw."""
    n = 0

    def call(api, **p):
        nonlocal n
        for wait in (0, 30):
            if n >= LIMIT:
                raise Stop('limit')
            sleep(GAP + wait if n else 0)
            n += 1
            body = json.dumps({'api_name': api, 'skill_version': '1.0.7', **p}).encode()
            q = urllib.request.Request('https://i.weread.qq.com/api/agent/gateway', body,
                                       {'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json'})
            try:
                r = json.load(opener(q, timeout=30))
            except urllib.error.HTTPError as e:
                if e.code == 401:
                    raise Stop('错：Key')
                if e.code in (403, 499):      # 499 is WeRead's "too many requests"; pushing on ends in 403
                    raise Stop('错：太频繁')
                r = {'errcode': e.code}
            except (OSError, ValueError) as e:
                if isinstance(getattr(e, 'reason', e), ssl.SSLCertVerificationError):
                    raise Stop('错：证书')
                r = {'errcode': 'network'}
            if not r.get('errcode'):
                return r
        raise Stop('错：没回复', 代码=r.get('errcode'))

    say(msg='正在取书架')
    shelf_raw = call('/shelf/sync')
    save(D / 'shelf.json', shelf_raw)
    books, cur = [], None
    while True:
        r = call('/user/notebooks', count=1000, **({'lastSort': cur} if cur else {}))
        books += r.get('books') or []
        if not r.get('hasMore') or not r.get('books'):
            break
        cur = r['books'][-1]['sort']
    save(D / 'notebooks.json', {'books': books})

    # The latest year first, so there is something to look at after four requests
    say(msg='正在取统计')
    now, years = today(), load(D / 'years.json', {})
    total = call('/readdata/detail', mode='overall')
    due = sorted(((day(t)[:4], int(t)) for t, sec in (total.get('readTimes') or {}).items() if sec), reverse=True)
    due = [x for x in due if ((years.get(x[0]) or {}).get('fetched') or '') <= f'{x[0]}-12-31']      # a finished year is fetched only once

    def annual(y, t):
        years[y] = {**call('/readdata/detail', mode='annually', baseTime=t + 86400 * 160), 'fetched': now}
        save(D / 'years.json', years)
        due.remove((y, t))

    if due and due[0][0] >= max(years, default=''):
        annual(*due[0])

    # What is still missing, most wanted first. Settings decide what counts as finished and as reading
    fin_at, road_at, noweb = page_set()['fin'], page_set()['road'], settings()['noweb']
    shelf = {b['bookId']: b for b in shelf_raw['books']}
    notes = {x['bookId']: x for x in books}
    one = {}

    def far(i):
        return progress(i, shelf, notes, one[i]) or 0

    def plan():
        last, done, jobs = max(years, default=now[:4]), {}, [(2, -int(d[0]), d[0], 'year', d, 0, {}) for d in due]
        for y in sorted(years):
            for i in (years[y].get('shareInfo') or {}).get('finishReadingBookIds') or []:
                done[i] = y
        for i in [*shelf, *done]:
            if i not in one:
                one[i] = load(B / f'{i}.json', {})
        old = len(set(years) - {last} - {d[0] for d in due})
        steps = [[1, 1], [0, 0], [old, old + len(due)], [0, 0], [0, 0], [0, 0], [0, 0]]

        def want(step, sub, i, part, api, stamp, **p):
            steps[step][1] += 1
            if ((one[i].get(part) or {}).get('stamp')) == stamp:
                steps[step][0] += 1
            else:
                jobs.append((step, sub, i, part, api, stamp, p))

        for i, b in shelf.items():
            if not b.get('finishReading') and far(i) >= fin_at:
                done.setdefault(i, day(b.get('readUpdateTime'))[:4])
        for i, y in done.items():
            nb, new = notes.get(i) or {}, y == last
            most = -(0 if new else int(y) * 100000) - (nb.get('noteCount') or 0) - (nb.get('reviewCount') or 0)
            if i not in shelf:
                want(1 if new else 5, -9999, i, 'info', '/book/info', 0, bookId=i)
            elif is_web(shelf[i]) and noweb:
                continue
            want(1 if new else 5, -int(y), i, 'detail', '/book/readinfo', 0, bookId=i)
            want(3 if new else 6, most, i, 'words', '/book/chapterinfo', 0, bookId=i)
            if nb.get('reviewCount'):
                want(3 if new else 6, most, i, 'thoughts', '/review/list/mine', nb['reviewCount'], bookid=i, count=100)   # shortcut: only the first 100 thoughts per book, add paging if someone writes more
            if nb.get('noteCount'):
                want(3 if new else 6, most, i, 'highlights', '/book/bookmarklist', nb['noteCount'], bookId=i)
        for i, b in shelf.items():
            u = b.get('readUpdateTime')
            if not u or b.get('finishReading') or i in done or (is_web(b) and noweb):
                continue
            new = day(u)[:4] == last
            if (notes.get(i) or {}).get('readingProgress') is None:
                want(4 if new else 6, 1, i, 'progress', '/book/getprogress', u, bookId=i)
            if new and far(i) >= road_at:
                want(4, 0, i, 'detail', '/book/readinfo', u, bookId=i)
        say(year=last, steps=[None if due and k > 3 else s for k, s in enumerate(steps)])      # older years decide what steps 5 to 7 hold
        return sorted(jobs, key=lambda j: j[:2])

    # One item that keeps failing must not block the rest; two in a row means WeRead is down
    skip, bad, since, at = set(), False, 0, 0
    while True:
        job = next((j for j in plan() if j[2:4] not in skip), None)
        if not job:
            break
        step, _, i, part, api, stamp, p = job
        since += 1
        if step != at or since > 11:
            since, at = 0, step
            say(new=1, step=step)
        say(msg='正在取统计' if part == 'year' else '正在取 ' + part, title=((shelf.get(i) or {}).get('title') or '')[:20])
        try:
            if part == 'year':
                annual(*api)
            else:
                r = call(api, **p)
                if part == 'words':      # only the total is kept; the chapter list of a long novel is 250 KB
                    r = {'n': sum(int(c.get('wordCount') or 0) for c in r.get('chapters') or [])}
                one[i][part] = {'stamp': stamp, 'data': r}
                save(B / f'{i}.json', one[i])
            bad = False
        except Stop as e:
            if str(e) == 'limit':
                break
            if str(e) != '错：没回复' or bad:
                raise
            skip.add((i, part))
            bad = True
    return len(plan())


def bring_in(f):
    """Add the replies in a page exported from the hosted version (site/export.js) to data/. Returns how many items were new.
    Whichever side was fetched last decides about the shelf and about items that differ; nothing is deleted."""
    m = re.search(r'<script type="text/plain" id="raw">([\w+/=]+)</script>', pathlib.Path(f).read_text(encoding='utf-8'))
    if not m:
        raise ValueError('This file holds no data to import: it takes one from the hosted page, with all four pages. 这个文件里没有能导入的数据，要用填 Key 的网页导出的那种，四个页面都选上。')
    raw = json.loads(gzip.decompress(base64.b64decode(m[1])))
    shelf, years = load(D / 'shelf.json'), load(D / 'years.json', {})
    ids = lambda s: {b['bookId'] for b in s['books']}
    if shelf and len(ids(shelf) & ids(raw['shelf'])) * 2 < min(len(ids(shelf)), len(ids(raw['shelf']))):
        raise ValueError("Most books differ, so this looks like someone else's shelf. Nothing was changed. 大部分书对不上，像是别人的书架，没有导入。")
    age = lambda s, y: (max((v.get('fetched') or '' for v in y.values()), default=''), max((b.get('readUpdateTime') or 0 for b in s['books']), default=0))
    newer, n = not shelf or age(raw['shelf'], raw['years']) >= age(shelf, years), 0
    if newer:
        save(D / 'shelf.json', raw['shelf'])
        save(D / 'notebooks.json', {'books': raw['notebooks']})
    for y, v in raw['years'].items():
        if y not in years or (v.get('fetched') or '') > (years[y].get('fetched') or ''):
            years[y], n = v, n + 1
    save(D / 'years.json', years)
    for i, parts in raw['one'].items():
        if not re.fullmatch(r'[\w-]{1,64}', i):        # ids become file names
            continue
        mine = load(B / f'{i}.json', {})
        new = {k: v for k, v in parts.items() if k not in mine or (newer and v.get('stamp') != mine[k].get('stamp'))}
        if new:
            save(B / f'{i}.json', {**mine, **new})
            n += len(new)
    return n


# ---------- words on the page ----------
LINE = re.compile(r'^(.+?)(?:（可用 (.+?)）)?\s*=\s?(.*)$')
LANGS = ('zh', 'en')


def copy_rows(lang):
    """copy/<lang>.txt -> [group, key, allowed placeholders, text]"""
    group, rows = '', []
    for line in (COPY / f'{lang}.txt').read_text(encoding='utf-8-sig').splitlines():
        if line.startswith('[') and line.rstrip().endswith(']'):
            group = line.strip()[1:-1]
        elif line.strip() and not line.startswith('#') and LINE.match(line):
            k, ph, v = LINE.match(line).groups()
            rows.append([group, k.strip(), ph or '', v.strip()])
    return rows


def copy_js():
    if COPY.exists():
        body = json.dumps({n: {k: v for _, k, _, v in copy_rows(n)} for n in LANGS}, ensure_ascii=False, indent=0).replace('<', '\\u003c')
        js, f = '// Built from copy/zh.txt and copy/en.txt. Edit those, not this file.\nwindow.TEXT=' + body + ';\n', O / 'text.js'
    if not f.exists() or f.read_text(encoding='utf-8') != js:      # every page load comes through here; another one may be reading the file
        f.write_text(js, encoding='utf-8')


def bad_braces(v, allowed):
    """Placeholders in v that this line cannot use. English may write a plural: {本数|book|books}."""
    return [x for x in re.findall(r'\{[^}]*\}', v) if re.sub(r'\|.*(?=\})', '', x) not in allowed.split()]


def copy_save(lang, new):
    """Write edited words back to copy/<lang>.txt. On a problem, change nothing and return the message."""
    f = COPY / f'{lang}.txt'
    rows = {k: ph for _, k, ph, _ in copy_rows(lang)}
    new = {k: re.sub(r'\s+', ' ', str(v)).strip() for k, v in new.items() if k in rows}
    for k, v in new.items():
        if bad_braces(v, rows[k]):
            return ['错：花括号', {'名字': k, '错的': bad_braces(v, rows[k])[0], '能用': rows[k] or '—'}]
        if len(v) > 300:
            return ['错：太长', {'名字': k}]
    out = []
    for line in f.read_text(encoding='utf-8-sig').splitlines():
        m = None if line.startswith(('#', '[')) else LINE.match(line)
        k = m and m.group(1).strip()
        out.append(line[:m.start(3)].rstrip() + ' ' + new[k] if k in new else line)
    t = f.with_suffix('.tmp')
    t.write_text('\n'.join(x.rstrip() for x in out) + '\n', encoding='utf-8')
    t.replace(f)
    copy_js()
    return ''


# ---------- building the page data ----------
def settings():
    return {'noweb': True, **(load(D / 'settings.json') or {})}


# What the Settings panel can change, first value = default. hid holds books hidden or put back by hand;
# own and wiki hold authors' countries, filled in by hand or found on Wikidata (site/who.js)
PAGE = {'web': (0, 1), 'audio': (0, 1), 'priv': (1, 0), 'auto': (1, 0), 'tr': (1, 0), 'fin': (90, 80, 95, 101), 'road': (15, 5, 30), 'col': ('灰绿', '灰蓝', '灰粉', '灰紫', '灰褐', '灰黑', '苔痕', '墨金', '绛紫', '霁蓝'),
        'lang': ('', *LANGS), 'look': ('', 'light', 'dark'), 'hop': ('none', 'dot', 'plane'), 'hold': (1500, 1000, 3000), 'xl': ('m', 'w', 's'), 'xq': (0, 1), 'xv': (1, 0)}


def page_clean(q):
    """Keep known settings with allowed values; everything else falls back to the default."""
    q = dict(q) if isinstance(q, dict) else {}
    q['col'] = {'霜': '苔痕', '玄': '墨金', '雪': '绛紫', '蓝': '霁蓝'}.get(str(q.get('col'))[:1], q.get('col'))     # the first names of the painted themes
    hid = q.get('hid') if isinstance(q.get('hid'), dict) else {}
    spot = lambda v: isinstance(v, list) and len(v) == 2 and all(isinstance(x, str) and len(x) < 20 for x in v)
    who = lambda k: {a: v for a, v in list(q[k].items())[:9000] if len(a) < 90 and (v == 0 or spot(v))} if isinstance(q.get(k), dict) else {}
    name = lambda k: {a: v for a, v in list(q[k].items())[:9000] if len(a) < 90 and (v == 0 or isinstance(v, str) and 0 < len(v) <= 120)} if isinstance(q.get(k), dict) else {}
    return {**{k: next((x for x in v if type(q.get(k)) is type(x) and q[k] == x), v[0]) for k, v in PAGE.items()}, 'own': who('own'), 'wiki': who('wiki'), 'nm': name('nm'), 'nw': name('nw'),
            'hid': {i: int(bool(v)) for i, v in list(hid.items())[:3000] if re.fullmatch(r'[\w-]{1,64}', i)}}


def page_set():
    s = settings()
    return {**page_clean(s.get('page')), 'web': int(not s['noweb'])}


BRACKET = {'美': '美国', '英': '英国', '日': '日本', '法': '法国', '德': '德国', '韩': '韩国', '俄': '俄罗斯', '意': '意大利', '加': '加拿大',
           '澳': '澳大利亚', '西': '西班牙', '葡': '葡萄牙', '荷': '荷兰', '比': '比利时', '奥': '奥地利', '以': '以色列', '印': '印度',
           '哥': '哥伦比亚', '智': '智利', '芬': '芬兰', '土': '土耳其', '挪': '挪威', '丹': '丹麦', '匈': '匈牙利', '捷': '捷克', '波': '波兰', '墨': '墨西哥', '秘': '秘鲁', '希': '希腊', '埃': '埃及', '爱': '爱尔兰', '苏': '俄罗斯', '苏联': '俄罗斯',
           '哥伦': '哥伦比亚', '爱尔': '爱尔兰', **{k: '中国' for k in '中 清 明 宋 唐 元 晋 汉 隋 秦 周 春秋 战国 三国 魏 西汉 东汉 西晋 东晋 南朝 北朝 南北朝 五代 北宋 南宋 民国 近代 当代'.split()}}


def clean_author(a):
    """[美]某某·某某著 -> 某某·某某"""
    a = re.sub(r'^[\[【(（〔][^\]】)）〕]*[\]】)）〕]\s*', '', (a or '').strip())
    return re.sub(r'(?<=..)(著绘|绘著|编著|\s*著)$', '', a).strip()


def norm(a):
    a = re.split(r'[；;,，、/&]|(?<=[\u4e00-\u9fff]) (?=[\u4e00-\u9fff])', clean_author(a))[0]
    return re.sub(r'\s+', '', re.sub(r'[·•．.・‧]', '·', re.sub(r'著$', '', a)))


def rows(f):
    """authors.csv without its header: author, country, province, books."""
    with open(f, encoding='utf-8-sig', newline='') as h:
        return [[x.strip() for x in r + [''] * 4][:4] for r in list(csv.reader(h))[1:] if r]


def authors():
    """Where authors come from. The reader's own table wins over the bundled list."""
    lib, own = {}, {}
    f = O / 'authors.txt'
    if f.exists():
        for line in f.read_text(encoding='utf-8').splitlines():
            if '：' in line and not line.startswith('#'):
                where, who = line.split('：', 1)
                g, _, p = where.strip().partition(' ')
                for a in who.split():
                    lib[norm(a)] = (g, p)
    f = D / 'authors.csv'
    if f.exists():
        zh = lambda x: ENGLISH.get((x or '').strip().lower(), (x or '').strip())      # the table may be filled in English
        for r in rows(f):
            own[r[0]] = (zh(r[1]), zh(r[2]))
    return own, lib


def english():
    """English names of authors and books. The reader's own data/names.txt wins over the bundled list."""
    who, what = {}, {}
    for f in (O / 'names.txt', D / 'names.txt'):
        for line in f.read_text(encoding='utf-8').splitlines() if f.exists() else ():
            (a, *e), *books = [p.split(' = ', 1) for p in line.strip().split(' | ')]
            if e and not line.startswith('#'):
                who[norm(a)] = e[0]
                what.update({(e[0], b[0]): b[1] for b in books if len(b) > 1})
    return who, what


def build(sprite=False, share=False):
    raw = load(D / 'shelf.json')
    shelf_all = {b['bookId']: b for b in raw['books']}
    notes = {x['bookId']: x for x in load(D / 'notebooks.json')['books']}
    years = {int(k): v for k, v in load(D / 'years.json').items()}
    one = {f.stem: load(f) for f in B.glob('*.json')} if B.exists() else {}
    skipped = set((D / 'hidden.txt').read_text(encoding='utf-8').split('\n')) - {''} if (D / 'hidden.txt').exists() else set()
    own, lib = authors()
    who, what = english()
    part = lambda i, k: ((one.get(i) or {}).get(k) or {}).get('data') or {}
    prog = lambda i: progress(i, shelf_all, notes, one.get(i) or {})
    hide = lambda b: is_web(b) or b['title'] in skipped       # hidden by default, can be turned on in Settings
    book = lambda i: shelf_all.get(i) or (part(i, 'info') if part(i, 'info').get('title') else None)
    mark = lambda b: {k: 1 for k, v in (('web', is_web(b)), ('sec', b.get('secret'))) if v}
    ps = page_set()

    def keep(i, m, t):
        """Normally everything stays in the file and the page filters it; --share really leaves hidden books out."""
        return not share or not ((m.get('web') and not ps['web']) or (m.get('sec') and not ps['priv']) or (m.get('au') and not ps['audio']) or ps['hid'].get(i, t in skipped))

    def place(b):
        g, p = known_place(b)
        if not sprite:
            return g, p
        # On this computer the page adds what was filled in or looked up there; files meant for elsewhere carry it
        k = norm(b.get('author'))
        w = ps['auto'] and ps['wiki'].get(k)
        return tuple(ps['own'].get(k) or (w if w and (not g or (g == w[0] and not p)) else (g, p)))

    def known_place(b):
        a = (b.get('author') or '').strip()
        for hit in (own.get(a), own.get('书名：' + b['title'])):
            if hit and hit[0]:
                return hit
        hit = lib.get(norm(a))
        if hit:
            return hit
        m = re.match(r'^[\[【(（〔]\s*([^\]】)）〕]+?)\s*[\]】)）〕]', a)
        return (BRACKET.get(m.group(1), m.group(1) if m.group(1) in COUNTRY else ''), '') if m else ('', '')

    def named(i, t, a):
        """English title and author, where known. A volume number in brackets stays behind the title."""
        k = norm(a)
        base, vol = re.match(r'([^（(：:]*)(?:（(\d+)）)?', t).groups()
        e = who.get(k)
        x = what.get((e, t)) or (what.get((e, base.strip())) or '') and what[e, base.strip()] + (f' {vol}' if vol else '')
        if sprite:      # as in place(): files meant for elsewhere carry what was filled in or looked up in the page
            pick = lambda key, known: ps['nm'].get(key) or known or ps['tr'] and ps['nw'].get(key)
            x, e = pick(i, x), k and pick('@' + k, e)
        return {**({'te': x} if x else {}), **({'ae': e} if e else {})}

    def title(raw):
        t = re.sub(r'【.*?】|《?同名.*?原著》?', '', raw)
        t = re.sub(r'^.{2,6}作品：|^我的第一本科学漫画书 ', '', t)

        def keep(m):
            x = m.group(1).split('｜')[0]
            return '（' + x + '）' if re.match(r'^(卷?\d|上|下|壹|贰|叁)', x) else ''
        t = re.sub(r'\s*\([^)]*\)$', '', re.sub(r'（(.*?)）', keep, t))
        if re.match(r'^[\x00-\x7f]+$', t[:12]):
            t = [x for x in re.split(r':|\s*[-–]\s', t.replace('_', ' ').replace('+', ' ')) if x.strip() and not re.match(r'^\s*a novel\s*$', x, re.I)]
            t = t[0] if t else raw
        return t.strip()[:34]

    link = lambda b: b['readerLink'] if (b.get('readerLink') or '').startswith('https://weread.qq.com/') else ''
    tidy = lambda s: re.sub(r'\s+', ' ', (s or '').strip())
    tag = lambda b: (b.get('category') or '其他').split('-')[0]

    def entry(i, y):
        b, r, n = book(i), part(i, 'detail'), notes.get(i) or {}
        d = r.get('readDetail') or {}
        fd = day(r.get('finishedDate'))
        if fd[:4] != str(y):
            fd = '' if fd else day(d.get('lastReadingDate') or (shelf_all.get(i) or {}).get('readUpdateTime'))
        if fd[:4] != str(y):
            fd = ''
        g, p = place(b)
        w = [[int(dt.datetime.fromtimestamp(x['readDate'], CST).strftime('%j')), round(x['readTime'] / 60)]
             for x in d.get('data') or [] if day(x['readDate'])[:4] == str(y)]
        a = clean_author(b.get('author'))
        s = day(d.get('beginReadingDate') or r.get('readingBookDate'))
        off = lambda x: (dt.date.fromisoformat(x) - dt.date.fromisoformat(s)).days
        ds = {}
        for x in d.get('data') or [] if s else []:
            ds[off(day(x['readDate']))] = ds.get(off(day(x['readDate'])), 0) + x['readTime']
        hl = [x for x in sorted(part(i, 'highlights').get('updated') or [], key=lambda x: (x.get('chapterIdx', 0), int((x.get('range') or '0').split('-')[0]))) if (x.get('markText') or '').strip()]
        e = dict(i=i, t=title(b['title']), a=a, an=re.split(r'[；;]|(?<=[\u4e00-\u9fff]) (?=[\u4e00-\u9fff])', a)[0], ak=norm(a), g=g, p=p, **named(i, title(b['title']), a), d=fd, s=s, n=n.get('noteCount', 0), r=n.get('reviewCount', 0),
                 l=link(b), m=round((r.get('readingTime') or d.get('totalReadingTime') or 0) / 60), q=r.get('totalReadDay') or 0, z=part(i, 'words').get('n'), w=w, c=tag(b), **mark(b),
                 ds=sorted(ds), dm=[round(ds[k] / 60) for k in sorted(ds)],      # days it was read, counted from the day it was opened, and the minutes of each
                 hl=[tidy(x['markText']) for x in hl], hd=[day(x.get('createTime')) for x in hl],
                 th=[dict(q=tidy(x['review'].get('abstract')), c=(x['review'].get('content') or '').strip(), d=day(x['review']['createTime']))
                     for x in part(i, 'thoughts').get('reviews') or [] if (x['review'].get('content') or '').strip()])
        return e

    subs = {(b.get('category') or '').split('-')[-1] for b in shelf_all.values() if not hide(b)}   # sub-categories that only web novels use are left out

    def one_year(y):
        q = years[y]
        off = (q.get('shareInfo') or {}).get('finishReadingBookIds') or []
        has = lambda i: book(i) and keep(i, mark(book(i)), book(i)['title'])
        fin = sorted((entry(i, y) for i in off if has(i)), key=lambda e: e['d'] or '9')
        mine = [i for i, b in shelf_all.items() if i not in off and not b.get('finishReading') and day(b.get('readUpdateTime'))[:4] == str(y) and has(i)]
        road = sorted((dict(entry(i, y), pg=prog(i)) for i in mine if (prog(i) or 0) >= min(PAGE['road']) or part(i, 'detail')), key=lambda e: -(e['pg'] or 0))   # the page decides what counts, from Settings
        stat = {x['stat']: int(re.sub(r'\D', '', x['counts']) or 0) for x in q.get('readStat') or []}
        plain = lambda c: not {c.get('parentCategoryTitle'), c['categoryTitle']} & {'男生小说', '女生小说'} and (c['categoryTitle'] == c.get('parentCategoryTitle') or c['categoryTitle'] in subs)
        cats = [[c['categoryTitle'], round(c['readingTime'] / 3600, 1), c['readingCount'], int(not plain(c))] for c in q.get('preferCategory') or [] if c.get('readingTime') and (plain(c) or not share or ps['web'])]
        return dict(year=y, asOf=min(q.get('fetched') or f'{y}-12-31', f'{y}-12-31'), hours=round(q['totalReadTime'] / 3600, 1), readDays=q['readDays'],
                    avg=round((q.get('dayAverageReadTime') or 0) / 60), notes=stat.get('笔记', 0),
                    days=[[day(k), round(v / 60)] for k, v in sorted((q.get('dailyReadTimes') or {}).items(), key=lambda x: int(x[0]))],
                    months=[round(v / 3600, 1) for k, v in sorted(q['readTimes'].items(), key=lambda x: int(x[0]))],
                    fin=fin, road=road, unknown=sum(1 for i in off if not book(i)),
                    cats=sorted(cats, key=lambda c: -c[1]))

    W = {y: one_year(y) for y in sorted(years)}
    shelf = []
    for i, b in shelf_all.items():
        if not keep(i, mark(b), b['title']):
            continue
        n = notes.get(i) or {}
        shelf.append(dict(i=i, t=title(b['title']), a=clean_author(b.get('author')), g=place(b)[0], p=place(b)[1], c=tag(b), u=day(b.get('readUpdateTime')),
                          **named(i, title(b['title']), b.get('author')), n=n.get('noteCount', 0) + n.get('reviewCount', 0), pg=prog(i), e=int(bool(b.get('finishReading'))), l=link(b), **mark(b)))
    for x in raw.get('albums') or []:                # audiobooks have no reading record, so they only appear on the shelf
        a, m = x['albumInfo'], {'au': 1, **({'sec': 1} if (x.get('albumInfoExtra') or {}).get('secret') else {})}
        if keep('A' + a['albumId'], m, a['name']):
            shelf.append(dict(i='A' + a['albumId'], t=title(a['name']), a=a.get('authorName') or '', g='', p='', c='有声书', u='', n=0, pg=None, e=0, l='', **m))
    todo_authors(shelf_all, hide, place)
    copy_js()
    if sprite:
        sheets(W, shelf)
    J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')).replace('},{', '},\n{').replace('<', '\\u003c')
    meta = dict(asOf=max(w['asOf'] for w in W.values()) if W else today(), sprite=sprite, hide=[i for i, b in {**{e['i']: book(e['i']) for y in W for e in W[y]['fin']}, **shelf_all}.items() if b['title'] in skipped and keep(i, mark(b), b['title'])])
    (D / 'data.js').write_text('window.WR=' + J(W) + ';\nwindow.SHELF=' + J(shelf) + ';\nwindow.YEARS='
                               + J([dict(y=y, h=W[y]['hours'], d=W[y]['readDays'], w=(years[y].get('shareInfo') or {}).get('finishReadingWordCount') or 0) for y in W])
                               + ';\nwindow.META=' + J(meta) + ';\n', encoding='utf-8')
    return W, shelf


def todo_authors(shelf_all, hide, place):
    """List authors we cannot place in authors.csv, blank, for the reader to fill in."""
    f = D / 'authors.csv'
    old = {r[0] for r in rows(f)} if f.exists() else set()
    new = collections.defaultdict(list)
    for b in shelf_all.values():
        a = (b.get('author') or '').strip()
        if a and a not in old and not hide(b) and not place(b)[0]:
            new[a].append(b['title'])
    if new or not f.exists():
        with open(f, 'a' if f.exists() else 'w', encoding='utf-8' if f.exists() else 'utf-8-sig', newline='') as h:
            w = csv.writer(h)
            if not h.tell():
                w.writerow(['author', 'country', 'province', 'books'])
            w.writerows([a, '', '', '《' + '》《'.join(t) + '》'] for a, t in new.items())


COVERS = {}


def cover(i):
    """Use the saved cover, or download it once and keep it."""
    if not re.fullmatch(r'[\w-]{1,64}', i):
        return None
    f = CV / i
    if f.exists():
        return f.read_bytes()
    if not COVERS:
        s = load(D / 'shelf.json') or {}
        COVERS.update({b['bookId']: b.get('cover') for b in s.get('books') or []})
        COVERS.update({'A' + x['albumInfo']['albumId']: x['albumInfo'].get('cover') for x in s.get('albums') or []})
    u = COVERS.get(i) or ((load(B / f'{i}.json', {}).get('info') or {}).get('data') or {}).get('cover') or ''
    if not u.startswith('http') or 'default' in u:
        return None
    try:
        q = urllib.request.Request(u.replace('/s_', '/t6_') if 'cdn.weread' in u else u, headers={'User-Agent': 'Mozilla/5.0'})
        data = urllib.request.urlopen(q, timeout=10).read(4_000_000)
    except (OSError, ValueError):
        return None
    if kind(data) in ('', 'image/svg+xml'):      # SVG is for the demo covers only, never from the network
        return None
    CV.mkdir(parents=True, exist_ok=True)
    f.write_bytes(data)
    return data


def kind(b):
    return 'image/jpeg' if b[:3] == b'\xff\xd8\xff' else 'image/png' if b[:4] == b'\x89PNG' else 'image/webp' if b[8:12] == b'WEBP' else 'image/svg+xml' if b[:4] == b'<svg' else ''


def sheets(W, shelf):
    from PIL import Image, ImageOps
    import io
    C, H, w, h = 9, 6, 250, 360
    order = []
    every = [e for y in W for k in ('fin', 'road') for e in W[y][k]] + shelf
    for e in every:
        if e['i'] not in order and cover(e['i']):
            order.append(e['i'])
    at = {i: k for k, i in enumerate(order)}
    for e in every:
        e['k'] = at.get(e['i'], -1)
    for f in D.glob('covers-*.jpg'):      # old sheets may hold books that are left out now
        f.unlink()
    for z in range(math.ceil(len(order) / (C * H))):
        im = Image.new('RGB', (C * w, H * h), (200, 200, 200))
        for j, i in enumerate(order[z * C * H:(z + 1) * C * H]):
            c = Image.open(io.BytesIO(cover(i))).convert('RGB')
            if c.width / c.height > .85:
                bg = Image.new('RGB', (w, h), c.resize((1, 1)).getpixel((0, 0)))
                c = ImageOps.contain(c, (w, h))
                bg.paste(c, ((w - c.width) // 2, (h - c.height) // 2))
                c = bg
            else:
                c = ImageOps.fit(c, (w, h), Image.LANCZOS)
            im.paste(c, (j % C * w, j // C * h))
        im.save(D / f'covers-{z + 1}.jpg', quality=82, optimize=True)


PLACES = (O / 'places.js').read_text(encoding='utf-8')
PAIR = [(k.strip(' \'"'), code, zh) for k, code, zh in re.findall(r"""^\s*(.+?): ['"]([A-Z]{2}) ([^'"]+)['"],?$""", PLACES, re.M)]     # map name, ISO code, Chinese name
COUNTRY = {zh for _, _, zh in PAIR}
ENGLISH = {k.lower(): zh for k, _, zh in PAIR}
ENGLISH.update({v.lower(): k for k, v in re.findall(r"^  ([\u4e00-\u9fff]+): '([^']+)'", PLACES, re.M)}, usa='美国', uk='英国', **{'united states': '美国'})

# ---------- local web page ----------
DEMO = False
STATE = {'running': False, 'msg': '', 'title': '', 'year': '', 'step': 0, 'steps': [], 'left': None, 'error': '', 'at': 0, 'rev': 0}      # steps: [have, needed] each; rev goes up when data.js is new
LOCK = threading.Lock()


# ---------- the log: what each round brought ----------
def snap():
    books = lambda f: {b['bookId']: b for b in load(D / f, {}).get('books') or []}
    return books('shelf.json'), books('notebooks.json'), load(D / 'years.json', {}), {f.stem: load(f) for f in B.glob('*.json')} if B.exists() else {}


def changes(was, now):
    """Compare two snaps: minutes read, books opened, notes written and books finished in between, and older items filled in."""
    (S0, N0, Y0, O0), (S1, N1, Y1, O1) = was, now
    noweb, fin_at = settings()['noweb'], page_set()['fin']
    listed = lambda i: not (noweb and is_web(S1.get(i) or {}))
    name = lambda i: (S1.get(i) or (O1.get(i, {}).get('info') or {}).get('data') or {}).get('title') or ''
    more = lambda i, k: max(0, ((N1.get(i) or {}).get(k) or 0) - ((N0.get(i) or {}).get(k) or 0)) if S0 else 0
    size = lambda o, k, inner: len(((o.get(k) or {}).get('data') or {}).get(inner) or [])
    known = [y for y in Y1 if y in Y0 or Y0 and y > max(Y0)]      # a year fetched for the first time only now is not news

    def done(S, N, Y, O):
        return {i for i, b in S.items() if b.get('finishReading') or (progress(i, S, N, O.get(i) or {}) or 0) >= fin_at} | {
            i for y in known for i in ((Y.get(y) or {}).get('shareInfo') or {}).get('finishReadingBookIds') or []}

    when = lambda S, i: (S.get(i) or {}).get('readUpdateTime') or 0
    opened = sorted((i for i in S1 if i in S0 and when(S1, i) > when(S0, i)), key=lambda i: -when(S1, i))
    old = {}
    for i, o in O1.items():
        o0 = O0.get(i) or {}
        for k in o:
            if k in ('highlights', 'thoughts'):
                n = size(o, k, 'updated' if k == 'highlights' else 'reviews') - size(o0, k, 'updated' if k == 'highlights' else 'reviews') - more(i, 'noteCount' if k == 'highlights' else 'reviewCount')
            else:
                n = i not in opened and o[k].get('stamp') != (o0.get(k) or {}).get('stamp')
            if n > 0:
                a = old.setdefault(k, [0, 0])
                a[0], a[1] = a[0] + 1, a[1] + n
    return {'min': round(sum((Y1[y].get('totalReadTime') or 0) - ((Y0.get(y) or {}).get('totalReadTime') or 0) for y in known) / 60),
            'read': [[i, name(i), progress(i, S0, N0, O0.get(i) or {}), progress(i, S1, N1, O1.get(i) or {})] for i in opened if listed(i)],
            'new': [sum(more(i, k) for i in N1 if listed(i)) for k in ('noteCount', 'reviewCount')],
            'fin': [[i, name(i)] for i in sorted(done(*now) - done(*was)) if S0 and listed(i)], 'old': old}


def log(e):
    """Put an entry on top, or replace the one with the same start."""
    save(D / 'log.json', [e] + [x for x in load(D / 'log.json', []) if x['at'] != e['at']][:499])


# A program that imports this file can put its own functions here. before() and after() run around each round;
# after() returns the names of what it could not update, places() the other copies: [{zh, en, at, by: {zh, en}}]
friend = None      # friend(html) keeps a page made for friends and returns where; without it the browser downloads the page
share = None       # share(html) puts that page online and returns {'url', 'at'}, share(b'') takes it down and returns {}
link = lambda: {}  # where it is online now
before = after = places = lambda: []


# ---------- updating by itself, with --background ----------
AUTO = False                                              # settings.json says how often: {every: hours, time: 'HH:MM'}
EVERY = (24, 4, 8, 72, 168, 0)                            # first one = default, 0 = never by itself


def auto_set(q=None):
    q = q if isinstance(q, dict) else settings().get('auto') or {}
    return {'every': q['every'] if q.get('every') in EVERY and type(q['every']) is int else EVERY[0],
            'time': q['time'] if re.fullmatch(r'([01]\d|2[0-3]):[0-5]\d', str(q.get('time'))) else '09:00'}


def due():
    """When the next round starts by itself, in seconds; None if it waits for the reader."""
    a, last = auto_set(), next(iter(load(D / 'log.json', [])), None)
    if not a['every']:
        return None
    if not last:
        return 0
    t, why = last['at'] / 1000, (last.get('error') or [''])[0]
    if why in ('错：Key', '错：没有 Key'):
        return None
    if why in ('错：太频繁', '错：没回复'):
        return t + 3600 * (3 if why == '错：太频繁' else 1)
    if a['every'] < 24:
        return t + 3600 * a['every']
    n = dt.datetime.fromtimestamp(t).replace(hour=int(a['time'][:2]), minute=int(a['time'][3:]), second=0, microsecond=0)
    if a['every'] > 24:
        n += dt.timedelta(days=a['every'] // 24)
    elif n.timestamp() <= t:
        n += dt.timedelta(days=1)
    return max(n.timestamp(), t + 7200)      # rounds stay two hours apart


def keychain(key=''):
    """The key kept in the macOS Keychain; given one, keep it there first. It goes through stdin, so it never shows up in the process list.
    The entry has the project's first name, so that keys kept before the change still work."""
    if key:
        subprocess.run(['/usr/bin/security', '-i'], input=f'add-generic-password -U -a weread -s weread-atlas -w {key}\n', capture_output=True, text=True)
    return subprocess.run(['/usr/bin/security', 'find-generic-password', '-a', 'weread', '-s', 'weread-atlas', '-w'], capture_output=True, text=True).stdout.strip()


def tick():
    n = due()
    if n is None or time.time() < n or STATE['running']:
        return
    key = keychain()
    if key:
        begin(key)
    else:
        STATE.update(error=['错：没有 Key', {}], at=int(time.time() * 1000))
        log({'at': STATE['at'], 'error': STATE['error'], 'left': None})


def ticker():
    while True:      # short steps instead of one long sleep: a computer that was asleep catches up once it wakes
        try:
            tick()
        except Exception as e:
            print(time.strftime('%F %T'), type(e).__name__, e)
        time.sleep(20)


def begin(key, noweb=None):
    with LOCK:
        if STATE['running']:
            return False
        STATE.update(running=True, msg='正在取书架', title='', step=0, steps=[], left=None, error='')
        if noweb is not None:
            save(D / 'settings.json', {**settings(), 'noweb': bool(noweb)})
    threading.Thread(target=job, args=(key,), daemon=True).start()
    return True


def job(key):
    e = {'at': int(time.time() * 1000)}
    was = had = other = None

    def draw():
        if all((D / f).exists() for f in ('shelf.json', 'notebooks.json', 'years.json')):
            COVERS.clear()
            build()
            STATE['rev'] += 1

    def say(new=0, **o):
        STATE.update(o)
        if new:
            draw()
    try:
        had = AUTO and keychain()
        other = had and had != key and ((load(D / 'log.json', []) or [{}])[0].get('error') or [''])[0] != '错：Key'      # typed to replace one that still works
        before()
        was = snap()
        STATE['left'] = fetch(key, say)
    except Stop as x:
        STATE['error'] = ['错：次数用完', {}] if str(x) == 'limit' else x.msg
    except Exception as x:                       # never carry the key or a whole reply onto the page
        STATE['error'] = ['错：别的', {'类型': type(x).__name__}]
    try:
        draw()
    except Exception as x:
        STATE['error'] = STATE['error'] or ['错：生成', {'类型': type(x).__name__}]
    if other and STATE['error'][:1] == ['错：Key']:      # nothing was fetched and the old key stays, so this round leaves no trace
        return STATE.update(running=False, at=e['at'], error=['错：新 Key', {}])
    steps = STATE['steps']
    e.update(error=STATE['error'], steps=steps, left=sum(b - a for a, b in filter(None, steps)) if steps else None)
    try:
        if was:
            e.update(changes(was, snap()))
        log(e)                                   # before after(): if that is cut short, the round still counts as done
        if AUTO and steps and had != key:
            keychain(key)                        # typed into the page, and WeRead answered it
        STATE.update(msg='正在更新别处', title='')
        e['miss'] = after()
        log(e)
    except Exception as x:
        STATE['error'] = STATE['error'] or ['错：别的', {'类型': type(x).__name__}]
    STATE.update(running=False, at=int(time.time() * 1000))


class Web(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def reply(self, code, body=b'', ctype='application/json; charset=utf-8', cache='no-store'):
        self.send_response(code)
        for k, v in (('Content-Type', ctype), ('Content-Length', str(len(body))), ('Cache-Control', cache), ('X-Content-Type-Options', 'nosniff')):
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def fail(self, code, key, **o):
        self.reply(code, json.dumps({'error': [key, o]}, ensure_ascii=False).encode())

    def ours(self):
        """Only accept requests from this computer and this page."""
        me = f'127.0.0.1:{self.server.server_port}'
        return self.headers.get('Host') == me and self.headers.get('Origin') in (None, 'http://' + me)

    def do_GET(self):
        if not self.ours():
            return self.reply(403)
        p = urllib.request.unquote(self.path.split('?')[0]).lstrip('/') or 'index.html'
        if p == 'api/status':
            return self.reply(200, json.dumps({**STATE, 'edit': EDITOR.exists(), 'auto': AUTO and {**auto_set(), 'next': due()}, 'link': link() if share else None}, ensure_ascii=False).encode())
        if p == 'api/log':
            f = D / 'data.js'
            here = [{'zh': '本机网页', 'en': 'This page', 'at': int(f.stat().st_mtime * 1000)}] if f.exists() else []
            return self.reply(200, json.dumps({'log': load(D / 'log.json', []), 'places': here + places()}, ensure_ascii=False).encode())
        if p == 'api/text':
            return self.reply(200, json.dumps({n: copy_rows(n) for n in LANGS}, ensure_ascii=False).encode()) if EDITOR.exists() else self.reply(404)
        if p == 'text.js':
            copy_js()        # edits to copy/*.txt show up on refresh
        if p.startswith('cover/'):
            b = cover(p[6:])
            return self.reply(200, b, kind(b) or 'application/octet-stream', 'max-age=604800') if b else self.reply(404)
        home = D if p == 'data.js' or re.fullmatch(r'covers-\d+\.jpg', p) else O
        f = (home / p).resolve()
        if home.resolve() not in f.parents or not f.is_file():
            return self.reply(200, b'', 'text/javascript') if p == 'data.js' else self.reply(404)
        b = f.read_bytes()
        if p == 'index.html':
            js = 'window.SET=' + json.dumps(page_set(), ensure_ascii=False).replace('<', '\\u003c')      # on your own computer, settings live in data/settings.json
            b = b.replace(b'<script src="data.js">', f'<script>{js}</script><script src="data.js">'.encode())
            b = b if DEMO else b.replace(b'</body>', b'<script src="setup.js"></script></body>')
        ctype = {'html': 'text/html', 'js': 'text/javascript', 'css': 'text/css', 'jpg': 'image/jpeg', 'webp': 'image/webp'}.get(f.suffix[1:], 'application/octet-stream')
        self.reply(200, b, ctype + ('; charset=utf-8' if ctype.startswith('text') else ''))

    def do_POST(self):
        if not self.ours() or not self.headers.get('Origin') or self.path not in ('/api/start', '/api/text', '/api/set', '/api/auto', '/api/clear', '/api/friend', '/api/share'):
            return self.reply(403)
        if self.path in ('/api/friend', '/api/share'):
            n, to = int(self.headers.get('Content-Length') or 0), friend if self.path == '/api/friend' else share
            if not to or n > 100_000_000:
                return self.reply(404)
            try:
                r = to(self.rfile.read(n))
            except Exception as e:
                print(type(e).__name__, e)
                return self.reply(502)
            return self.reply(200, json.dumps(r if isinstance(r, dict) else {'at': r}, ensure_ascii=False).encode())
        if self.path == '/api/set':
            return self.save_set()
        if self.path == '/api/text':
            return self.save_text()
        try:
            q = json.loads(self.rfile.read(min(int(self.headers.get('Content-Length') or 0), 4096)))
            key = str(q.get('key') or '').strip()
        except (ValueError, AttributeError):
            return self.reply(400)
        if self.path == '/api/clear':            # the last round stays: it says when the next one is due
            if STATE['running']:
                return self.fail(409, '错：正在更新')
            save(D / 'log.json', load(D / 'log.json', [])[:1])
            return self.reply(200, b'{}')
        if self.path == '/api/auto':
            if not AUTO:
                return self.reply(404)
            with LOCK:
                save(D / 'settings.json', {**settings(), 'auto': auto_set(q)})
            return self.reply(200, b'{}')
        if AUTO and not key:
            key = keychain()
            if not key:
                return self.fail(400, '错：没有 Key')
        if not re.fullmatch(r'[\w-]{12,200}', key):
            return self.fail(400, '错：Key 样子')
        if not begin(key, q.get('noweb')):
            return self.fail(409, '错：正在更新')
        self.reply(202, b'{}')

    def save_set(self):
        try:
            q = json.loads(self.rfile.read(min(int(self.headers.get('Content-Length') or 0), 2_000_000)))
        except ValueError:
            return self.reply(400)
        q = page_clean(q)
        with LOCK:
            save(D / 'settings.json', {**settings(), 'noweb': not q['web'], 'page': q})
        self.reply(200, b'{}')

    def save_text(self):
        if not EDITOR.exists():
            return self.reply(403)
        try:
            q = json.loads(self.rfile.read(min(int(self.headers.get('Content-Length') or 0), 200_000)))
            err = copy_save(q['lang'], q['rows']) if q['lang'] in LANGS else ['错：格式', {}]
        except (ValueError, KeyError, TypeError, AttributeError):
            err = ['错：格式', {}]
        self.fail(400, *err[:1], **err[1]) if err else self.reply(200, b'{}')


def serve(background=False):
    global AUTO
    ThreadingHTTPServer.request_queue_size = 64      # the default of 5 drops connections when several pages load at once
    if background:
        if sys.platform != 'darwin':
            sys.exit('--background needs the macOS Keychain. 后台更新要用 macOS 的钥匙串，这台电脑用不了。')
        AUTO = True
        threading.Thread(target=ticker, daemon=True).start()
    s = None
    while not s:
        for port in (8765,) if background else (8765, 8766, 8767, 0):      # in the background always the same address; wait until it is free
            try:
                s = ThreadingHTTPServer(('127.0.0.1', port), Web)
                break
            except OSError:
                continue
        else:
            time.sleep(10)
    url = f'http://127.0.0.1:{s.server_port}/'
    print('Open 网页地址：', url, '' if background else '\nClose this window when you are done. 用完关掉这个窗口就行。')
    if not background and '--no-browser' not in sys.argv:
        webbrowser.open(url)
    try:
        s.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    sys.stdout.reconfigure(errors='replace')   # a Windows console may not be able to print Chinese
    flags = set(sys.argv[1:])
    if '--demo' in flags:
        import demo
        DEMO = True
        use(ROOT / 'demo-data')
        demo.make(D)
        build('--sheets' in flags)
    if '--import' in flags:
        try:
            print('new items 新增', bring_in(sys.argv[sys.argv.index('--import') + 1]))
        except (IndexError, OSError, ValueError) as e:
            sys.exit(f'Not imported 没有导入：{e}')
    if flags & {'--build', '--sheets', '--share', '--import'}:
        if not (D / 'shelf.json').exists():
            sys.exit('No data yet. Run python3 weread.py and paste your key in the page.\n还没有数据，先运行 python3 weread.py，在网页里填 Key。')
        W, shelf = build(bool(flags & {'--sheets', '--share'}), '--share' in flags)
        for y in W:
            w = W[y]
            print(y, 'finished', len(w['fin']), '| title unknown', w['unknown'], '| no date', sum(not e['d'] for e in w['fin']), '| no country', sum(not e['g'] for e in w['fin']), '| unfinished', len(w['road']))
        print('shelf', len(shelf))
    else:
        serve('--background' in flags)
