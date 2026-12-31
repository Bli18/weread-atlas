"""Made-up reading data for `python3 weread.py --demo`, tests and screenshots. Always the same result.

The reader, dates and thoughts are invented. The books are real titles; the only quotations are from works in the
public domain, in their original language. Covers are drawn here, so nothing is downloaded.

  python3 demo.py     put the page with this data into dist/, as plain files for any web server"""
import csv, datetime as dt, html, json, pathlib, random, shutil

CST = dt.timezone(dt.timedelta(hours=8))
YEARS = (2024, 2025, 2026)
LAST = dt.date(2026, 12, 27)

# year finished | title | author as WeRead writes it | category | notes: 0 none, 1 a few, 2 many, 3 most
FINISHED = '''
2024|呐喊|鲁迅|文学-现代文学|2
2024|长河|沈从文|文学-现代文学|1
2024|小径分岔的花园|[阿根廷]豪尔赫·路易斯·博尔赫斯|精品小说-外国小说|2
2024|Pride and Prejudice|Jane Austen|原版书-Fiction|2
2024|罗生门|[日]芥川龙之介|精品小说-外国小说|1
2024|变形记|[奥]弗兰茨·卡夫卡|精品小说-外国小说|1
2024|浮生六记|[清]沈复|文学-古代文学|2
2024|情感教育|[法]居斯塔夫·福楼拜|精品小说-外国小说|0
2024|人间词话|王国维|文学-古代文学|1
2024|瓦解|[尼日利亚]钦努阿·阿契贝|精品小说-外国小说|1
2024|物种起源|[英]查尔斯·达尔文|科学技术-自然科学|0
2024|雪国|[日]川端康成|精品小说-外国小说|0
2024|国富论|[英]亚当·斯密|经济理财-经济学|1
2024|佩德罗·巴拉莫|[墨西哥]胡安·鲁尔福|精品小说-外国小说|2
2025|彷徨|鲁迅|文学-现代文学|1
2025|Alice’s Adventures in Wonderland|Lewis Carroll|原版书-Fiction|1
2025|从文自传|沈从文|人物传记-自传|1
2025|阿莱夫|[阿根廷]豪尔赫·路易斯·博尔赫斯|精品小说-外国小说|2
2025|Emma|Jane Austen|原版书-Fiction|1
2025|樱桃园|[俄]安东·契诃夫|文学-戏剧|0
2025|玩偶之家|[挪威]亨利克·易卜生|文学-戏剧|1
2025|陶庵梦忆|[明]张岱|文学-古代文学|2
2025|吉檀迦利|[印度]泰戈尔|文学-诗歌|1
2025|宫女街|[埃及]纳吉布·马哈福兹|精品小说-外国小说|1
2025|你好，忧愁|[法]弗朗索瓦丝·萨冈|精品小说-外国小说|0
2025|繁花|金宇澄|精品小说-社会小说|2
2025|先知|[黎巴嫩]纪伯伦|文学-诗歌|1
2025|荷马史诗·奥德赛|[古希腊]荷马|文学-诗歌|1
2025|Walden|Henry David Thoreau|原版书-Nonfiction|3
2025|西西弗神话|[法]阿尔贝·加缪|哲学宗教-西方哲学|2
2025|不安之书|[葡]费尔南多·佩索阿|文学-散文随笔|2
2026|故事新编|鲁迅|文学-现代文学|1
2026|The Picture of Dorian Gray|Oscar Wilde|原版书-Fiction|1
2026|呼兰河传|萧红|文学-现代文学|2
2026|湘行散记|沈从文|文学-散文随笔|2
2026|布罗迪报告|[阿根廷]豪尔赫·路易斯·博尔赫斯|精品小说-外国小说|2
2026|死魂灵|[俄]果戈理|精品小说-外国小说|1
2026|朝圣|[巴西]保罗·柯艾略|精品小说-外国小说|0
2026|Persuasion|Jane Austen|原版书-Fiction|1
2026|Moby-Dick|Herman Melville|原版书-Fiction|3
2026|玉米人|[危地马拉]米格尔·安赫尔·阿斯图里亚斯|精品小说-外国小说|1
2026|受戒|汪曾祺|文学-现代文学|2
2026|The Garden Party|Katherine Mansfield|原版书-Fiction|1
2026|Dubliners|James Joyce|原版书-Fiction|2
2026|风沙星辰|[法]安托万·德·圣埃克苏佩里|文学-散文随笔|1
2026|My Ántonia|Willa Cather|原版书-Fiction|2
2026|罪与罚|[俄]陀思妥耶夫斯基|精品小说-外国小说|2
2026|宇宙奇趣|[意]伊塔洛·卡尔维诺|精品小说-外国小说|2
2026|俄狄浦斯王|[古希腊]索福克勒斯|文学-戏剧|1
2026|移居北方的时节|[苏丹]塔依卜·萨利赫|精品小说-外国小说|1
2026|三个火枪手|[法]大仲马|精品小说-外国小说|0
2026|魔山|[德]托马斯·曼|精品小说-外国小说|2
2026|倾城之恋|张爱玲|文学-现代文学|1
2026|荒原狼|[德]赫尔曼·黑塞|精品小说-外国小说|1
2026|古都|[日]川端康成|精品小说-外国小说|1
2026|二十首情诗和一首绝望的歌|[智利]巴勃罗·聂鲁达|文学-诗歌|1
2026|布鲁克林有棵树|[美]贝蒂·史密斯|精品小说-外国小说|1
2026|耻|[南非]J.M.库切|精品小说-外国小说|1
2026|Great Expectations|Charles Dickens|原版书-Fiction|2
2026|伤心咖啡馆之歌|[美]卡森·麦卡勒斯|精品小说-外国小说|0
2026|素食者|[韩]韩江|精品小说-外国小说|1
2026|安徒生童话|[丹麦]安徒生|文学-童话|0
2026|我的名字叫红|[土耳其]奥尔罕·帕慕克|精品小说-外国小说|2
2026|堂吉诃德|[西班牙]塞万提斯|精品小说-外国小说|2
2026|一个人的村庄|刘亮程|文学-散文随笔|1
2026|长日留痕|[英]石黑一雄|精品小说-外国小说|1
2026|茶馆|老舍|文学-戏剧|1
2026|尘埃落定|阿来|精品小说-社会小说|1
2026|城南旧事|林海音|文学-现代文学|0
2026|史记选|[汉]司马迁|历史-中国历史|2
2026|里斯本围城史|[葡]若泽·萨拉马戈|精品小说-外国小说|1
2026|家|巴金|文学-现代文学|0
2026|太阳照常升起|[美]海明威|精品小说-外国小说|0
2026|时间的秩序|[意]卡洛·罗韦利|科学技术-自然科学|1
2026|The Story of an African Farm|Olive Schreiner|原版书-Fiction|0
2026|使女的故事|[加拿大]玛格丽特·阿特伍德|精品小说-外国小说|1
2026|姆咪谷的伙伴们|[芬兰]托芙·扬松|文学-童话|0'''
# not finished: title | author | category | percent read, 0 = never opened
OTHERS = '''
尤利西斯|[爱尔兰]詹姆斯·乔伊斯|精品小说-外国小说|34
追忆似水年华|[法]马塞尔·普鲁斯特|精品小说-外国小说|21
Middlemarch|George Eliot|原版书-Fiction|62
论语|孔子|哲学宗教-东方哲学|78
艺术的故事|[英]贡布里希|艺术-艺术史|45
源氏物语|[日]紫式部|精品小说-外国小说|17
纯粹理性批判|[德]康德|哲学宗教-西方哲学|4
聊斋志异|[清]蒲松龄|文学-古代文学|0
战争与和平|[俄]列夫·托尔斯泰|精品小说-外国小说|0
辛波斯卡诗选|[波兰]维斯瓦娃·辛波斯卡|文学-诗歌|0
过于喧嚣的孤独|[捷克]博胡米尔·赫拉巴尔|精品小说-外国小说|0
烛烬|[匈牙利]马洛伊·山多尔|精品小说-外国小说|0
饥饿|[挪威]克努特·汉姆生|精品小说-外国小说|0
亡军的将领|[阿尔巴尼亚]伊斯梅尔·卡达莱|精品小说-外国小说|0
梦游之地|[莫桑比克]米亚·科托|精品小说-外国小说|0
深入北方的小路|[澳大利亚]理查德·弗兰纳根|精品小说-外国小说|0
战争哀歌|[越南]保宁|精品小说-外国小说|0
火山下的人间王国|[古巴]阿莱霍·卡彭铁尔|精品小说-外国小说|0
Frankenstein|Mary Shelley|原版书-Fiction|0
Leaves of Grass|Walt Whitman|原版书-Poetry|0
天演论|[英]赫胥黎|科学技术-自然科学|0
西方哲学史|[英]伯特兰·罗素|哲学宗教-西方哲学|0'''
PLACED = '''Oscar Wilde,Ireland
Willa Cather,United States
Charles Dickens,United Kingdom
Olive Schreiner,South Africa
[古希腊]索福克勒斯,Greece
Jane Austen,United Kingdom
Lewis Carroll,United Kingdom
George Eliot,United Kingdom
Mary Shelley,United Kingdom
[英]查尔斯·达尔文,United Kingdom
[英]贡布里希,United Kingdom
Henry David Thoreau,United States
Herman Melville,United States
Walt Whitman,United States
[美]贝蒂·史密斯,United States
Katherine Mansfield,New Zealand
James Joyce,Ireland
[古希腊]荷马,Greece
[奥]弗兰茨·卡夫卡,Austria
[法]阿尔贝·加缪,France
林海音,China,Taiwan
孔子,China,Shandong
[清]蒲松龄,China,Shandong'''
QUOTES = {
    '呐喊': ['希望是本无所谓有，无所谓无的。这正如地上的路；其实地上本没有路，走的人多了，也便成了路。'],
    '人间词话': ['以我观物，故物皆著我之色彩。'],
    '浮生六记': ['布衣菜饭，可乐终身，不必作远游计也。'],
    '陶庵梦忆': ['雾凇沆砀，天与云与山与水，上下一白。', '人无癖不可与交，以其无深情也。'],
    '史记选': ['桃李不言，下自成蹊。', '天下熙熙，皆为利来；天下攘攘，皆为利往。'],
    'Pride and Prejudice': ['It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.'],
    'Emma': ['One half of the world cannot understand the pleasures of the other.'],
    'Persuasion': ['You pierce my soul. I am half agony, half hope.'],
    'Alice’s Adventures in Wonderland': ['Curiouser and curiouser!'],
    'Walden': ['I went to the woods because I wished to live deliberately, to front only the essential facts of life.', 'Our life is frittered away by detail.', 'Time is but the stream I go a-fishing in.'],
    'Moby-Dick': ['Call me Ishmael.', 'It is not down in any map; true places never are.', 'Better sleep with a sober cannibal than a drunken Christian.'],
    'The Picture of Dorian Gray': ['The only way to get rid of a temptation is to yield to it.'],
    'My Ántonia': ['That is happiness; to be dissolved into something complete and great.'],
    'Dubliners': ['Yes, the newspapers were right: snow was general all over Ireland.'],
    'The Garden Party': ['And after all the weather was ideal.'],
}
ZH = '''这一段读了三遍，第三遍才发现他早就把结局写在这里了。
地铁上读到这里，坐过了一站。
人物一句话都没说，可是什么都说了。
原来名字是这个意思，前面白白错过了。
翻回第一章对照着看，两处的雨是同一场。
这里的停顿比对话有力。
想起外婆家的院子，也是这样的下午。
不同意，但说不出哪里不对，先记着。
写饭菜写得真好，看饿了。
换了一个人讲，同一件事就不一样了。
他写地方，其实是在写时间。
这句应该抄下来贴在桌上。
第一次读的时候跳过了这一章，可惜。
结尾收得很轻，合上书才觉得重。
这个比喻用了一整页，值得。
读慢一点，后面不多了。
原来那封信一直没有寄出去。
两个人都在说谎，只有读者知道。'''.split('\n')
EN = '''The narrator hides behind the sentence, then steps out from it.
Read this on the ferry. Right place for it.
Nobody in the room says what they mean, and everyone understands.
I like how long this paragraph takes to arrive.
Back to chapter one after this. The clue was already there.
Funny, then suddenly not funny at all.
He measures everything except the thing that matters.
The weather is doing half of the storytelling.
Copied this into my notebook.
I disagree, and I am still thinking about why.
A whole chapter about rope, and I did not skip a word.
This is the line I will remember from the book.'''.split('\n')
# ground, ink: muted on purpose
INK = [('#3f4a45', '#e9ebe4'), ('#c9c4b6', '#35352f'), ('#5b6470', '#eceef0'), ('#d9d6cf', '#3a3a38'), ('#7a6a5d', '#f1ece6'), ('#a9b3ab', '#2c3430'), ('#8b8f98', '#fafafa'), ('#b9aaa0', '#33302d'), ('#2f3338', '#d9dcdf')]


