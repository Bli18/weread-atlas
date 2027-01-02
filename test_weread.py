# -*- coding: utf-8 -*-
"""Offline checks: python3 test_weread.py. Runs fetching, resuming, error handling and the local page against made-up WeRead replies."""
import io, json, re, subprocess, tempfile, pathlib, shutil, threading, time, urllib.request, urllib.error
import demo, weread as w

T = pathlib.Path(tempfile.mkdtemp())
SITE, w.O = w.O, T / 'site'
w.use(T / 'data')
shutil.copytree(SITE, w.O)
w.D.mkdir()
w.EDITOR = T / 'no-editor'

TS = lambda s: int(time.mktime(time.strptime(s, '%Y-%m-%d'))) + 43200
YEAR = int(w.today()[:4]) - 1      # last year, so the test does not break around New Year
NOW, OLD = TS(f'{YEAR}-06-01'), TS(f'{YEAR - 1}-06-01')
BOOKS = [dict(bookId=str(k), title=f'假书{k}', author=a, category=c, readUpdateTime=NOW, finishReading=int(k < 60), cover='', secret=int(k == 5), readerLink='https://weread.qq.com/x')
         for k, (a, c) in enumerate([('鲁迅', '文学'), ('[英] 乔治·奥威尔', '精品小说-社会小说'), ('没人认识的作者', '文学'), ('写网文的', '男生小说-玄幻')] * 20)]
calls, fail = [], {}


def fake(req, timeout=0):
    q = json.loads(req.data)
    calls.append(q)
    assert req.full_url.startswith('https://i.weread.qq.com/') and req.headers['Authorization'] == 'Bearer wrk-test-000000'
    if len(calls) in fail:
        raise urllib.error.HTTPError(req.full_url, fail[len(calls)], '', {}, None)
    a = q['api_name']
    if a == '/shelf/sync':
        r = dict(books=BOOKS)
    elif a == '/user/notebooks':      # two pages; the second request must carry the last sort value of the first
        r = dict(books=[dict(bookId='0', noteCount=2, reviewCount=1, sort=9)], hasMore=1) if 'lastSort' not in q else dict(books=[dict(bookId='1', noteCount=1, reviewCount=0, sort=5)], hasMore=0)
        assert q.get('lastSort') in (None, 9)
    elif a == '/readdata/detail' and q['mode'] == 'overall':
        r = dict(readTimes={str(TS(f'{YEAR - 1}-01-01')): 3600, str(TS(f'{YEAR}-01-01')): 7200})
    elif a == '/readdata/detail':
        y = int(w.day(q['baseTime'])[:4])
        r = dict(totalReadTime=7200, readDays=2, dayAverageReadTime=20, readTimes={str(TS(f'{y}-{m:02}-01')): 600 for m in range(1, 13)}, dailyReadTimes={str(TS(f'{y}-06-01')): 3600},
                 readStat=[dict(stat='笔记', counts='3条')], preferCategory=[], shareInfo=dict(finishReadingBookIds=[b['bookId'] for b in BOOKS[:60]] if y == YEAR else [], finishReadingWordCount=123456))
    elif a == '/book/readinfo':
        r = dict(finishedDate=NOW, readingTime=600, totalReadDay=1, readDetail=dict(beginReadingDate=NOW - 86400, data=[dict(readDate=NOW, readTime=600)]))
    elif a == '/book/chapterinfo':
        r = dict(chapters=[dict(title='一', wordCount=1200), dict(title='二', wordCount=800), dict(title='图')])
    elif a == '/book/getprogress':
        r = dict(book=dict(progress=50))
    elif a == '/review/list/mine':
        r = dict(reviews=[dict(review=dict(content='<script>alert(1)</script>', abstract='原文', createTime=NOW))])
    elif a == '/book/bookmarklist':
        r = dict(updated=[dict(markText='划线', chapterIdx=1, range='1-2')])
    return io.BytesIO(json.dumps(r).encode())


