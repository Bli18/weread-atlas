<div align="center">

# WeRead Atlas

**Turn your WeChat Reading (微信读书) history into a year in review: a map of authors, entry stamps, a reading calendar, and the lines you marked.**

**English** · [简体中文](README.zh-CN.md)

[![test](https://github.com/Bli18/weread-atlas/actions/workflows/test.yml/badge.svg)](https://github.com/Bli18/weread-atlas/actions/workflows/test.yml)
![Python](https://img.shields.io/badge/python-3.9%2B%20%C2%B7%20standard%20library%20only-5b6e65)
![Languages](https://img.shields.io/badge/languages-English%20%C2%B7%20%E4%B8%AD%E6%96%87-5b6e65)
![Runs](https://img.shields.io/badge/runs-on%20your%20own%20computer-5b6e65)
[![License](https://img.shields.io/badge/license-MIT-5b6e65)](LICENSE)

![Replaying a year: finishing a book lights up its author's country](docs/screenshots/replay.gif)

</div>

> Every screenshot here uses made-up demo data. The recording is sped up.

## Contents

- [Overview](#overview)
- [Quick Start](#quick-start)
- [What Is on the Page](#what-is-on-the-page)
- [Screenshots](#screenshots)
- [Privacy](#privacy)
- [Hosted Version](#hosted-version)
- [WeRead's Terms](#wereads-terms)
- [Settings and Corrections](#settings-and-corrections)
- [How It Works](#how-it-works)
- [Design Approach](#design-approach)
- [Challenges & Solutions](#challenges--solutions)
- [Testing](#testing)
- [AI-Assisted Development](#ai-assisted-development)
- [Status & Roadmap](#status--roadmap)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

WeRead offers a personal API key. WeRead Atlas uses it to fetch your shelf, reading times, highlights and
thoughts, keeps them on your computer, and builds one page for every year you have been reading.

| | |
|---|---|
| **Runs on** | macOS, Windows, Linux · Python 3.9 or later · nothing to install |
| **Code** | One Python file for fetching and serving, plain JavaScript and CSS for the page, no build step |
| **Map** | World map and China's provinces; 794 authors already placed, others looked up on Wikidata, your corrections win |
| **Stamps** | Entry stamps for 140 countries, one shared stamp per continent for the rest |
| **Languages** | English and Chinese, switchable on the page |
| **Export** | Any section, a long image of the whole page, nine matching squares, or a poster |

## Quick Start

**Look around first, no key needed:**

```bash
git clone https://github.com/Bli18/weread-atlas.git
cd weread-atlas
python3 weread.py --demo
```

**Build your own:**

1. Run `python3 weread.py`. On Windows, double-click `start.bat`. A page opens in your browser.
2. Open [WeRead's key page](https://weread.qq.com/r/weread-skills), sign in, and copy your API key.
3. Paste it and press **Start**.

The latest year comes first, so there is something to look at after about 20 seconds; the page fills in as the
rest arrives. One round fetches up to 60 items in about 5 minutes. If you have many books, leave the page open:
it goes on by itself every 2 hours (you can change that) and tells you how much is left. Everything fetched so far
is kept when you close it. The key is not, unless you tick **Remember**.

The **Update** window keeps a log of what each round brought: time read, books opened, new notes, books finished. It is
in `data/log.json`; **Clear log** deletes all but the latest entry.

**Let it update by itself (macOS only):** run `python3 weread.py --background` and leave it open. You paste the key once
and it stays in the Keychain of your Mac. Pick how often in the **Update** window, from every 4 hours to every week, or
only when you press **Update now**. Nothing is fetched while the computer sleeps; it catches up on waking. **Change key**
tries a new key first and keeps the old one if WeRead refuses it.

No git? Use **Code → Download ZIP** on this page.

## What Is on the Page

- **Opening** — the year spelled out in the covers of the books you finished.
- **Map** — finishing a book lights up the author's country, or home province for Chinese authors. Zoom, click
  a country for its books, drag the timeline, or replay the whole year.
- **Stamps** — one entry stamp per country, dated the day you finished your first book from there.
- **Authors** — whom you came back to, across the years.
- **Calendar, hours and characters** — every day of the year; hours and characters read, by month and by year.
- **Finished books** — covers stacked by month, time spent, length, characters a minute, notes, days from opened to
  finished, or category. One click changes the view.
- **Highlights and thoughts** — pick which ones to show.
- **From opened to finished** — a timeline for books that took more than a year, or the whole year day by day.
- **On this day** — what you read and wrote on the same date in earlier years.
- **Also** — books in progress, countries not lit up yet, a poster, and a shelf you can search and filter.
- **English titles** — on the English page, books and authors go by their English names where they are known.

## Screenshots

<table>
<tr>
<td width="50%"><img src="docs/screenshots/opening.webp" alt="The year 2026 spelled out in book covers"><br><sub>Opening: one cover per finished book</sub></td>
<td width="50%"><img src="docs/screenshots/stamps.webp" alt="Entry stamps for 24 countries"><br><sub>Stamps, colored by continent</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/calendar.webp" alt="Reading calendar"><br><sub>Calendar: darker is longer, black marks a day a book was finished</sub></td>
<td><img src="docs/screenshots/opened-to-finished.webp" alt="Timelines from opened to finished"><br><sub>From opened to finished</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/finished.webp" alt="Covers of finished books"><br><sub>Finished books, here by hours spent</sub></td>
<td><img src="docs/screenshots/highlights.webp" alt="Highlights and thoughts"><br><sub>Highlights and thoughts you pick</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/authors.webp" alt="Authors across the years"><br><sub>Authors across the years</sub></td>
<td><img src="docs/screenshots/settings.webp" alt="Settings panel"><br><sub>Settings: language, books, thresholds, six colors</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/map-dark.webp" alt="The map in dark mode"><br><sub>Dark mode</sub></td>
<td><img src="docs/screenshots/phone.webp" alt="Three phone screens"><br><sub>On a phone</sub></td>
</tr>
</table>

## Privacy

- **The key** is held in the open page's memory, so that later rounds can start by themselves, and is gone when
  you close or refresh it. Tick **Remember** and your browser keeps it, readable by anyone who uses that browser, until
  you untick it. With `--background` it is in the macOS Keychain instead; to remove it, delete the entry `weread-atlas`
  in Keychain Access. It is sent only to WeRead's own server, `i.weread.qq.com`, and never becomes part of a saved file.
- **Your data** stays in the `data/` folder, which git ignores.
- **The local page** listens on your computer only and refuses requests from other websites.
- **Outside requests:** covers come from the addresses WeRead gives, fonts from Google Fonts and jsDelivr, and
  the image exporter from jsDelivr. Names of authors without a known country are sent to Wikidata. While the page
  is in English, so are titles and authors without a known English name, except those of privately read books. Nothing
  else is sent, and Settings has a switch for each.
- **Hidden books** are hidden, not removed. To put the page online, run `python3 weread.py --share` first; it
  leaves hidden books out of the files. Highlights are text from the books themselves, so think before
  publishing them.
- **Saved pictures** show the same books as the page, privately read ones included. A switch in the save panel
  leaves those out; highlights are left out unless you switch them on.
- **An exported page** holds everything, hidden books and highlights included. Think before you pass it on.

## Hosted Version

`web/worker.js` turns the same page into a website: visitors paste their own key and need nothing installed.
WeRead does not let other websites call its API from a browser, so the worker passes each request on.

- The key travels with each request and is not stored or logged by the code here.
- Books, thoughts and highlights are fetched, worked out and kept in the visitor's browser. **Clear data** removes them.
- **Export page**, under **Save pictures**, turns what the browser holds into one HTML file that opens without this
  site. `python3 weread.py --import` moves such a file into the local version.
- **Export a page for friends**, in the same place, makes a file to show around. Hidden books stay out. Books you
  uploaded, web novels, private books and audiobooks each have a tab, and go in only if you pick their covers; so do
  highlights and thoughts. What is not picked is not in the file, and there are no Settings. Total hours and days still count all books.
- What the lists do not know about authors and titles is looked up on Wikidata, straight from the visitor's browser.
- The worker only accepts requests from its own page, for the eight read-only calls the page needs.

Try it with `npx wrangler dev`; put it online with your own Cloudflare account and `npx wrangler deploy`.

## WeRead's Terms

Your key falls under WeRead's
[API agreement](https://weread.qq.com/policy?type=api_agreement) (in Chinese). Read it before you start. As of
December 3, 2026, it says among other things:

- The API is for personal, non-commercial use.
- Do not share your key with anyone.
- Do not pass the data on to others or use it commercially, and do not republish book text beyond fair use.
- Do not use the data to train AI models.

The MIT license covers the code here. It gives you no rights to WeRead's API or to the text of the books.

## Settings and Corrections

The **Settings** panel covers language, web novels, audiobooks, privately read books, single books to hide, what
counts as finished (90% by default), where authors come from, chart color, light or dark, and replay speed.

**Where do countries come from?** WeRead does not give them. They come from the list in `site/authors.txt`, from
tags such as `[美]` in front of a name, and from Wikidata for the rest. Tested on the 794 listed authors, Wikidata
placed 611, and 593 of those matched the list. Hometowns are less certain: it goes by place of birth.

**An author in the wrong country, or missing?** Click a book and choose **Edit author's country**, or search for the
author in Settings.

To fill in many at once, open `data/authors.csv` after your first update. Authors without a country in the list or
tags are there. Country and province names work in English or Chinese. Then run:

```bash
python3 weread.py --build
```

| Command | What it does |
|---|---|
| `python3 weread.py` | Open the page and update |
| `python3 weread.py --demo` | Open the page with made-up data |
| `python3 weread.py --build` | Rebuild from data already fetched, offline |
| `python3 weread.py --sheets` | Same, with covers packed for a static site (needs Pillow) |
| `python3 weread.py --share` | Same as `--sheets`, with hidden books left out |
| `python3 weread.py --import FILE` | Add the data in a page exported from the hosted version |

**Where do English titles come from?** WeRead does not give them either. `site/names.txt` lists 799 authors and 275
well-known books; the rest is looked up on Wikidata by title and author. Tested on 84 demo books with the list taken
away, Wikidata knew 47 titles and 68 of 77 authors; a few titles were only pinyin or another translation. What nobody
knows stays in Chinese, and covers do too. To correct one, click the book and choose **Edit English names**, or write
your own `data/names.txt` in the same format.

## How It Works

```mermaid
flowchart LR
  A[WeRead API] -->|60 items a round, 5 s apart| B[weread.py]
  B --> C[(data/<br>raw replies)]
  C --> D[data.js]
  E[authors.txt, authors.csv<br>names.txt] --> D
  F[copy/zh.txt<br>copy/en.txt] --> G[text.js]
  D --> H[Page in your browser]
  G --> H
```

| Path | Contents |
|---|---|
| `weread.py` | Fetching, building the page data, local web server |
| `site/` | The page: `app.js` sections, `map.js` map and timeline, `stamps.js` stamps |
| `copy/` | Every word on the page, one file per language |
| `web/`, `wrangler.toml` | Hosted version: the worker and its checks |
| `site/authors.txt`, `site/names.txt` | Where 794 authors come from; English names of authors and books |
| `site/who.js` | The Wikidata lookup for the rest |
| `demo.py` | Made-up data for the demo, tests and screenshots |
| `test_weread.py` | Offline checks |

Raw replies are saved as they arrive, so the page can be rebuilt or redesigned without asking WeRead again.

## Design Approach

- **Color belongs to finished books.** The page is white and grey. Covers, stamps and lit-up countries carry the
  color.
- **One hue per chart.** Three muted steps from light to dark, in one of six colors. No rainbow.
- **Show, do not judge.** The page gives numbers and dates. It does not tell you that you read less this year.
- **Finished, not visited.** People read several books at once, so the map lights up when a book is finished. It
  says where the author comes from, not where the story takes place.

## Challenges & Solutions

| Problem | What I did |
|---|---|
| WeRead starts refusing after roughly a hundred requests in a row | A queue with finished books first, a cap per run, a pause between requests, and a full stop at the first refusal. The next run fetches only what is missing or has changed |
| Books finished in the same week cover each other on the timeline | Each cover moves to the nearest free cell. The exact date is in the tooltip |
| A long image goes over the browser's canvas limit, and iPhones allow even less | Measure first, shrink a little if that is enough, otherwise split between sections |
| Two languages drift apart | Chinese phrases are the keys, English follows. The tests fail when a line or placeholder is missing on either side |
| A local server that accepts a key could be reached by any website you visit | It binds to 127.0.0.1 and checks the host and origin of every request |

## Testing

```bash
python3 test_weread.py
```

The checks run offline against simulated WeRead replies: fetching, resuming, refusals, settings, the shared
build, the local server's access rules, and both languages. They run on Ubuntu, Windows and macOS for every push.

## AI-Assisted Development

I built this with **Claude Code**. I set the direction, reviewed each round on the real page, and decided what
stayed; the agent wrote the code. Several things on the page exist because an earlier version was rejected: a
rainbow chart became one muted hue, a wall of book spines became plain covers, and comments on how much I read
became plain numbers.

## Status & Roadmap

- ✅ All sections, both languages, light and dark, phone layout, image export.
- 🔧 **Not tried yet:** a full update with a real key on Windows or Linux. If something breaks there, please
  [open an issue](https://github.com/Bli18/weread-atlas/issues).

## Contributing

- **Wording and translations:** edit `copy/en.txt` or `copy/zh.txt`, run `python3 weread.py --demo --build`, and
  send a pull request.
- **Authors:** add names to `site/authors.txt`, one place per line.
- **Bugs:** say which system and browser you use. Never paste your API key.

## License

[MIT](LICENSE). Maps, libraries and fonts keep their own licenses, listed in [THIRD_PARTY.md](THIRD_PARTY.md).

This is an unofficial project, not affiliated with Tencent or WeRead. The stamps are illustrations, not official
marks.
