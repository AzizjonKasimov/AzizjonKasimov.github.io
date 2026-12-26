# Azizjon Kasimov — Portfolio Website

**Live:** [azizjonkasimov.github.io](https://azizjonkasimov.github.io)

A fast, static portfolio for job applications: a homepage that answers "who, what, proof, and how to
reach me" in a few seconds, plus case-study pages for the main projects. There is no backend and no
client-side framework. The pages are plain HTML and CSS, built with Vite and deployed to GitHub Pages
by GitHub Actions. The site is in English, Korean, German, Russian, Uzbek, and Chinese
(Simplified).

## Structure

| Path | Purpose |
| --- | --- |
| `index.html` | Homepage: photo, headline metrics with small charts, selected work, how I build (with the Sorted app and the boxing AI), experience, skills, credentials, contact |
| `work/<slug>/index.html` | Case-study pages: work projects (`semantic-search`, `aws-data-pipeline`, `solar-mlops`, `catalog-agent`) and personal projects (`expense-tracker`, `body-physics`: the boxing AI and the physics engine under it). `network-app` is kept but not built (below) |
| `ko/`, `de/`, `ru/`, `uz/`, `zh/` | The same pages in Korean, German, Russian, Uzbek, and Chinese; each new language gets its own folder |
| `404.html` | Not-found page (English only); GitHub Pages serves it for unknown URLs |
| `partials/` | Shared `<head>` tags, header (with the language menu), and footer, plus the diagram icons (`icons/`), the work-card drawings (`art/`), the hero stats' drawings (`stats/`), and the case-study figure drawings (`figures/`), inlined into pages at build time |
| `site.mjs` | The page list, the languages, and the translated header and footer text |
| `src/styles.css` | All styles, including the dark theme and print styles |
| `src/phone.css` | How the pages read on phones (600px and narrower), loaded after `styles.css` |
| `src/figures.css` | The case-study figures that show how a system works (imported by `styles.css`) |
| `src/motion.css` | The animations of the photo, charts, drawings, diagrams, and figures (imported by `styles.css`) |
| `public/` | Files copied as-is: favicon, social preview image, touch icon, the homepage photo (`images/`), certificate scans (`certificates/`), case-study screenshots (`screenshots/`), `robots.txt` |
| `tools/` | The translation, language-redirect, and layout checks, the web image script, the script that retakes the Sorted app's screenshots, the sources and render script for the social preview image and touch icon, and the scripts that draw five of the figures and the boxing AI's card (`figures/`) |
| `vite.config.mjs` | The build: one entry per page and language, the partial-include plugin, and the generated `sitemap.xml` |

## Development

Requires Node.js 20.19+ or 22.12+, and Microsoft Edge or Google Chrome for the layout check.

```powershell
npm install
npm run dev       # dev server at http://localhost:5173
npm run check     # compare every translation with its English page
npm run build     # that check, a production build into docs/, then the language redirect and layout checks
npm run preview   # serve docs/ at http://localhost:4173
```

Pages include shared markup with `<!-- include: partials/<file>.html -->`. The partials use
`{{name}}` placeholders, such as `{{ui.work}}` for a menu label or `{{year}}` for the current year,
that the build fills in for each page's language. An unknown placeholder stops the build.

## Pictures, diagrams, and charts

Everything that carries text is HTML and CSS, so it is translated like the rest of the page and
follows the light and dark themes. Pictures without text are shared SVG partials, so every language
shows the same drawing.

- **Photo:** `public/images/azizjon-kasimov.jpg` (600 px) and `-thumb.jpg` (300 px), made from the
  saffron-background headshot with `tools/web-images.ps1 -Kind photo`. It sits beside the intro on
  wide screens and above the name on phones, and is hidden in print.
- **Work-card drawings:** `partials/art/<slug>.svg`, one per case study, included at the top of each
  card with `<!-- include: partials/art/<slug>.svg -->`. They are decorative (`aria-hidden`) and
  colored by the `.art-*` classes in `src/styles.css`.
- **Architecture diagrams:** each case study's `<ol class="steps">` gets an icon per step from
  `partials/icons/<name>.svg`. The steps run down the page below 1080px and across the full width
  from 1080px; a step marked `step-optional` is drawn dashed. On wide screens a step is only about
  135px wide, and a word that does not fit makes the layout check fail: give it a break point with
  `&shy;`. German and Korean pages let the browser break any long word, so the check cannot catch
  theirs; look at new German and Korean steps at 1080px, and put `&#8203;` before a bracket that
  follows Korean text.
- **Charts:** bars are `<span class="bar" style="--v: 70">`, where `--v` is the bar's length as a
  percentage of its track. Use only numbers that the page text already states. The translation check
  compares these `style` values, so a chart cannot show different numbers in another language. A
  threshold across a chart's bars is `<span class="bar-line" style="--v: 80"></span>` after the
  rows, with a legend entry (`key key-line`) that says what it is, like the solar forecast chart's
  KPX 8% incentive line.
- **Hero stats:** each homepage stat ends in a drawing from `partials/stats/`, the same in every
  language. Three are meters of units to count, and a unit means the same in every tile: solid is
  there now, dashed is not claimed, and a faded ghost was taken away by the drop the number reports.
  The mark after a meter, a check or a gear, is the outcome that the stat's sentence states. Keep
  the units to what the text says: 19 of 20 for 95%+, 7 of 9 points for 9% → 7%, 1 of 5 for −80%.
  The forecast meter also has KPX's 8% incentive line in the gap after its eighth unit, which its
  sentence explains in every language.
- **Screenshots:** `public/screenshots/`, shown in a `.shots` gallery of thumbnails that open the
  full image. Each `<img>` lists the thumbnail, medium, and full image in `srcset`, and its `sizes`
  follows the gallery's columns, so phones get the 960 px image instead of a blurry thumbnail. A
  screenshot alone in its gallery takes the full width and is shown whole. On phones, a gallery of
  two to four is a strip to swipe: each picture is numbered ("1 / 3", from `src/phone.css`), and the
  next one shows at the edge. The solar case study
  shows seven screenshots of the Recs Innovation systems, with the plant's name, its location, and
  its sales figures covered. Phone screenshots go in a `.shots shots-phone` gallery, three to a row
  (a strip on phones), each shown whole. They show made-up data only, never real data, and are
  1080×2290, the shape the gallery expects: `node tools/demo-screenshots.mjs <folder>` takes the
  Sorted app's three from its public web demo in about 20 seconds, and a picture of a real phone or
  an emulator needs its status bar cropped off first (the top 110 px of a 1080×2400 screen). The
  boxing AI's pictures come from the capture modes of the game and of the physics engine under it
  (`--capture`, described in both repos): a punch landing, the body beside its see-through view, and
  one bruise from a moderate sledgehammer swing, right after the blow and once it has developed (17
  simulated minutes later). Captures keep the window's alpha channel, so make every pixel opaque
  before running `web-images.ps1`, which would otherwise darken the see-through parts.
- **Videos:** a `.video-card` links to the video on YouTube instead of embedding it, so the page
  loads nothing from YouTube.
- **Figures:** a `<figure class="viz ...">` shows how part of a system works, as a short story that
  plays once (styles in `src/figures.css`). Its drawing is an SVG partial in `partials/figures/`
  inside a `.viz-canvas`, with no words except technology names that every language writes the same
  way; the title, the numbered steps, the legend, and the note are HTML, so they are translated.
  From 1080px a `viz-wide` figure puts its drawing on the left and its story (`.viz-side`) on the
  right, and a `viz-full` figure simply takes the full width. Labels laid over a drawing are
  `<code class="viz-pin">` inside a `.viz-map`, placed at `--x`/`--y` percent of it; when the
  drawing is narrower than 460px they flow as chips under it, in story order. A drawing that gets
  too small on phones has a `-narrow.svg` version for screens below 480px (the root `<svg>` carries
  `class="wide"` or `class="narrow"`, and each version needs its own ids). Headings over a drawing's
  three columns are HTML in a `.viz-heads` row, so they are translated; the drawing puts each
  column's centre at 1/6, 3/6, and 5/6 of its width. A short drawing keeps its legend under it in a
  `.viz-main` wrapper, so the two columns stay even, and a step's number on a drawing is a
  `.fig-badge`. Every figure says when it is an illustration with made-up data. The semantic search
  page has four (how a part becomes searchable, as four cards in a `.pipe`; the query among the
  catalog's parts; how the test suite scores three queries; the 3,000-part test run) and the AWS
  pipeline page three (many workers and one database, backing off with one lane per worker, the
  CloudWatch alarm board with a line per signal). The catalog agent page shows a big job that fails
  partway and resumes from its last checkpoint, Network App one agent turn as a sequence diagram
  (the phone, the gateway, and Claude, with each tool call checked twice), the solar page one
  threshold for the whole day against one for each hour, Sorted how an order email is matched to its
  charge, and the boxing AI's page one test swing run 45 times, with the test's real results. These
  five drawings are written by Python scripts in `tools/figures/` (standard library only), which draw
  the desktop and phone versions with the same timing: change a script and run it
  (`python tools/figures/swing-sweep.py`) rather than editing its SVGs by hand. The drawing on the
  boxing AI's card is written the same way, by `node tools/figures/boxing-card.mjs`.

### Phones

Up to 600px wide, the pages are laid out to be skimmed on a phone (`src/phone.css`), not as the desktop
page in one column, which made the homepage 18 to 23 phone screens long. Nothing in that file
applies to wider screens or to print.

- **The homepage is short, and says everything once.** A visitor who never taps anything still gets the
  whole story: each project's card shows its title, a sentence or two, and its tools, and each job what the
  work was. The rest of a card's text is in `class="wide-only"`, which phones leave out. What is left must
  make sense on its own, and the case study, or another part of the page, must say what is left out.
- **It is clear where things end.** A section is a band of its own color across the screen; a project,
  a job, or a list is a card with an edge; and rows in a card have a line between them. In a case
  study, each part starts under a band across the screen.
- **Folds.** Detail that is not needed to skim the page is in a `<details class="fold">` with its
  heading in the `<summary>`: a tap on a phone opens it, and wider screens and print always show it,
  as if the fold were not there (a small script in `partials/head.html` marks it open for screen
  readers). When the summary is only a label ("More skills"), it is a `fold fold-more`, and only phones
  show the label. A closed row shows how many things it holds, which the browser counts.
  - A group of smaller things is a card of its own (`fold-box`): the smaller projects, the cards under
    "Behind the apps", and the last four groups of skills. Closed, it names what it holds.
  - A job is a fold too. Closed, it shows the start of its first point, and `class="more"` marks the rest
    of that point.
  - The community, the awards, and the certificates are rows under the degree.
- **Text sizes.** Text to read is 16px or more, labels and notes are 13px or more, and labels in a
  figure 12px or more.

The layout check below fails when the homepage or a card gets long again, two neighbouring sections
look the same, a card has no edge or no space around it, text gets smaller than that, or a paragraph
is squeezed into a narrow column.

### Motion

The photo, the hero charts, the work-card drawings, the diagrams, the worked example, the
case-study charts, and the screenshots animate once, when they first scroll into view. The
animations are in `src/motion.css`, and a small script at the end of `partials/head.html` marks each
item as it comes into view.

- An animation only brings a thing into the place it has without motion, so the page looks the same
  once it has played. Nothing moves without JavaScript, for visitors who ask for reduced motion in
  their system settings, or in print.
- Items that come into view together play in turn. A work-card drawing builds up in the order its
  data flows: each shape has a class that says what it does (`draw`, `pop`, `rise`, `grow`, `fade`,
  `wipe`, `turn`, `ring`) and `style="--at: 300ms"` for when. A line that draws itself needs
  `pathLength="1"`.
- While a work card is hovered or focused, its drawing plays a loop: a dash travels along its lines
  (`art-pulse` paths with `pathLength="100"`, started in turn by `--pulse-at`), and parts marked
  `hover-*` move. The loop stops when the pointer leaves.
- A figure (`.viz`) plays its whole story, under five seconds, once it is well on screen (its top
  above 70% of the screen height), and its Replay button plays it again; the button stays hidden
  without motion. Its drawing uses the same shape classes, plus `spread`, `dim` (fades to the
  shape's dimmed still opacity), `blip` (shows only while the story plays), `grow-up`, `ping-once`,
  and `fx-dot` (a round dash that travels along a `pathLength="100"` line, like a unit of work).
  Each step appears as its part of the story begins and stays lit until the next begins (`--at` and
  `--until` per step in `src/motion.css`). The four cards of a `.pipe` are watched one by one, like
  diagram steps, so on phones each plays as it scrolls in. A custom property such as `--dur` passes
  down to the shapes inside a group, so give a nested animated shape its own `--dur`.
- Anything new that animates must sit inside one of the items the script watches (listed at the top
  of `src/motion.css`). Otherwise its animation waits forever, what it shows stays hidden, and the
  layout check fails.

### Layout check

`tools/check-layout.mjs` (read-only, run by `npm run build`) opens every built page in every language
in headless Edge or Chrome, with the language menu and every fold open, at about 40 screen widths from 320px (the
narrowest phone screen that web accessibility rules require) to 1440px, including both sides of
every width breakpoint in `src/styles.css`. It fails when:

- the page scrolls sideways, or anything reaches past the left or right edge of the screen;
- text sticks out of its box, such as a long word poking out of a card or a button, touches the edge
  of a box with a border or a tint, or runs under a dot or line drawn beside it;
- the header does not fit on one row.

On one phone screen (384×740, with the folds closed), it also fails when the page is too long, its parts
are hard to tell apart, or it is tiring to read there (Phones, above).

It measures these with reduced motion, so every chart and drawing is in its final place. Then it
scrolls through every page with motion on, at 375px and 1280px, and fails when the page scrolls
sideways while things move in, or when an animation still waits at the end, because its item never
counted as scrolled into view.

It measures text in Arial and Courier New, or on Linux their twins Liberation Sans and Liberation
Mono. The twins have identical letter widths, so a PC and GitHub's build server get the same result.
To run it again without rebuilding: `node tools/check-layout.mjs`, or, for only the pages with one of
these in their path, `node tools/check-layout.mjs ru/ solar-mlops`.

When it fails, fix the CSS or the text; do not weaken the check. If a layout bug ever gets past it,
extend the check so it catches that bug too. The header menu drops links as the screen narrows (five
links on wide screens, three at 860px and narrower, two below 360px), and if the menu still does not
fit, it wraps instead of pushing the page sideways.

## Languages

English pages live at the site root, and each translation has the same paths under its language
folder: `/work/solar-mlops/` in Korean is `/ko/work/solar-mlops/`.

- **Language menu:** a globe button with the current language code (EN, KO, DE, RU, UZ, ZH) sits at the right of the
  header on every page. It opens a list of the site's languages, each linking to the same page in that
  language. It works without JavaScript.
- **Automatic choice:** when a visitor opens an English page from outside the site (a search result,
  LinkedIn, a bookmark), a small script in `partials/head.html` sends them to the same page in their
  language. It uses the language they last picked in the menu, or else the first language in their
  browser settings that the site has. Translated URLs never redirect, so a shared `/ko/` link opens
  in Korean for everyone. Picking a language in the menu is remembered in the browser.
  `tools/check-language-redirect.mjs` (read-only, run by `npm run build`) loads the built pages in
  simulated browsers and checks these rules for every language.
- **Search engines:** every page lists all its language versions with `hreflang` links, with English as
  the default. `sitemap.xml` is generated at build time from the page and language lists.
- **Translation note:** translated pages say in the footer that they are translated from English and
  link to the English page.

### Editing content

Change the English page first, then make the same change in every translation, and run
`npm run check`. The check (`tools/check-translations.mjs`, read-only) fails if a translation's markup,
links, image files, technology tags, code, icons, or numbers differ from English, or if its head tags
are wrong. Links to pages go to the translation's own folder (`/ko/work/...`); links to files, such as
the certificate images, stay exactly as in English.
Numbers are compared by value, so each language can use its own format (`2M+` is `200만+` in Korean,
`2 Mio.+` in German, `2 млн+` in Russian, `2 mln+` in Uzbek, and `200 万+` in Chinese; `4.39` is
`4,39` in German, Russian, and Uzbek). Code (`<code>`) must match English exactly, numbers
included, so its numbers are left out of that comparison. Uzbek text writes oʻ and gʻ with ʻ (U+02BB) and the tutuq
belgisi with ʼ (U+02BC), as in maʼlumot; the check rejects typed apostrophes, which look the same.
Chinese text uses full-width punctuation (，。：（）) next to Chinese characters, and the check rejects
ASCII punctuation there.
`npm run build` runs the check first, so a failing check also stops the deploy.

The check cannot tell whether a sentence still says the same thing, so reread each translated
sentence you change.

### Adding a language

1. Add an entry to `locales` in `site.mjs` (code, HTML lang, Open Graph locale, menu name, short code,
   and the header and footer text).
2. Add its number format, and any words it must never use, to `tools/check-translations.mjs`.
3. Translate every page into `<code>/` and run `npm run check`.
4. If the language needs its own fonts, line breaking, or hyphenation, add `:lang(<code>)` rules to
   `src/styles.css`, as Korean, German, and Chinese have. Run `npm run build`: the layout check tests the new
   pages at every screen width. Also look at the pages on a phone and on desktop, in light and dark
   themes.

## Content rules

- Keep every claim factual and consistent with the resume and LinkedIn profile. Do not invent
  employers, dates, titles, metrics, or outcomes.
- Case studies are simplified and sanitized: no employer code, private data, internal URLs, or
  proprietary implementation details, and third-party data sources are not named.
- No phone number, visa details, or date of birth on public pages, including in certificate scans.
- Translations say the same thing as English: nothing added, dropped, or made stronger. Names,
  company names, and technology names stay as written in English.

## Adding a case study

1. Copy an existing `work/<slug>/index.html` into a new folder and replace the content.
2. Add the page to `pages` in `site.mjs`.
3. Add a card to the Selected work section in `index.html` (or, for a personal project, to the How
   I build section). Leave a sentence or two for phones and put the rest in `class="wide-only"`
   (Phones, above). Update the previous/next links at the bottom of the neighboring case studies.
   The links run in one loop: the four work case studies, then Sorted (the expense tracker) and the
   boxing AI.
4. Make the same changes in every language folder, then run `npm run check`.

### Hidden case study

The Network App case study (`work/network-app/` in every language) has been hidden since
2026-11-29: its app moved into Butler (then called Notes) and its repository was deleted. Its pages
stay in the repo but are not in `pages` in `site.mjs`, so they are not built, published, or in the
sitemap, and nothing links to them. To bring it back, add it to `pages` again, restore its How I build card and the
previous/next links from the commit that hid it, and update its links to the deleted repository.

## Social preview image and touch icon

`public/og-image.png` (1200×630, used by LinkedIn and other link previews) and
`public/apple-touch-icon.png` are rendered from `tools/social-card.html` and `tools/touch-icon.html`
with headless Edge or Chrome:

```powershell
.\tools\render-images.ps1
```

Re-run it after changing the headline or the metrics on the card. All languages share this English
image.

## Certificate scans, screenshots, and the photo

The homepage shows each certificate scan as a small thumbnail next to the entry it proves: the two
diplomas next to the degree, and each award certificate next to its award. Each thumbnail links to
the full scan. The images are in `public/certificates/`, and every language uses the same files.
The original PDFs are kept in the private portfolio repo, and so are the original screenshots and
their covered copies. To add a certificate:

1. Check the scan for private details first, because the site is public, and cover them before
   making the images. The Korean diploma, for example, is shown from a copy with the date of birth
   covered (`education/certificates/woosong-diploma-ko-birthdate-covered.jpg` in the portfolio
   repo).
2. If you only have a phone photo of the certificate, first make it look like a scan: cut it to the
   sheet, straighten it, and even out the light, so the paper is white. The Business Plan
   Competition certificate was made this way, and the portfolio repo keeps the cleaned copy
   (`awards/certificates/silicon-valley-business-plan-finalist.jpg`), not the photo, because a
   phone photo's metadata holds the place where it was taken.
3. Make the images. The script writes `<name>.jpg` (1240 px wide, to read) and `<name>-thumb.jpg`
   (400 px wide) and drops the scan's metadata:

   ```powershell
   .\tools\web-images.ps1 -Kind certificate -Source <scan.pdf|.jpg|.png> -Name <file-name>
   ```

4. Add the thumbnail to its entry in `index.html` and in every translation, then run
   `npm run check`. An entry with scans is an `<li class="has-scans">`: its text goes in the first
   `<div>`, and the thumbnail links go in `<div class="scans">` (see `.has-scans` in
   `src/styles.css`). Two scans sit side by side and stack on phones. A landscape certificate's link
   gets `class="landscape"`, which makes it wider, so it is as tall as the portrait thumbnails are
   wide. Give each image an `alt` that names the document, in the page's language.

The same script makes screenshots (`-Kind screenshot`: `public/screenshots/`, the full image up to
1600 px wide so small text stays readable, a 960 px `-medium` image for phones, and a 480 px
thumbnail) and the photo (`-Kind photo`: `public/images/`, a centered square at 600 and 300 px).
Cover private details in a screenshot, such as a customer's name, before you run it.

## Deployment

Every push to `main` runs `.github/workflows/deploy.yml`: it builds with Node 22 (the build runs the
translation, language-redirect, and layout checks, with the Chrome that GitHub's build server has
installed) and deploys `docs/` to GitHub Pages. A failing check stops the deploy, and the live site
keeps the last good version. The repository's Pages source must be set to **GitHub Actions**. No
secrets or environment variables are needed.

To check a deploy, open the **Actions** tab for the latest "Build & Deploy to GitHub Pages" run, then
load the live site, one case-study page, and one translated page such as `/ko/`.

## Analytics

Google Analytics 4 is loaded from `partials/head.html` (visits, referrers, outbound clicks). Page views
include the language folder in the URL, so visits per language show up in the reports. An English
page that redirects a visitor to a translation does not count a page view, and the translated page
reports the referrer the visitor came from (for example LinkedIn) instead of the English page. The
Google Search Console verification tag is in the English homepage `<head>`.

To leave your own visits out, open the body physics game once in each browser you use with
`#toggle-goatcounter` at the end of its address
(<https://azizjonkasimov.github.io/realistic-human-body-deformation-physics/#toggle-goatcounter>).
The game's visit counter, GoatCounter, then keeps `skipgc=t` in that browser for this address, which
both sites share, and the analytics script here turns Google Analytics off wherever it finds that
mark (`window['ga-disable-G-1FK1J6QDJP']`). Opening the link again counts the browser again.
`tools/check-language-redirect.mjs` checks that the mark turns analytics off and that no other
visitor's browser does.

## License

[MIT](LICENSE)