seen = []
go = lambda: (seen.clear(), w.fetch('wrk-test-000000', lambda **o: seen.append(o), fake, lambda s: None))[1]
left = go()
assert len(calls) == w.LIMIT and left > 0, (len(calls), left)
# The latest year comes first and can be shown after four requests (five here: the notebooks take two pages)
assert [c.get('mode') for c in calls[:5]] == [None, None, None, 'overall', 'annually'] and w.day(calls[4]['baseTime'])[:4] == str(YEAR), calls[:5]
first = next(k for k, o in enumerate(seen) if o.get('new'))
assert not [o for o in seen[:first] if o.get('msg', '').startswith('正在取 ')], 'the first drawing does not wait for any book'
assert seen[-1]['steps'][0] == [1, 1] and all(a <= b for a, b in filter(None, seen[-1]['steps'])) and sum(b - a for a, b in filter(None, seen[-1]['steps'])) == left, seen[-1]
part = [c for c in calls if c['api_name'] == '/book/readinfo']
calls.clear()
assert go() and not go(), 'the third run should finish the job'
assert not {c['bookId'] for c in calls if c['api_name'] == '/book/readinfo'} & {c['bookId'] for c in part}, 'nothing is fetched twice'
calls.clear(); go()
assert len(calls) == 4, ('with no changes only the shelf, notebooks and overview are fetched', len(calls))
web = {b['bookId'] for b in BOOKS if w.is_web(b)}
assert not [f for f in w.B.glob('*.json') if f.stem in web], 'web novels are not fetched'

for code, word in ((401, '错：Key'), (403, '错：太频繁'), (499, '错：太频繁')):
    calls.clear(); fail.update({1: code})
    try:
        go(); raise AssertionError('should have stopped')
    except w.Stop as e:
        assert e.msg[0] == word and len(calls) == 1, (str(e), len(calls))
calls.clear(); fail.clear(); fail.update({1: 500})      # one failure is retried
go(); fail.clear()
# One book that keeps failing is skipped and stays on the list; two in a row stop the run
again = sorted(w.B.glob('*.json'))[:3]
for f in again:
    f.unlink()
calls.clear(); fail.update({5: 500, 6: 500})
assert go() == 1 and len(calls) > 7, len(calls)
calls.clear(); fail.clear()
assert go() == 0
for f in again:
    f.unlink()
calls.clear(); fail.update({n: 500 for n in range(5, 9)})
try:
    go(); raise AssertionError('should have stopped')
except w.Stop as e:
    assert e.msg[0] == '错：没回复' and len(calls) == 8, (str(e), len(calls))
fail.clear()
assert go() == 0

W, shelf = w.build()
fin = W[YEAR]['fin']                                  # web novels stay in the file, marked, for the page to filter
own = [e for e in fin if not e.get('web')]
assert (len(fin), len(own), len(shelf)) == (60, 45, 80), (len(fin), len(own), len(shelf))
assert {(e['g'], e['p']) for e in own} == {('中国', '浙江'), ('英国', ''), ('', '')}
assert [e['i'] for e in fin if e.get('sec')] == ['5'] and all((e['ds'], e['dm']) == ([1], [10]) for e in own)
assert '没人认识的作者' in (w.D / 'authors.csv').read_text(encoding='utf-8-sig')
js = (w.D / 'data.js').read_text(encoding='utf-8')
assert '"w":123456' in js, 'the words read in a year reach the page'
assert all(e['z'] == 2000 for e in own) and all('chapters' not in f.read_text(encoding='utf-8') for f in w.B.glob('*.json')), 'of the chapters only the total is kept'
assert '<script' not in js and 'wrk-' not in js
assert w.norm('J.K. 罗琳') == w.norm('J.K.罗琳') and w.norm('【英】奥利弗·萨克斯著') == '奥利弗·萨克斯'

# English country and province names work in the table too
csv = (w.D / 'authors.csv').read_text(encoding='utf-8-sig')
(w.D / 'authors.csv').write_text(csv.replace('没人认识的作者,,', '没人认识的作者,China,Zhejiang'), encoding='utf-8-sig')
assert w.authors()[0]['没人认识的作者'] == ('中国', '浙江'), w.authors()[0]
(w.D / 'authors.csv').write_text(csv, encoding='utf-8-sig')

# Settings: bad values fall back to defaults; a shared build really leaves hidden books out
P = w.page_clean({'fin': 95, 'road': True, 'col': '<b>', 'lang': 'fr', 'hid': {'7': 1, '../x': 1, '8': 'y'}, 'evil': 1, 'auto': 0,
                  'own': {'甲': ['中国', '浙江'], '乙': ['x'], '丙': [1, 2]}, 'wiki': {'丁': 0, '戊': 'x'}})