def svg(title, author, r):
    bg, ink = r.choice(INK)
    latin = title[0].isascii()
    width, size = (11, 31) if latin else (5, 36)
    lines = ['']
    for x in title.split() if latin else title:
        gap = ' ' if latin and lines[-1] else ''
        if len(lines[-1] + gap + x) > width and lines[-1]:
            lines.append(x)
        else:
            lines[-1] += gap + x
    x, y = r.choice([60, 125, 190]), r.choice([215, 235, 250])
    art = r.choice([
        ''.join(f'<circle cx="{x}" cy="{y}" r="{k}"/>' for k in range(12, 78, 11)),
        ''.join(f'<path d="M28 {k}H222"/>' for k in range(200, 290, 9)),
        f'<circle cx="{x}" cy="{y}" r="44" fill="{ink}" stroke="none"/>',
        ''.join(f'<path d="M{k} 290V{290 - r.randrange(14, 92)}"/>' for k in range(30, 224, 12)),
        ''.join(f'<path d="M28 {k}Q76 {k - 26} 125 {k}T222 {k}"/>' for k in range(215, 285, 13))])
    who = author.split(']')[-1]
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="250" height="360" viewBox="0 0 250 360"><rect width="250" height="360" fill="{bg}"/>'
            f'<g fill="none" stroke="{ink}" stroke-width="1.5" opacity=".45">{art}</g>'
            f'<g fill="{ink}" font-family="Georgia,Songti SC,STSong,SimSun,Noto Serif CJK SC,serif">'
            + ''.join(f'<text x="28" y="{62 + k * (size + 7)}" font-size="{size}">{html.escape(t)}</text>' for k, t in enumerate(lines))
            + f'<text x="28" y="330" font-size="{14 if len(who) < 15 else 12}">{html.escape(who)}</text></g></svg>')


