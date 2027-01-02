# Changelog

What changed in Planshelf, written for the people who use it. The app shows this file on its Changelog page, and
[the GitHub releases](https://github.com/sleepinzombie/planshelf/releases) list every pull request.

A pull request that changes something a person can notice adds a line under "Unreleased", in the group "Added",
"Improved" or "Fixed". `bun run bump` gives those lines their version and date.

## Unreleased

### Improved

- The editor opens with the document's status and title, its fields and the new entry form sit in rounded cards, and the buttons float in a bar at the bottom. [#286](https://github.com/sleepinzombie/planshelf/issues/286)
- The list shows each project's entries in a rounded card with its preview beside it, filters are pills, and the search page and command palette are rounder, with matched words marked in the palette. Search results name their project, and page titles are larger. [#285](https://github.com/sleepinzombie/planshelf/issues/285)
- A document opens with its status above a larger title, and its text sits on a rounded sheet beside a details card. Its log, changes, history and comparisons have the same heading and rounded cards. [#284](https://github.com/sleepinzombie/planshelf/issues/284)
- The dashboard opens with how many plans are in flight and how many things need you, with a pill for each status, and shows each project as a card. [#283](https://github.com/sleepinzombie/planshelf/issues/283)
- The app has a new frame: a soft glow of colour behind each page, a sidebar and header that float as rounded cards, and rounder buttons and fields. [#282](https://github.com/sleepinzombie/planshelf/issues/282)

## 1.10.0 - 2026-12-30

### Added

- A deployment can show a public home page to people who are not signed in, which search engines may list and whose shared links have a picture. It is off unless `PUBLIC_SITE` is `on`. [#266](https://github.com/sleepinzombie/planshelf/issues/266)

### Fixed

- The page for an address that does not exist is laid out properly and has a way back. [#262](https://github.com/sleepinzombie/planshelf/issues/262)

## 1.9.0 - 2026-12-29

### Added

- A button in the header that refreshes the content, so a change made elsewhere shows without reloading the page. [#240](https://github.com/sleepinzombie/planshelf/pull/240)
- A setting that watches for new commits, and either marks the refresh button or updates the page by itself. [#242](https://github.com/sleepinzombie/planshelf/pull/242)
- A Changelog page, and the app's version in the account menu and in Settings. [#243](https://github.com/sleepinzombie/planshelf/issues/243)
- The dashboard counts the entries in each status across every project, and the sidebar shows how many things need attention. [#245](https://github.com/sleepinzombie/planshelf/issues/245)
- Drag the line beside a document to make its details and contents wider or narrower, or move it with the arrow keys. A double click goes back to the usual width, and the choice is remembered. [#252](https://github.com/sleepinzombie/planshelf/issues/252)
- On a wide screen, choosing a row of the list shows its summary, details and latest log entries beside it. A second click or Enter opens the document, the arrow keys move from row to row, and a button turns the preview off. [#248](https://github.com/sleepinzombie/planshelf/issues/248)

### Improved

- A quieter look for the whole app: the page is a panel beside the sidebar, thin lines replace most cards, each project has its own colour, and "current" no longer shares a green with "active". [#245](https://github.com/sleepinzombie/planshelf/issues/245)
- A document starts with its text. Its details, digest, contents, mentioned pull requests and latest log entry are in a panel beside it, and the links to its log, changes, history and editor are in the header of each of those pages. [#246](https://github.com/sleepinzombie/planshelf/issues/246)
- Notes, tables, quotes and code blocks in a document are quieter. [#246](https://github.com/sleepinzombie/planshelf/issues/246)
- The list has a tab with a count for each status, filters that apply as soon as they are chosen, and details that line up. It is grouped by project, or shows the newest first. [#247](https://github.com/sleepinzombie/planshelf/issues/247)

### Fixed

- A tooltip near the edge of the window, such as the refresh button's, is no longer cut off. [#249](https://github.com/sleepinzombie/planshelf/issues/249)
- A code block no longer loses some of its colours the first time its language is shown on a busy server. [#258](https://github.com/sleepinzombie/planshelf/issues/258)

## 1.8.0 - 2026-12-26

### Improved

- Diagrams are drawn with Mermaid 13, which gives them a new look. [#229](https://github.com/sleepinzombie/planshelf/pull/229)

## 1.7.0 - 2026-12-23

### Added

- Edit a plan or doc in the app, with a live preview and a review of the changes before they are saved. [#203](https://github.com/sleepinzombie/planshelf/pull/203)
- Create a new plan or doc in the app. [#204](https://github.com/sleepinzombie/planshelf/pull/204)
- A Settings page. [#172](https://github.com/sleepinzombie/planshelf/pull/172)
- A switch, off by default, that shows the title and state of the pull requests and issues a document mentions. [#180](https://github.com/sleepinzombie/planshelf/pull/180)

### Improved

- The editor's preview scrolls with the text being written. [#211](https://github.com/sleepinzombie/planshelf/pull/211)

## 1.6.0 - 2026-12-19

### Added

- A document's log as a timeline on its own tab, with the latest entries on the Read page. [#156](https://github.com/sleepinzombie/planshelf/pull/156) [#157](https://github.com/sleepinzombie/planshelf/pull/157)
- Recent activity on the dashboard. [#158](https://github.com/sleepinzombie/planshelf/pull/158)
- Pull request and issue numbers in documents are links, and each document lists the ones it mentions. [#163](https://github.com/sleepinzombie/planshelf/pull/163) [#164](https://github.com/sleepinzombie/planshelf/pull/164)
- Your GitHub profile picture in the sidebar. [#138](https://github.com/sleepinzombie/planshelf/pull/138)

## 1.5.0 - 2026-12-16

### Added

- A digest at the top of each document that shows where it stands. [#130](https://github.com/sleepinzombie/planshelf/pull/130)
- A document's summary in lists and search results. [#132](https://github.com/sleepinzombie/planshelf/pull/132)
- A Changes tab that lists what changed in a document since an earlier version. [#133](https://github.com/sleepinzombie/planshelf/pull/133)
- A short summary written on your own device, in browsers that have a built-in AI model. [#134](https://github.com/sleepinzombie/planshelf/pull/134)

## 1.4.0 - 2026-12-12

### Added

- A sidebar that can be collapsed to a rail of icons. [#97](https://github.com/sleepinzombie/planshelf/pull/97)
- Back and forward buttons in the header. [#99](https://github.com/sleepinzombie/planshelf/pull/99)
- A back to top button on documents. [#94](https://github.com/sleepinzombie/planshelf/pull/94)

### Improved

- One account menu holds the colour scheme and Sign out. [#98](https://github.com/sleepinzombie/planshelf/pull/98)
- The colour scheme changes without reloading the page. [#100](https://github.com/sleepinzombie/planshelf/pull/100)
- Dates are written out in full, such as 10 December 2026. [#93](https://github.com/sleepinzombie/planshelf/pull/93)

## 1.3.0 - 2026-12-10

### Added

- A command palette, opened with Cmd+K or Ctrl+K, to jump to any page, plan or doc. [#81](https://github.com/sleepinzombie/planshelf/pull/81)
- A dark colour scheme. [#77](https://github.com/sleepinzombie/planshelf/pull/77)

### Improved

- A new design, with a sidebar, a redesigned dashboard and a more comfortable reader. [#78](https://github.com/sleepinzombie/planshelf/pull/78) [#79](https://github.com/sleepinzombie/planshelf/pull/79) [#80](https://github.com/sleepinzombie/planshelf/pull/80)

## 1.2.0 - 2026-12-07

### Added

- Mermaid diagrams are drawn in documents. [#68](https://github.com/sleepinzombie/planshelf/pull/68)

## 1.1.0 - 2026-12-07

### Added

- Read plans and docs from your repository, with a dashboard, a list and the Conventions page. [#56](https://github.com/sleepinzombie/planshelf/pull/56) [#57](https://github.com/sleepinzombie/planshelf/pull/57)
- Search titles and text. [#60](https://github.com/sleepinzombie/planshelf/pull/60)
- A Drift page that lists where the files and the index disagree. [#61](https://github.com/sleepinzombie/planshelf/pull/61)
- File history, earlier versions and comparisons. [#64](https://github.com/sleepinzombie/planshelf/pull/64)
- A layout that works on a phone. [#65](https://github.com/sleepinzombie/planshelf/pull/65)

## 1.0.0 - 2026-12-04

### Added

- Sign in with GitHub. Only accounts that are allowed can get in. [#34](https://github.com/sleepinzombie/planshelf/pull/34)