assert P['auto'] == 0 and P['own'] == {'甲': ['中国', '浙江']} and P['wiki'] == {'丁': 0}
assert (P['fin'], P['road'], P['col'], P['lang'], P['hid']) == (95, 15, '灰绿', '', {'7': 1, '8': 1}) and 'evil' not in P and w.page_clean([]) == w.page_clean(None)
w.save(w.D / 'settings.json', {'noweb': True, 'page': {'priv': 0, 'hid': {'0': 1}}})
W, shelf = w.build(share=True)
ids = {e['i'] for y in W for k in ('fin', 'road') for e in W[y][k]} | {b['i'] for b in shelf}
assert len(ids) == 58 and not ids & (web | {'0', '5'}), len(ids)
(w.D / 'settings.json').unlink()

# English names: a title counts only with its author, a volume number stays, the reader's own list wins
(w.O / 'names.txt').write_text('# note\n甲 = Author A | 书名 = A Title\n乙 = Author B\n', encoding='utf-8')
who, what = w.english()
assert who == {'甲': 'Author A', '乙': 'Author B'} and what == {('Author A', '书名'): 'A Title'}
(w.D / 'names.txt').write_text('甲 = Own A | 书名 = Own Title\n', encoding='utf-8')
who, what = w.english()
assert who['甲'] == 'Own A' and what[who['甲'], '书名'] == 'Own Title'
(w.D / 'names.txt').unlink()
shutil.copy(SITE / 'names.txt', w.O / 'names.txt')
bundled = w.english()
assert len(bundled[0]) > 700 and not [v for d in bundled for v in d.values() if re.search('[\u4e00-\u9fff]', v)]
assert w.page_clean({'col': '玄'})['col'] == '墨金' and w.page_clean({'col': 7})['col'] == '灰绿'      # themes were renamed, the choice stays
assert w.page_clean({'nm': {'1': 'x', '2': 0, '3': 5, '4': 'y' * 121}})['nm'] == {'1': 'x', '2': 0}

# Local page: other sites and other hosts are refused
s = w.ThreadingHTTPServer(('127.0.0.1', 0), w.Web)
threading.Thread(target=s.serve_forever, daemon=True).start()
U = f'http://127.0.0.1:{s.server_port}'


def hit(path, body=None, **h):
    try:
        r = urllib.request.urlopen(urllib.request.Request(U + path, body, {k.replace('_', '-'): v for k, v in h.items()}))
        return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()


assert b'setup.js' in hit('/')[1] and hit('/data.js')[0] == 200
assert hit('/', Host='evil.example')[0] == 403
assert hit('/../weread.py')[0] == 404 and hit('/%2e%2e/weread.py')[0] == 404 and hit('/cover/..%2fshelf.json')[0] == 404
K = b'{"key":"wrk-test-000000"}'
assert hit('/api/start', K)[0] == 403 and hit('/api/start', K, Origin='https://evil.example')[0] == 403
assert hit('/api/start', b'{"key":"x"}', Origin=U)[0] == 400
real = w.fetch
w.fetch = lambda key, say: real(key, say, fake, lambda s: None)
assert hit('/api/start', K, Origin=U)[0] == 202
for _ in range(100):
    st = json.loads(hit('/api/status')[1])
    if not st['running']:
        break
    time.sleep(.05)
assert st['left'] == 0 and not st['error'], st
assert not [f for f in T.rglob('*') if f.is_file() and b'wrk-test' in f.read_bytes()], 'the key was written to a file'
assert hit('/api/set', b'{}')[0] == 403 and hit('/api/set', b'{}', Origin='https://evil.example')[0] == 403 and hit('/api/set', b'{', Origin=U)[0] == 400
assert hit('/api/set', json.dumps({'col': '灰蓝', 'web': 1, 'hid': {'3': 1}}).encode(), Origin=U)[0] == 200
P = w.load(w.D / 'settings.json')
assert P['noweb'] is False and P['page']['col'] == '灰蓝' and P['page']['hid'] == {'3': 1}
assert '灰蓝' in hit('/')[1].decode() and w.page_set()['web'] == 1
# The log: what a round brought, against the state before it
def state(mins, u, note, prog, shelf=('0', '1', '3'), last=str(YEAR), **one):
    return ({i: dict(bookId=i, title='书' + i, category=BOOKS[int(i)]['category'], readUpdateTime=u) for i in shelf}, {'0': dict(bookId='0', noteCount=note, reviewCount=1, readingProgress=prog)},
            {last: dict(totalReadTime=mins * 60, shareInfo=dict(finishReadingBookIds=['1'] if u > 1 else []))}, one)


