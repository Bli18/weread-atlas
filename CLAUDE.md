# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Keep this file short: change the sentence that is no longer true; history is in git.

WeRead Passport turns a WeChat Reading (微信读书) history into a bilingual page: a review of each year, all years together, the notes and the bookshelf. It runs in two ways from the same `site/` folder: on the reader's own computer through `weread.py`, and as a website through a Cloudflare Worker where visitors paste their own key.

## Commands

```bash
python3 weread.py --demo            # open the page with made-up data (port 8765, no key needed)
python3 weread.py --demo --build    # rebuild demo data and site/text.js, offline, no server
python3 weread.py --build           # rebuild data/data.js from replies already fetched
python3 weread.py --no-browser      # local page without opening a browser
python3 weread.py --background      # stay open on port 8765 and update by itself (macOS)
python3 weread.py --import FILE     # merge a page exported from the hosted version into data/
python3 test_weread.py              # all checks, offline
python3 demo.py                     # put the live demo into dist/, plain files for any web server
npx wrangler dev                    # try the hosted version
npx wrangler deploy                 # put it online
```

- Python 3.9+, standard library only (Pillow just for `--sheets` and `--share`). No linter, package manager or bundler; files in `site/` are served as they are.
- `test_weread.py` is one script of plain asserts that runs top to bottom; single tests cannot be picked. It starts `web/test.mjs` itself, and **skips the hosted checks with only a printed line if `node` is missing**. By hand `web/test.mjs` fails on `demo-data/`, which has an `authors.csv`.
- CI runs the tests and a demo build on Linux, Windows and macOS, with Python 3.9 and 3.14.
- `site/*.js` is formatted with `prettier --print-width 140 --single-quote`, except `maps.js`, `text.js` and `lib/`.

## Architecture

**Raw replies are kept, everything else is derived.** `fetch()` saves WeRead's replies unchanged in `data/` (`shelf.json`, `notebooks.json`, `years.json`, `books/<id>.json`). `build()` turns them into `data/data.js`, which defines `window.WR` (one object per year, plus finished and in-progress books), `SHELF`, `YEARS` and `META`. Changing either never needs a new fetch.

**Fetching goes in seven steps, latest year first:** shelf and the latest year's totals (4 requests, then the page can be drawn), that year's finishing dates, earlier years' totals, the latest year's thoughts, highlights and book lengths, its unfinished books, then the same for earlier years. `plan()` lists what is still missing after every request, so a round can stop anywhere and the next goes on from there. `rev` in the status goes up when there is something new; `setup.js` then swaps the data and fires `data`, and `app.js` redraws without a reload, unless a dialog is open or a replay is running. `setup.js` also starts the next round by itself (`wr-gap` hours, `wr-run` remembers the last one in `localStorage`).

**The log and updating by itself exist only on the reader's own computer.** `job()` in `weread.py` takes a `snap()` before and after a round, and `changes()` turns the two into an entry of `data/log.json`, latest first: minutes from the yearly totals, books whose `readUpdateTime` moved, new notes from WeRead's own counts, older items filled in. `/api/log` serves it, `story()` in `setup.js` draws it. With `--background` (`AUTO`), `ticker()` starts a round when `due()` says so, from the log and `auto` in `data/settings.json`, so a restart or a sleeping computer loses nothing. `/api/clear` leaves the latest entry, or the next round would start at once. The page leaves its own timer alone then (`s.auto`). A program that imports `weread` can replace `before()`, `after()` and `places()` to do things around a round and to list other copies of the page.

**Two hosts, one page.** The logic exists twice and must stay in step:

| | On the reader's computer | Hosted |
|---|---|---|
| Fetching | `fetch()` in `weread.py` | `update()` in `site/web.js`, through `web/worker.js` |
| Building | `build()` in `weread.py` | `site/build.js` |
| Author name key | `norm()` in `weread.py` | `norm()` in `site/build.js`; the page itself uses `Who.key` in `site/who.js` in both cases |
| Replies kept in | `data/` | IndexedDB |
| Settings kept in | `data/settings.json`, given to the page as `window.SET` | `localStorage` key `wr-set` |
| Recognised by | `window.SET` | `window.API` |

`test_weread.py` fails if the two builds give different output. Nothing compares the two fetch orders: change `plan()` in both. A third case, the same files on a static host, has neither `window.SET` nor `window.API`: no key panel, no Wikidata lookup. That is the live demo at https://bli18.github.io/weread-passport/: `site()` in `demo.py` packs it, and `pages.yml` publishes it on every push to `main`. `#map`, `#fin` and the other section ids open that section, `#years`, `#notes` and `#shelf` the other pages; both READMEs link to them.

