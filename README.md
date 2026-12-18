# BASIL — Biogeochemical Geoarchaeology Research Group

Website for the BASIL research group, Department of Applied Geology,
IIT (ISM) Dhanbad.

Plain HTML, CSS and JavaScript. **No build step, no npm, no framework.**
Edit a file, save it, refresh the browser — that's the whole workflow.

---

## Contents

- [Running it locally](#running-it-locally)
- [Folder layout](#folder-layout)
- [Common edits](#common-edits) — the bits you'll actually do
  - [Add a publication](#add-a-publication)
  - [Add journal cover images](#add-journal-cover-images)
  - [Add or remove a group member](#add-or-remove-a-group-member)
  - [Add a photo to the gallery](#add-a-photo-to-the-gallery)
  - [Add a project, instrument, or highlight](#add-a-project-instrument-or-highlight)
  - [Change the colours or fonts](#change-the-colours-or-fonts)
  - [Editing the navigation](#editing-the-navigation)
- [Publishing to GitHub Pages](#publishing-to-github-pages)
- [What visitors can do](#what-visitors-can-do)
- [Things to know before you edit](#things-to-know-before-you-edit)

---

## Running it locally

Double-clicking `index.html` mostly works, but a local server behaves
exactly like the real site. From this folder:

```bash
python -m http.server 8777
```

Then open <http://localhost:8777>. Stop it with `Ctrl+C`.

---

## Folder layout

```
.
├── index.html            Home: news ticker, introduction, questions, latest papers
├── research.html         Research highlights, themes and funded projects
├── team.html             Group photo and members
├── publications.html     Publication list (data comes from JS, see below)
├── facilities.html       Major facilities + sortable instrument table
├── achievements.html     News & Achievements: news, course, press coverage
├── gallery.html          Photo gallery with full-size viewer
├── contact.html          Contact details, profiles, searchable questions
├── privacy.html          Privacy policy (what the site records)
├── terms.html            Terms of use
│
├── assets/
│   ├── css/
│   │   └── style.css         All styling. Colours are set at the very top.
│   ├── js/
│   │   ├── publications.js   ← THE PUBLICATION LIST. Edit this to add papers.
│   │   └── app.js            Behaviour: theme, search, ticker, filters, viewer.
│   ├── images/               Photos: people, articles, partner logos, gallery.
│   ├── covers/               Journal cover images (optional — see below).
│   └── logo/                 BASIL logo and the favicons.
│
└── README.md             This file.
```

---

## Common edits

### Add a publication

Open **`assets/js/publications.js`**. Copy any existing block, paste it at the
top of the list, and change the fields:

```js
  {
    id: 36,                                  // any unique number
    type: "journal",                         // "journal" | "conference" | "thesis"
    year: 2026,
    authors: ["Surname, A.B.", "Jha, D.K."],  // one quoted name each
    title: "Title of the paper",
    journal: "Quaternary Science Reviews",
    details: "325, 108480",                  // volume(issue), pages
    doi: "10.1016/j.quascirev.2024.108480",  // becomes the "View Article" button
    cover: "assets/covers/quaternary-science-reviews.jpg"
  },
```

Keep the commas between blocks. Leave a field as `""` if you don't have it
(or `[]` for authors). Names go one per quoted string so the site can tell
them apart — group members are highlighted automatically via `GROUP_AUTHORS`
at the top of `app.js`.

**You never need to update any counts.** The filter buttons, the year
dropdown and the tiles on the home page all count this list themselves.

### Add journal cover images

Each entry can show a cover thumbnail to the right. Until an image exists,
the site draws a neat card with the journal name on it, so the page always
looks finished — adding covers is optional polish.

To add one:

1. Save the image as a `.jpg` in `assets/covers/`.
2. Name it after the journal, lowercase, spaces and punctuation replaced
   with hyphens. `Quaternary Science Reviews` →
   `quaternary-science-reviews.jpg`.
3. Make sure the entry's `cover:` field points at that path.

Because the name is derived from the journal, **one file covers every paper
in that journal**. Roughly 3:4 portrait, around 300px wide, is plenty.

> On sourcing: journal cover art belongs to the publisher, not to the
> authors. Most publishers are relaxed about an author showing the cover of
> the issue their own paper appeared in, but the safest images are ones you
> own — your own graphical abstract, a figure from the paper, or a cover the
> publisher sent you. If in doubt, leave the slot empty; the fallback card
> looks intentional.

### Add or remove a group member

Open **`team.html`**. Everyone, the group leader included, sits in one grid
with the same card. Copy a whole
`<article class="member"> ... </article>` block, paste it where you want the
person to appear, and change the photo, name, role, institution and email.

Put the photo in `assets/images/` first. Square photos look best; the site
crops every photo to a square.

When someone leaves, move their card into the **Alumni** block near the
bottom of the file and delete the `<!--` and `-->` markers around it.

### Add a photo to the gallery

Open **`gallery.html`**, copy one `<button class="gallery-card"> ... </button>`
line, and change **both** file paths (`data-lightbox="..."` and `src="..."`)
to your new file in `assets/images/wix_gallery_exact/`. Describe the photo in
`alt="..."`; that text is what screen readers announce.

Resize big photos first — anything over about 2000px wide is wasted and
slows the page down.

### Add news, a project, an instrument, or press coverage

Same pattern in each case: open the page, copy one block, edit it.

| To add a…           | Open                | Copy the block                       |
| ------------------- | ------------------- | ------------------------------------ |
| News item           | `achievements.html` | `<article class="news-item">`        |
| Line in the ticker  | `index.html`        | one `<li>` inside `ticker-track`     |
| Project             | `research.html`     | `<article class="project">`          |
| Research highlight  | `research.html`     | `<a class="highlight">`              |
| Bench instrument    | `facilities.html`   | one `<tr> ... </tr>` row             |
| Major facility      | `facilities.html`   | `<article class="facility-feature">` |
| Press article       | `achievements.html` | `<article class="media-item">`       |
| Newspaper clipping  | `achievements.html` | `<button class="press-card">`        |
| Question            | `contact.html`      | `<details> ... </details>`           |

**News and the ticker go together.** Add the full story to
`achievements.html` and give it an `id`, for example `id="news-award"`. Then
add one short line to the ticker on the home page that links to it:
`<a href="achievements.html#news-award">`. Keep ticker lines to a bold label
and a few words; it is a single line.

### Change the colours or fonts

Everything lives in section 1 at the top of **`assets/css/style.css`**:

```css
:root {
  --bg:     #FAF7F2;   /* page background */
  --accent: #96341F;   /* brick red: links and accent text */
  --btn:    #96341F;   /* filled button background */
  --ink:    #23180F;   /* headings */
  ...
}
```

Change a value once and it updates everywhere. There are **two sets** of
colours: the light theme in `:root`, and the dark theme just below it (it
appears twice, once for visitors who press the theme button and once for
visitors whose computer is set to dark). Change both when you change one.
Keep text readable: body text needs a contrast ratio of at least 4.5 to 1
against its background.

Fonts are `--font-serif` (headings and reading text, Source Serif 4) and
`--font-sans` (menus, buttons and labels, IBM Plex Sans). If you swap in a
different font, update the Google Fonts `<link>` in the `<head>` of
**every** HTML file too.

### Editing the navigation

The header and footer are copied into every `.html` file. That's deliberate —
it keeps the site dependency-free and lets search engines read each page —
but it means **a nav change has to be made in all ten files**.

Find this block and edit it identically everywhere:

```html
<ul class="nav-links" id="nav-links">
  <li><a href="index.html" class="nav-link" aria-current="page">Home</a></li>
  ...
```

`aria-current="page"` marks the current page; it belongs on a different link
in each file. If you add a page, also add it to `SITE_PAGES` near the top of
`assets/js/app.js` so the search box finds it.

---

## Publishing to GitHub Pages

1. Create a new repository on GitHub (public).
2. From this folder:

```bash
git init
git add .
git commit -m "BASIL group website"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git
git push -u origin main
```

3. On GitHub: **Settings → Pages → Source → Deploy from a branch**, pick
   `main` and `/ (root)`, then Save.
4. After a minute the site is live at
   `https://YOUR-USERNAME.github.io/YOUR-REPO/`.

To update it later: edit, then

```bash
git add .
git commit -m "describe what changed"
git push
```

### Custom domain (optional)

In **Settings → Pages → Custom domain**, enter your domain. Then at your DNS
provider add a `CNAME` record pointing it to `YOUR-USERNAME.github.io`.

---

## What visitors can do

All of this is in `assets/js/app.js` and needs no setup:

- **Search the whole site** with the Search button, `/` or `Ctrl`+`K`. It
  reads every page's headings, team members, instruments and the full
  publication list. Press `?` for the list of keyboard shortcuts.
- **Dark or light theme** (moon/sun button or `T`) and **larger text** (the
  text-size button). Both are remembered.
- **Publications:** search, filter by type and year, sort, copy a citation
  or BibTeX, request a PDF, and **save papers** to a personal list.
- **Facilities:** filter and sort the instrument table; click a photo to
  enlarge it.
- **Contact:** copy an email address with one click; search the questions.
- **Share this page** (footer) opens the phone's share sheet, or copies the
  link on a computer.

---

## Things to know before you edit

- **Publication counts are automatic.** Don't hard-code numbers anywhere;
  they're derived from `publications.js`.
- **No scroll animations, on purpose.** Content is simply there. The only
  moving part is the news ticker, which pauses on hover, has a pause button,
  and stops entirely for visitors who turn on "reduce motion".
- **Visitors' settings stay in their browser.** Theme, text size and saved
  papers are kept in the visitor's own browser storage. Nothing is sent
  anywhere; the privacy policy says so, so keep it that way.
- **Images aren't optimised automatically.** Resize before adding: about
  1800px on the long edge is more than enough for full-width photos.
- **Bump the cache stamp after editing CSS or JS.** Every page links the
  stylesheet as `assets/css/style.css?v=20261219-1`, and the two scripts the
  same way. GitHub Pages tells browsers to keep those files for ten minutes,
  so without a new number a visitor can keep seeing the old design after you
  publish. Change the number in **all ten** `.html` files — today's date in
  `YYYYMMDD` works, with `-2`, `-3` and so on for a second change the same
  day. HTML and images need no stamp.
- **Keep the quote marks and commas** in `publications.js`. A missing comma
  stops the whole list from rendering. If the publication list ever appears
  blank, open the browser console (F12) — a syntax error will be named there.