H = lambda n: dict(highlights=dict(stamp=n, data=dict(updated=[{}] * n)))
was, now = state(10, 1, 2, 40, **{'0': H(2)}), state(47, 2, 5, 43, **{'0': H(5), '1': {**H(4), 'progress': dict(stamp=9, data={})}})
w.save(w.D / 'settings.json', {**w.settings(), 'noweb': True})
c = w.changes(was, now)
assert (c['min'], c['new'], c['fin']) == (37, [3, 0], [['1', '书1']]), c
assert c['read'] == [['0', '书0', 40, 43], ['1', '书1', None, None]], ('web novels stay out while they are hidden', c['read'])
assert c['old'] == {'highlights': [1, 4]}, ('new highlights are not old ones', c['old'])
c = w.changes(({}, {}, {}, {}), now)
assert (c['min'], c['read'], c['new'], c['fin']) == (0, [], [0, 0], []) and c['old']['highlights'] == [2, 9], ('the first round has no news', c)
c = w.changes(was, (*now[:2], {**was[2], str(YEAR - 1): dict(totalReadTime=99999, shareInfo=dict(finishReadingBookIds=['0']))}, now[3]))
assert c['min'] == 0 and not c['fin'], ('an older year fetched only now is not news', c)
L = w.load(w.D / 'log.json')
assert len(L) == 1 and L[0]['left'] == 0 and not L[0]['error'] and L[0]['miss'] == [] and json.loads(hit('/api/log')[1])['log'] == L, L

# Updating by itself: when the next round is due
AT = lambda s: time.mktime(time.strptime(s, '%Y-%m-%d %H:%M'))


def next_after(at, every, clock='09:00', error=None):
    w.save(w.D / 'log.json', [{'at': AT(at) * 1000, 'error': error}])
    w.save(w.D / 'settings.json', {**w.settings(), 'auto': {'every': every, 'time': clock}})
    n = w.due()
    return n and time.strftime('%m-%d %H:%M', time.localtime(n))


assert next_after('2025-03-20 09:05', 24) == '03-21 09:00' and next_after('2025-03-20 02:00', 24) == '03-20 09:00'
assert next_after('2025-03-20 08:30', 24) == '03-20 10:30', 'rounds stay two hours apart'
assert next_after('2025-03-20 09:05', 72) == '03-23 09:00' and next_after('2025-03-30 21:10', 168, '20:30') == '04-06 20:30' and next_after('2025-03-20 09:05', 72, '20:30') == '03-23 20:30'
assert next_after('2025-03-20 09:05', 4) == '03-20 13:05' and next_after('2025-03-20 09:05', 0) is None
assert next_after('2025-03-20 09:05', 24, error=['错：太频繁', {}]) == '03-20 12:05' and next_after('2025-03-20 09:05', 24, error=['错：没回复', {}]) == '03-20 10:05'
assert next_after('2025-03-20 09:05', 4, error=['错：Key', {}]) is None and next_after('2025-03-20 09:05', 0, error=['错：太频繁', {}]) is None
assert w.auto_set({'every': 5, 'time': '25:00'}) == w.auto_set({'every': True}) == {'every': 24, 'time': '09:00'}

# The background mode takes the key from the Keychain, keeps one typed into the page there, and never in a file
E = b'{"every":8,"time":"07:30"}'
assert hit('/api/auto', E, Origin=U)[0] == 404 and hit('/api/start', b'{}', Origin=U)[0] == 400
ring, real_ring = [], w.keychain
w.keychain = lambda key='': (ring.append(key) if key else None, ring[-1] if ring else '')[1]


def rest():
    for _ in range(200):
        if not w.STATE['running']:
            return w.load(w.D / 'log.json')
        time.sleep(.05)