def make(D):
    r = random.Random(20260101)
    at = lambda d, h=12: int(dt.datetime(d.year, d.month, d.day, h, tzinfo=CST).timestamp())
    day = lambda n: dt.timedelta(days=n)
    dump = lambda p, o: p.write_text(json.dumps(o, ensure_ascii=False), encoding='utf-8')
    for f in ('books', 'covers'):
        (D / f).mkdir(parents=True, exist_ok=True)
    books, notes, total, done = [], [], {}, {y: [] for y in YEARS}
    rows = [x.split('|') for x in FINISHED.strip().split('\n')]
    slots = {y: [x for x in rows if x[0] == str(y)] for y in YEARS}

    def add(title, author, cat, read, level, pct, end):
        """One book: `read` is {date: minutes}, empty if it was never opened."""
        i = f'demo{len(books) + 1:03}'
        latin = title[0].isascii()
        quotes, pool = QUOTES.get(title, []), EN if latin else ZH
        thoughts = r.sample(pool, min(len(pool), (0, 2, 6, 12)[level])) if read else []
        lines = max(len(quotes), (0, r.randrange(3, 12), r.randrange(18, 45), r.randrange(60, 95))[level]) if read else 0
        days = sorted(read)
        books.append(dict(bookId=i, title=title, author=author, category=cat, readUpdateTime=at(days[-1]) if days else 0, finishReading=int(pct == 100), secret=0, cover=''))
        if lines or thoughts:
            notes.append(dict(bookId=i, noteCount=lines, reviewCount=len(thoughts), sort=len(books)))
        if days:
            when = lambda k: at(days[k * len(days) // 20 % len(days)], 21)
            dump(D / 'books' / f'{i}.json', dict(
                detail=dict(data=dict(finishedDate=at(end) if pct == 100 else 0, readingTime=sum(read.values()) * 60, totalReadDay=len(days),
                                      readDetail=dict(beginReadingDate=at(days[0]), lastReadingDate=at(days[-1]), data=[dict(readDate=at(d, 0), readTime=read[d] * 60) for d in days]))),
                progress=dict(data=dict(book=dict(progress=pct))),
                words=dict(data=dict(n=sum(read.values()) * (330 + len(books) * 97 % 400))),
                highlights=dict(data=dict(updated=[dict(markText=q, chapterIdx=k, range='1-2', createTime=when(k * 7 + 3)) for k, q in enumerate(quotes)])),
                thoughts=dict(data=dict(reviews=[dict(review=dict(content=t, abstract=quotes[k] if k < len(quotes) else '', createTime=when(k * 5 + 2))) for k, t in enumerate(thoughts)]))))
            for d in days:
                total[d] = total.get(d, 0) + read[d]
        (D / 'covers' / i).write_text(svg(title, author, r), encoding='utf-8')
        return i

    def days_between(a, b, n):
        span = (b - a).days
        return {a + day(x): r.randrange(12, 75) for x in sorted({0, span, *(r.randrange(span + 1) for _ in range(n))})}

    for y in YEARS:
        n, first = len(slots[y]), dt.date(y, 1, 6)
        for k, (_, title, author, cat, level) in enumerate(slots[y]):
            end = first + day(round(k * 350 / n) + r.randrange(0, 8))
            end = min(end, LAST)
            span = r.choice([3, 5, 6, 9, 14, 18, 24, 33, 48, 90])
            read = days_between(end - day(span), end, min(span, r.randrange(4, 15)))
            if k % 6 == 4:            # some books were put down for a year or more
                read.update(days_between(end - day(r.randrange(400, 980)), end - day(380), r.randrange(3, 9)))
            done[y].append(add(title, author, cat, read, int(level), 100, end))
    for title, author, cat, pct in (x.split('|') for x in OTHERS.strip().split('\n')):
        end = LAST - day(r.randrange(0, 150))
        add(title, author, cat, days_between(end - day(r.randrange(20, 120)), end, 3 + int(pct) // 5) if int(pct) else {}, int(pct) // 30, int(pct), end)
    d = dt.date(YEARS[0], 1, 1)
    while d <= LAST:                  # everyday reading that belongs to no particular book
        if r.random() < .45:
            total[d] = total.get(d, 0) + r.randrange(5, 40)
        d += day(1)
    years = {}
    top = {b['bookId']: b['category'].split('-')[0] for b in books}
    for y in YEARS:
        mine = {d: m for d, m in total.items() if d.year == y}
        cats, length = {}, 0
        for i in done[y]:
            b = json.loads((D / 'books' / f'{i}.json').read_text(encoding='utf-8'))
            length += b['words']['data']['n']
            c = cats.setdefault(top[i], [0, 0])
            c[0] += b['detail']['data']['readingTime']
            c[1] += 1
        note = sum(x['noteCount'] + x['reviewCount'] for x in notes if x['bookId'] in done[y])
        years[y] = dict(fetched=min(f'{y}-12-31', LAST.isoformat()), totalReadTime=sum(mine.values()) * 60, readDays=len(mine), dayAverageReadTime=sum(mine.values()) * 60 // 365,
                        readTimes={at(dt.date(y, m, 1), 0): sum(v for d, v in mine.items() if d.month == m) * 60 for m in range(1, 13)},
                        dailyReadTimes={at(d, 0): m * 60 for d, m in mine.items()}, readStat=[dict(stat='笔记', counts=f'{note}条')],
                        preferCategory=[dict(categoryTitle=c, parentCategoryTitle=c, readingTime=v[0], readingCount=v[1]) for c, v in cats.items()],
                        shareInfo=dict(finishReadingBookIds=done[y], finishReadingWordCount=length))
    dump(D / 'shelf.json', dict(books=books))
    dump(D / 'notebooks.json', dict(books=notes))
    dump(D / 'years.json', years)
    with open(D / 'authors.csv', 'w', encoding='utf-8-sig', newline='') as h:
        csv.writer(h).writerows([['author', 'country', 'province', 'books']] + [(x + ',,').split(',')[:3] + [''] for x in PLACED.split('\n')])


HOME = 'https://github.com/Bli18/weread-passport'
PAGES = 'https://bli18.github.io/weread-passport/'
HOSTED = 'https://weread-passport.bli18.workers.dev/'
# Both languages are in the file; the page sets lang on <html>, and that shows one of them
NOTE = f'''<style>.demo{{margin:0;padding:9px 16px;font-size:15px;line-height:1.6;text-align:center;background:var(--ink);color:var(--paper)}}
.demo a{{color:inherit;margin-left:14px;white-space:nowrap}}html:lang(zh) .demo [lang=en],html:lang(en) .demo [lang=zh]{{display:none}}
/* the opening still fits one screen with this line above it */
@media(min-width:1000px){{.yy{{width:min(68vw,100%,calc((100svh - 212px)*1.88))}}}}@media(max-width:600px){{.yy{{width:min(100%,calc((100svh - 238px)*.45))}}}}</style>
<p class="demo"><span lang="zh">这是示例，数据是虚构的。<a href="{HOSTED}">填 Key 做我的</a><a href="{HOME}/blob/main/README.zh-CN.md">GitHub</a></span><span lang="en">A sample with made-up data. <a href="{HOSTED}">Make mine</a><a href="{HOME}">GitHub</a></span></p>
'''
CARD = f'''<meta property="og:title" content="WeRead Passport · 微信读书年度总结">
<meta property="og:description" content="把微信读书记录做成一份年度总结。A year in review for WeChat Reading.">
<meta property="og:url" content="{PAGES}"><meta property="og:image" content="{PAGES}social.png"><meta name="twitter:card" content="summary_large_image">
'''


def site(out):
    """The sample page as plain files. No key, no fetching: without weread.py or the worker the page only shows."""
    import weread as w
    w.use(out.parent / 'demo-data')
    make(w.D)
    w.build()
    if out.exists():
        shutil.rmtree(out)
    shutil.copytree(w.ROOT / 'site', out, ignore=shutil.ignore_patterns('*.txt', 'setup.js', 'web.js', 'build.js', 'export.js', 'tick.js'))
    shutil.copy(w.D / 'data.js', out)
    shutil.copy(w.ROOT / 'docs' / 'social.png', out)
    (out / 'cover').mkdir()
    for f in (w.D / 'covers').iterdir():
        shutil.copy(f, out / 'cover' / f'{f.name}.svg')      # web servers go by the file name
    page = (out / 'index.html').read_text(encoding='utf-8')
    for old, new in (('</head>', CARD + '</head>'), ('<header class="top">', NOTE + '<header class="top">'),
                     ('<script src="data.js">', "<script>window.COVER = (i) => 'cover/' + i + '.svg';</script>\n<script src=\"data.js\">")):
        assert page.count(old) == 1, old
        page = page.replace(old, new)
    (out / 'index.html').write_text(page, encoding='utf-8')


if __name__ == '__main__':
    site(pathlib.Path(__file__).resolve().parent / 'dist')
