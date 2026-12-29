<div align="center">

# WeRead Atlas · 微信读书年度总结

**把你的微信读书记录做成一份年度总结：作者地图、入境章、阅读日历，和你划过的线。**

[English](README.md) · **简体中文**

[![test](https://github.com/Bli18/weread-atlas/actions/workflows/test.yml/badge.svg)](https://github.com/Bli18/weread-atlas/actions/workflows/test.yml)
![Python](https://img.shields.io/badge/python-3.9%2B%20%C2%B7%20%E4%B8%8D%E7%94%A8%E8%A3%85%E5%88%AB%E7%9A%84-5b6e65)
![语言](https://img.shields.io/badge/%E8%AF%AD%E8%A8%80-%E4%B8%AD%E6%96%87%20%C2%B7%20English-5b6e65)
[![许可](https://img.shields.io/badge/%E8%AE%B8%E5%8F%AF-MIT-5b6e65)](LICENSE)

![作者地图](docs/screenshots/map-zh.webp)

</div>

> 截图里全是虚构的示例数据。

## 怎么用

**先看看样子，不用 Key：**

```bash
git clone https://github.com/Bli18/weread-atlas.git
cd weread-atlas
python3 weread.py --demo
```

**做你自己的：**

1. 运行 `python3 weread.py`，Windows 双击 `start.bat`，浏览器会打开一个网页。
2. 打开[微信读书的 Key 页面](https://weread.qq.com/r/weread-skills)，登录后复制 API Key。
3. 粘贴到网页里，点“开始”。

最近一年最先取，大约 20 秒就能看到，其余的边取边补上。一轮取 60 项，约 5 分钟。书多的话别关网页，它每 2 小时自动接着取（间隔可以改），也会写明还剩多少。关掉网页后，取到的都还在；没勾“记住 Key”的话，下次要重新填 Key。

不会用 git，可以点本页右上角的 **Code → Download ZIP**。电脑上要有 Python 3.9 或更新的版本。

## 页面里有什么

- **开场**：用今年读完的书的封面拼出年份。
- **地图**：读完一本，点亮作者的国家，中国作者点亮老家省份。可以缩放、点国家看书、拖时间轴、重放一整年。
- **印章**：一个国家一枚入境章，日期是读完第一本的那天。有 140 个国家，其余用所在大洲的通用章。
- **日历和时长**：每一天、每个月、每一年。
- **那年今日**：往年的今天读了什么、写了什么。
- **读完的字数**：每年读完的书一共多少字，哪几本最厚，每分钟读多少字。
- **读完的书**：封面一样大，书签越多，划线和想法越多。
- **划线和想法**：摆哪一条，自己挑。
- **翻开到读完**：读了一年以上的书，各占一条时间线。
- **作者**：这些年反复读的人。
- **还有**：同时在读、还在路上、还没点亮的国家、海报，和可以搜索筛选的书架。每一节都能存成图片，也能存长图或九张一样大的方图。

<table>
<tr>
<td width="50%"><img src="docs/screenshots/opening-zh.webp" alt="封面拼成的 2026"><br><sub>开场</sub></td>
<td width="50%"><img src="docs/screenshots/stamps.webp" alt="入境章"><br><sub>印章（英文界面）</sub></td>
</tr>
</table>

更多截图在[英文说明](README.md#screenshots)里。

## 隐私

- **Key** 只放在打开的这一页的内存里，好自动取下一轮，关掉或刷新就没了。勾了“记住 Key”，它会存在这个浏览器里，用这个浏览器的人都能用它，取消勾选就删掉。它只发给微信读书自己的服务器，也不会写进导出的文件。
- **你的数据**都在 `data/` 文件夹，git 不会提交它。
- **本机网页**只有这台电脑能打开，别的网站调不动它。
- **会连到外面的**：封面来自微信读书给的地址，字体来自 Google Fonts 和 jsDelivr，存图片的工具来自 jsDelivr。没标国家的作者，会把作者名发给 Wikidata 查，别的都不发，可以在设置里关掉。
- **隐藏的书**只是不显示，数据还在文件里。要放到网上，先运行 `python3 weread.py --share`，它会真的去掉这些书。划线是书里的原文，公开前请想一下。
- **存下的图片**和网页上的书一样，包括私密阅读的。存图面板里可以关掉；划线原文默认不放。
- **导出的网页**里什么都有，包括隐藏的书和划线原文，发给别人前请想一下。

## 网页版

`web/worker.js` 能把同一个页面放到网上，打开的人填自己的 Key 就能用，不用装东西。微信读书不让别的网站在浏览器里直接取数据，所以由它转发。

- Key 跟着每次请求走，这里的代码不保存，也不写日志。
- 书、想法和划线都在对方的浏览器里取、算、存，点“清除数据”就删掉。
- “保存图片”里的“导出网页”，把浏览器里的数据存成一个 HTML 文件，不用再打开这个网站也能看。运行 `python3 weread.py --import 文件` 可以把它并进本机版。
- 没标国家的作者，由对方的浏览器直接拿作者名去 Wikidata 查。
- 只接受自己页面发来的请求，只放行页面要用的 8 个只读接口。

本机试用：`npx wrangler dev`。放到网上要有自己的 Cloudflare 账号，运行 `npx wrangler deploy`。

## 微信读书的规定

你的 Key 要遵守[《微信读书API使用许可及服务协议》](https://weread.qq.com/policy?type=api_agreement)，用之前请看一遍。2026 年 12 月 3 日的版本里有这几条：

- 只能个人使用，不能商用。
- 不要把 Key 给别人。
- 不要把取到的数据转给别人或商用，书的原文不能超出合理使用的范围公开。
- 不能拿数据训练 AI 模型。

MIT 许可只管这里的代码，不包括微信读书的接口和书的内容。

## 设置和更正

右上角的“设置”里可以改语言、要不要列网络小说和有声书、隐藏某本书、读到多少算读完、作者来自哪里、图表颜色、深浅色和重放速度。

**作者的国家从哪来？** 微信读书不提供。先看 `site/authors.txt` 里的名单和作者名前的“[美]”这类标记，再去 Wikidata 查。拿名单里的 794 位试过，查到 611 位，其中 593 位和名单一致。省份按出生地算，没有国家那么准。

**国家不对，或者没标出来？** 点开那本书，选“改作者国家”；也可以在设置里搜作者。

一次要改很多，可以在第一次更新之后打开 `data/authors.csv`，名单和标记里没有国家的作者都列在里面。国家和省份写中文或英文都行，填好后运行：

```bash
python3 weread.py --build
```

**书名为什么不翻译？** 微信读书不提供原书名，机器翻译又常常译错，所以书名和作者名都照微信读书的写法。

## 参与

- **改文案和翻译**：改 `copy/zh.txt` 或 `copy/en.txt`，运行 `python3 weread.py --demo --build`，然后提 PR。
- **补作者**：写进 `site/authors.txt`，一行一个地方。
- **报错**：说明用的系统和浏览器，不要贴 API Key。用真实 Key 在 Windows 和 Linux 上完整更新一次，目前还没试过。

设计思路、代码结构和测试写在[英文说明](README.md#how-it-works)里。

## 许可

[MIT](LICENSE)。地图、代码库和字体各有自己的许可，见 [THIRD_PARTY.md](THIRD_PARTY.md)。

这是个人做的非官方项目，和腾讯、微信读书没有关系。印章是画的，不是官方印记。