w.AUTO = True
assert hit('/api/auto', E)[0] == 403 and hit('/api/auto', E, Origin='https://evil.example')[0] == 403
assert hit('/api/auto', E, Origin=U)[0] == 200 and {**json.loads(hit('/api/status')[1])['auto'], 'next': 0} == {'every': 8, 'time': '07:30', 'next': 0}
assert hit('/api/start', b'{}', Origin=U)[0] == 400
(w.D / 'log.json').unlink()
w.tick()
assert rest()[0]['error'][0] == '错：没有 Key' and w.due() is None
time.sleep(.01)      # entries are told apart by the millisecond they started
assert hit('/api/start', K, Origin=U)[0] == 202 and not rest()[0]['error'] and ring == ['wrk-test-000000'], ring
assert len(rest()) == 2 and w.due() > time.time()
w.tick()
assert not w.STATE['running'] and len(rest()) == 2, 'nothing starts before it is due'
w.save(w.D / 'log.json', [{'at': 1, 'error': ''}])
w.after = lambda: [{'zh': '别处', 'en': 'elsewhere'}]
calls.clear(); w.tick()
assert rest()[0]['miss'][0]['en'] == 'elsewhere' and len(calls) == 4 and len(w.load(w.D / 'log.json')) == 2
fail.update({1: 401}); calls.clear(); ring[:] = ['wrk-test-old000']
w.save(w.D / 'log.json', [{'at': 1, 'error': ['错：Key', {}]}])
assert hit('/api/start', K, Origin=U)[0] == 202 and rest()[0]['error'][0] == '错：Key' and ring == ['wrk-test-old000'], 'a refused key is not kept'
assert rest()[0]['left'] is None and not [f for f in T.rglob('*') if f.is_file() and b'wrk-test' in f.read_bytes()], 'the key was written to a file'
w.save(w.D / 'log.json', [{'at': 2, 'error': ''}, {'at': 1, 'error': ''}]); calls.clear()
assert hit('/api/start', K, Origin=U)[0] == 202 and [x['at'] for x in rest()] == [2, 1] and w.STATE['error'][0] == '错：新 Key' and ring == ['wrk-test-old000'], 'a mistyped new key must not stop the updates'
fail.clear(); fail.update({1: 500, 2: 500}); calls.clear()
assert hit('/api/start', K, Origin=U)[0] == 202 and rest()[0]['error'][0] == '错：没回复' and ring == ['wrk-test-old000'], 'a key WeRead never answered is not kept'
fail.clear(); w.AUTO, w.after, w.keychain = False, lambda: [], real_ring
assert hit('/api/clear', b'{}')[0] == 403 and hit('/api/clear', b'{}', Origin='https://evil.example')[0] == 403
top = rest()[0]
assert hit('/api/clear', b'{}', Origin=U)[0] == 200 and rest() == [top], 'the last round has to stay, or the next one starts at once'
assert hit('/api/friend', b'x', Origin=U)[0] == 404, 'without a folder for it the browser downloads the page'
kept = []
w.friend = lambda html: kept.append(html) or 'here'
assert hit('/api/friend', b'x')[0] == 403 and hit('/api/friend', b'x', Origin='https://evil.example')[0] == 403 and not kept
assert json.loads(hit('/api/friend', b'<html>', Origin=U)[1]) == {'at': 'here'} and kept == [b'<html>']
w.friend = None
assert hit('/api/share', b'x', Origin=U)[0] == 404 and json.loads(hit('/api/status')[1])['link'] is None, 'without a program that can do it nothing goes online'
kept.clear(); w.share, w.link = lambda html: kept.append(html) or ({'url': 'https://x/'} if html else {}), lambda: {'url': 'https://x/'}
assert hit('/api/share', b'x')[0] == 403 and hit('/api/share', b'x', Origin='https://evil.example')[0] == 403 and not kept, 'only the page itself may put something online'
assert json.loads(hit('/api/share', b'<html>', Origin=U)[1]) == {'url': 'https://x/'} == json.loads(hit('/api/status')[1])['link'] and json.loads(hit('/api/share', b'', Origin=U)[1]) == {} and kept == [b'<html>', b'']
w.share, w.link = lambda html: 1 / 0, lambda: {}
assert hit('/api/share', b'<html>', Origin=U)[0] == 502; w.share = None
# Words: only a computer with the marker file can edit them, only from its own page, and bad braces are refused
J = lambda k, v, lang='zh': json.dumps({'lang': lang, 'rows': {k: v}}).encode()
w.COPY = T / 'copy'
w.COPY.mkdir()
SRC = '# note\n[首屏]\n标题（可用 {年} {本数}） = {年} 年\n旁边 =\n'
for n in w.LANGS:
    (w.COPY / f'{n}.txt').write_text(SRC, encoding='utf-8')