`index.html` is shared. `weread.py` inserts `window.SET` and `setup.js` while serving; `page()` in `web/worker.js` replaces the data and app scripts with `build.js` and `web.js`. Both do it by matching the script tags as text, so check both when you change those tags.

**Pages.** `EVERY` in `app.js` lists the four pages, `go()` finds the one for a hash. `finder()` is the search, filter and order that notes and shelf share, `settle()` the motion by which covers line up and come down, `Atlas.still()` the two maps of the all-years page.

**One-file export.** `site/export.js`, loaded by `setup.js` only when asked for, puts the page, its scripts, the data and freshly packed cover sheets into one HTML file. It cuts `index.html` at the first `<script src=` and lists the scripts itself, so a new script has to be added there too. The reader first picks the pages: `Export.only()` keeps what those need in the data and the choices, and sets `window.PAGES`. A new page, or a new field in `data.js`, needs its rule there; `web/test.mjs` checks it. The file defines `window.SAVED` (the reader's choices, read by `store` in `words.js`) and `window.SHEETS`. From the hosted version, with all four pages, it also carries the raw replies, stripped of what names the account; `bring_in()` in `weread.py` reads them. A program that imports `weread` can also put the friends' page online: with `share()` and `link()` set, the window shows the buttons for it (`/api/share`), otherwise there are none.

**Scripts are plain globals loaded in order**, not modules: maps, places, data, text, words, stamps, who, map, themes, app. A name declared twice at the top level breaks the whole page, and no test sees it: open the page.

**Painted themes** are four of the colours: pictures in `site/art/`, the last block of `style.css`, and `themes.js`, which cuts the wall at its seams into the opening, the strips at the sides and the columns. `paint(D)` does it for a document, also for the copy a picture is saved from. Each picture is written once, as a `--w-` variable of its theme, so that a page loads only the theme in use; a one-file page has them in `window.ART`. A new theme also goes into `weread.py` and `copy/`.

**Book records use short keys.** `i` id, `t` title, `a`/`an`/`ak` author as shown / first author / key, `g` country, `p` province, `s` opened, `d` finished, `n` highlights, `r` thoughts, `m` minutes, `q` days read, `pg` progress, `hl`/`hd` highlight texts and dates, `th` thoughts, both in full: `short()` cuts them where there is little room. `ds` holds the days it was read, **counted from `s`**, not dates. `web`, `sec` and `au` mark web novels, privately read books and audiobooks. The full list is `entry()` in `weread.py`.

**Hidden is not removed.** Marked and hidden books stay in `data.js`, and the page filters them. Only `--share` leaves them out. It keeps every highlight, and private books while on. For showing the page to others there is `pare()` in `export.js`, and `panel()` shows friends (`GUEST`) only the settings about looks: a new field in `data.js` that says something private has to be left out there, and `web/test.mjs` checks it.

**What waits to be seen.** `app.js` puts `anim` on `<html>` unless the reader wants less motion. Under it a section hides what will move until it gets `seen`, and `go` runs the motion (`enter()`). `anim` is off while a picture is saved, so hide things only under `.anim`. A section starts when the top of what moves in it (`mover()`) gets to about the middle of the window (`eye`), and starts over if the reader leaves before the end; rows still below the window wait as `later`. Within a section the picture comes first and its numbers after it (`.cols em`, `.ax small`, `.nm small` and so on): a new number needs a rule in both lists. `turn()` turns the blank covers of the opening over, slowly, fast, slowly (`beat()`), while `title()` counts along; `turned()` ends that early, so call it before anything reads the title. `fall()` lets the covers of the year fly to the timeline while scrolling, `swap()` moves the finished books from one view to another, `contents()` draws the list at the side from `NAMES`: a new section goes in there too.

**Screens and browsers.** Windows laptops at 125% or 150% leave the page only 585 to 730 px of height, a Mac about 790, iPhones 550 to 660. Whatever has to be seen at once is sized with `svh`: the year of the opening takes the same share of every window, and the maps fit below the timeline during a replay. `watch()` starts a section in a low window as soon as it fills the screen. The top of `words.js` rewrites the style sheet for browsers without `light-dark()` and popovers (iPhones before iOS 17.5, several Chinese ones) and stands in for popovers; `@supports not` at the end of `style.css` covers those without `color-mix()`. In scripts use `POP`, not `:popover-open`. Try a change at 1280×585, 1366×633, 1440×790, 390×664 and 375×553, and with real data, whose timeline is taller.

**Playing.** `play()` moves the page (`glide()`), section by section, and starts what moves only when the page has come to rest, or frames are dropped. `run` is the start time of the current run and 0 while paused; every wait gives up when it changes. `bar()` draws a button for every section.

**Windows.** A book opens beside the page (`pane(true)`), stamps and lists in the middle, all in `#dlg`. The arrows go through the list it was opened from (`LISTS`). On touch screens an open window has an entry in the history, so the back gesture closes it.

**Views of a section.** `part(id, views)` in `app.js` draws the switch of the finished books, the hours and the timelines, and remembers the choice in `wr-view`. A view that cannot be drawn is not offered, for example lengths while more than a third of the books have none.

**Author origin is not in WeRead's API.** Order: set by hand in the page (`own`) > `data/authors.csv` > `site/authors.txt` > a tag such as `[美]` in front of the name > Wikidata (`wiki`).

**Neither are English names.** Order: by hand (`nm`) > `data/names.txt` > `site/names.txt` > Wikidata (`nw`) > the Chinese name. `nm` and `nw` are keyed by book id, or `@` and the author's key. A title counts only together with its author, because different books share titles. The builds add `te` and `ae`; `english()` in `app.js` swaps them in on the English page and keeps the originals in `zt` and `za`, so whatever looks at a name's language or key must use those. Authors' names go to Wikidata to find countries; titles and names go there only while the page is in English, and never those of privately read books.

## Changing things

- **Text:** edit `copy/zh.txt` and `copy/en.txt`, never `site/text.js`. Then run `python3 weread.py --demo --build`. The Chinese phrase on the left is the key in code (`txt('…')`, `X('…')`, `data-text`). Both files need the same keys and the same `{placeholders}`, or the tests fail.
- **A setting:** add it to `PAGE` in `weread.py` (allowed values, default first) and to `DEF` in `site/app.js`. `page_clean()` silently drops anything it does not know.
- **An author:** one place per line in `site/authors.txt`; English names of authors and their books in `site/names.txt`.
- **A country:** `site/places.js` for name, code, continent and English name; `DEF` in `site/stamps.js` for its own stamp. Without one it gets the stamp of its continent. Name tags are in `BRACKET`, in both `weread.py` and `site/build.js`.
- **A new API call:** add it to `CALLS` in `web/worker.js` too; the worker refuses everything not listed. A new outside address also needs the Content-Security-Policy there and a line under Privacy in both READMEs.
- **A section:** it needs an id and a heading; then it is listed under **Export**, the only place to save from, where one section can be picked. That window has a page each for pictures, the poster, the friends' page and the full page (`openOut()`). Check the saved picture: html2canvas sizes `::before` and `::after` by the window on screen, not by the picture, so use elements or backgrounds for what depends on the width. `.exp` in `style.css` is the look while a picture is drawn, `.sq` the one for squares. `SQ` in `app.js` holds how wide a square may get and which list may be cut short; never cut one whose title gives a number.
- **README:** `README.md` and `README.zh-CN.md` change together, section by section. What a visitor can try comes first, long text is folded. Screenshots, demo data only: `docs/screenshots/<name>-en.webp` and `-zh.webp`, 840 px wide, each with a `-dark` twin; `docs/social.png` is the card for shared links.

## Limits that are not obvious from the code

- WeRead starts refusing after about 100 requests in a row. Keep 60 per round, 5 s apart, rounds 2 hours apart (3 after a refusal), and the full stop at the first 401, 403 or 499. Test with the fake replies in `test_weread.py`.
- The key is only in memory (of the open page, and of `weread.py` during a round) and in the `Authorization` header, so a refresh loses it. The one exception is the reader ticking “记住 Key”, off by default: then it is in `localStorage` as `wr-key` until unticked, refused with 401 or cleared. It must never reach an exported file, and the tests look for it in every file `weread.py` writes. With `--background` the key is in the macOS Keychain (`keychain()`), where a key typed into the page goes once WeRead has answered it with data. A refused one leaves the old key, the log and the schedule alone (`错：新 Key`), unless the old one had been refused too; it is passed through stdin, never as an argument. Request logs on the worker stay off.
- The local server answers only its own host and origin, on every new route too.
- Totals for hours and days are WeRead's own and include web novels and audiobooks, whatever Settings hides. They cannot be split. The characters read in a year (`finishReadingWordCount`, `w` in `YEARS`) include web novels too and leave out books the reader imported (ids starting with `CB_`). The page shows that total only until every finished book has its own length (`z`), then adds those up.
- `/book/info` is documented with a `wordCount` but does not return one. `/book/chapterinfo` does, per chapter; without imported books the sums come within 0.3% of WeRead's yearly totals. Only the sum is kept (`words`). In English books it counts letters, so they are never mixed with Chinese ones: no place in the total or in the stacks by length and pace, but a list of their own below.

## Design rules

Settled with the maintainer; ask before changing one.

### Settled questions and numbers

- Letting visitors paste their own key into the hosted page is a decision already made.
- A book counts as finished at 90% and as being read from 15%, both adjustable. The map lights up when a book is finished.
- Saved pictures match the page: same sections, same numbers, privately read books included unless switched off.
- Say where the author comes from (“作者来自”), never that the reader visited a country.
- Show, do not judge: numbers and dates, no comments on how much someone read. Short sentences, nothing that fits only one reader.
- Pace: comics are left out (WeRead's category, or under 100 characters a minute, since some are filed elsewhere), and so are books read for less than 30 minutes or at more than 2,000 characters a minute, where WeRead missed most of the time.

### Colour

- White and grey ground, but for the four painted themes. Colour belongs to finished books: covers, stamps, lit-up countries by continent.
- Charts use one muted hue in three steps, chosen from six. The reading calendar uses that hue for time and ink for days a book was finished. No rainbow. Show a new colour as a sample and get a yes first.
- Themes: shapes and colours, never things. One strong colour each, only for the longest month or year, finished days and a seam or two. Muted, nothing symmetrical, a trace in every section, no flashes. Columns fill the chart without gaps, the tallest barely wider than the next.

### Motion

- Every section moves in its own way, once, and slowly enough to follow (calendar cells 3.25 ms apart, columns 49 ms). Nothing loops, and nothing starts before it is about mid-screen. First nothing, then the chart, then its numbers.
- Playing stays on the page, never full screen, at a calm pace. Scrolling, a click or a key pauses it.
- During a replay each book stays for at least 1 second. Its length is not shown.

### Year in review

- New sections are sketched and agreed on first, and do not repeat another. The order: opening, where authors come from (map, stamps, authors), when (totals, calendar, hours), what (finished books, highlights, timelines, in progress), on this day. The poster is in the export window. White and grey grounds alternate.
- Whatever lights up or is listed opens the books behind it, with their dates.
- Finished books: covers all the same size in every view, stacked on a line that stays where it is, the view chosen by the reader. On a change the covers line up above the shelf, then come down stack by stack; nothing drawn on a cover. Empty cells of the opening and the poster are blank covers in the chart hue. An ink outline around every digit makes the year readable; the poster and the pictures draw the same one.
- Authors read more than once: their books side by side on one shelf, those of earlier years faded, all on one screen on a computer.
- “On this day” has the same size for every date: a calendar sheet and one row for every earlier year, empty or not. Nothing may move while turning.
- Books in progress: the cover is in colour up to where the reading got. No bars, no stripes.
- The timeline stands above the maps, so that the covers leaving the year and their landing are in sight together, on a phone too.
- The map stays plain.

### Bookshelf, header and windows

- Four pages at most: review, all years, notes, bookshelf. No goals, streaks or scores on any of them.
- The bookshelf shows only covers, on thin lines with the year or group at the left. Finished books taken off it stand there too. Every state has its own order: in progress by how far, unopened by authors already read. Covers must stay sharp: 250×360 in the sprite sheets.
- Notes: one in a pale box with a button for another, below it the books and the notes of one. A quoted passage is shown once.
- All years: the finished books of every year in a stack, the months, and the countries and provinces by the year they lit up. A click on a year opens it, on a month its books; those of a place stand beside the map (`beside()`).
- Bookshelf controls: search, filter and order as quiet buttons beside the title (icons on a phone, where search takes the title's place while in use), the reading states as underlined tabs below, the country and category picked as chips. Every number is what a click on it would show, with the other choices kept.
- Header: pages on the left, on the review one year in the middle with arrows and a panel of all years, actions on the right as quiet buttons. Below 1200px the actions are icons with names for screen readers; on a phone the update and language buttons are only in Settings, and there is no playing.
- Every window has a close button that stays in sight while scrolling (`dialog .hd`, `.x`), and closes with Esc and a click outside. Except the first visit, with no page behind it, and the text editor, where a stray click would lose edits. Check on a phone, where a window can fill the screen.

## Before pushing

This repository is public and the maintainer's real reading data sits next to the code. `data/`, `demo-data/` and `copy/.editor` are git-ignored. Look through the diff and the screenshots for real titles, ids, thoughts, keys, emails, home paths.