assert hit('/api/text')[0] == 404 and hit('/api/text', J('标题', 'x'), Origin=U)[0] == 403
w.EDITOR = w.COPY / '.editor'
w.EDITOR.touch()
assert hit('/api/text')[0] == 200
assert hit('/api/text', J('标题', 'x'))[0] == 403 and hit('/api/text', J('标题', 'x'), Origin='https://evil.example')[0] == 403
assert hit('/api/text', J('标题', '{作者}'), Origin=U)[0] == 400 and hit('/api/text', J('标题', 'x', '../zh'), Origin=U)[0] == 400
assert (w.COPY / 'zh.txt').read_text(encoding='utf-8') == SRC
assert hit('/api/text', J('标题', '{本数|book|books} finished', 'en'), Origin=U)[0] == 200
assert (w.COPY / 'en.txt').read_text(encoding='utf-8') == SRC.replace('{年} 年', '{本数|book|books} finished') and (w.COPY / 'zh.txt').read_text(encoding='utf-8') == SRC
assert '{本数|book|books} finished' in hit('/text.js')[1].decode()
s.shutdown()

# Two sections must not style the same class: a whole rule written twice at the top level means a name was reused
flat = re.sub(r'/\*.*?\*/|@[^{;]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}', '', (SITE / 'style.css').read_text(encoding='utf-8'), flags=re.S)
rules = [' '.join(r.split()) for r in re.findall(r'([^{}]+)\{[^{}]*\}', flat)]
twice = {r for r in rules if rules.count(r) > 1}
assert len(rules) > 200 and not twice, f'styled twice: {twice}'

# The painted themes: the same names everywhere, every picture is there and written down once, so that a page loads only those of its theme
css, names = (SITE / 'style.css').read_text(encoding='utf-8'), re.findall(r'^ {6}(\S+): \{$', (SITE / 'themes.js').read_text(encoding='utf-8').split('ART = {')[1].split('root = ')[0], re.M)
art = re.findall(r'url\((art/[^)]+)\)', css)
assert len(names) == 4 and set(names) == set(w.PAGE['col'][6:]) and all(f"[data-col='{n}'] {{" in css for n in names), names
assert len(art) == len(set(art)) and {SITE / f for f in art} == set((SITE / 'art').iterdir()), set(art) ^ {f'art/{f.name}' for f in (SITE / 'art').iterdir()}

# A required field that is hidden and empty stops the key form without a word
assert ' required' not in (SITE / 'setup.js').read_text(encoding='utf-8')

# The two languages match: same keys, same placeholders, everything the code asks for exists, text.js is up to date
w.COPY = w.ROOT / 'copy'
if w.COPY.exists():
    zh, en = ({k: (ph, v) for _, k, ph, v in w.copy_rows(n)} for n in w.LANGS)
    assert not zh.keys() - en.keys(), zh.keys() - en.keys()
    for d in (zh, en):
        assert not [k for k, (ph, v) in d.items() if w.bad_braces(v, ph)], 'unknown placeholder'
    assert not [k for k in zh if zh[k][0] != en[k][0]], 'placeholders differ'
    src = ''.join((SITE / f).read_text(encoding='utf-8') for f in ('app.js', 'who.js', 'map.js', 'themes.js', 'setup.js', 'export.js', 'stamps.js', 'words.js', 'web.js', 'index.html'))
    used = set(re.findall(r"\b(?:X|txt|of|unit)\(\s*'([^'$]+)'", src)) | set(re.findall(r'data-(?:text|aria)="([^"]+)"', src)) | set(re.findall(r"'(错：[^']+|正在[^' ]+)'", (w.ROOT / 'weread.py').read_text(encoding='utf-8')))
    assert not used - zh.keys(), used - zh.keys()
    parts = set(re.findall(r"'(info|detail|words|thoughts|highlights|progress)', '/", (w.ROOT / 'weread.py').read_text(encoding='utf-8')))
    assert len(parts) == 6 and not {'补 ' + k for k in parts} - zh.keys(), 'the log has no words for a part'
    old = (SITE / 'text.js').read_text(encoding='utf-8')
    w.copy_js()
    assert (w.O / 'text.js').read_text(encoding='utf-8') == old, 'site/text.js is out of date: run python3 weread.py --demo --build'

# The demo builds from nothing and never touches real data
w.use(T / 'demo')
demo.make(w.D)
W, shelf = w.build()
assert len(W) >= 3 and all(w_['fin'] for w_ in W.values()) and not [e['t'] for y in W.values() for e in y['fin'] if not e['g'] or not e['d']]
assert all(w.cover(b['i']) for b in shelf)

# A page exported from the hosted version can be brought in: same page data, nothing twice, nobody else's shelf, no stray file names
src, first = w.D, w.build()
raw = {'shelf': w.load(src / 'shelf.json'), 'notebooks': w.load(src / 'notebooks.json')['books'], 'years': w.load(src / 'years.json'),
       'one': {**{f.stem: w.load(f) for f in w.B.glob('*.json')}, '../evil': {'info': {'stamp': 0}}}}


def packed(raw):
    (T / 'page.html').write_text('<p></p><script type="text/plain" id="raw">' + w.base64.b64encode(w.gzip.compress(json.dumps(raw).encode())).decode() + '</script>', encoding='utf-8')
    return T / 'page.html'


w.use(T / 'in')
assert w.bring_in(packed(raw)) == len(raw['years']) + sum(len(o) for i, o in raw['one'].items() if '/' not in i)
shutil.copy(src / 'authors.csv', w.D / 'authors.csv')
assert w.build() == first and w.bring_in(packed(raw)) == 0 and not (w.D / 'evil.json').exists()
old = json.loads(json.dumps(raw))
old['shelf']['books'] = [{**b, 'readUpdateTime': 1} for b in old['shelf']['books']]
old['one'] = {i: {k: {**v, 'stamp': 'old'} for k, v in o.items()} for i, o in old['one'].items()}
assert w.bring_in(packed(old)) == 0 and w.build() == first, 'an older file must not replace newer data'
for bad in (packed({**raw, 'shelf': {'books': [{**b, 'bookId': 'x' + b['bookId']} for b in raw['shelf']['books']]}}), w.O / 'index.html'):
    try:
        w.bring_in(bad); raise AssertionError('should have been refused')
    except ValueError as e:
        assert 'not' in str(e).lower() or 'no data' in str(e), e
assert w.build() == first
w.use(src)

# The live demo: every cover is there, nothing that takes a key, and the READMEs lead to sections and pictures that exist
demo.site(T / 'live' / 'dist')
live, pics = T / 'live' / 'dist', {f.stem for f in (T / 'live' / 'dist' / 'cover').iterdir()}
assert pics == {b['bookId'] for b in json.loads((T / 'live' / 'demo-data' / 'shelf.json').read_text(encoding='utf-8'))['books']}
assert not {'setup.js', 'web.js'} & {f.name for f in live.iterdir()} and 'class="demo"' in (live / 'index.html').read_text(encoding='utf-8')
code = ''.join((w.O / f).read_text(encoding='utf-8') for f in ('index.html', 'app.js'))
for f in ('README.md', 'README.zh-CN.md'):
    s = (w.ROOT / f).read_text(encoding='utf-8')
    for x in re.findall(r'docs/[\w/.-]+', s):
        assert (w.ROOT / x).exists(), f'{f}: {x} is missing'
    for x in set(re.findall(re.escape(demo.PAGES) + r'#(\w+)', s)) - {'shelf'}:
        assert f'id="{x}"' in code or f"'{x}'" in code, f'{f}: no section {x}'
w.use(src)

# The hosted version: its forwarder, and the browser's copy of build() must give exactly the same result
if shutil.which('node'):
    (w.D / 'authors.csv').unlink()                    # the reader's own table exists only on their computer
    w.build()
    subprocess.run(['node', str(w.ROOT / 'web' / 'test.mjs'), str(w.D)], check=True)
else:
    print('node not found: hosted version not checked')
shutil.rmtree(T)
print('all checks passed')
