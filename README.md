# A2-Code-Again

The portfolio of jaygerspencer, told as one continuous journey:

1. **Personality map**: "Who of a designer do you think I am?" Guess where I sit on two axes (Đen Vâu ↔ Tyler, The Creator; Kendrick Lamar ↔ Travis Scott).
2. **Kinetic typography**: a rolling reel, part-time designer → full-time risktaker …
3. **Statement and Surf Index**: an oversized statement, then a horizontally scrolling timeline of every project, newest first, grouped by year. Click an entry to open all of its images and its details. A small pile of photos with a video on top stays at the left while the page scrolls (`HELLO` in the script, files in `assets/hello/`): a click deals them out at random; another click, or scrolling, gathers them.
4. **Works**: the project archive, with a fixed index of the 12 projects and a scrolling page for each.
5. **Experience**: experiments, one row each (title, text, the work, information). Palimpsest and Do It live here. A project marked `exp:true` moves from Works to Experience; the Surf Index shows both. A piece with `live:` (a path to its own page) opens full screen when its frame is clicked, so it can be tried: Palimpsest runs from `exp/palimpsest/` (the Generative Forest studio: `js/` holds the generator and studio files, `studio.css` its look in the portfolio's type and colours). Open `exp/palimpsest/index.html` on its own to run it alone. Do It runs from `exp/do-it/`: the original p5.js piece, with `portfolio.css` and `portfolio.js` fitting its menus and closing to the portfolio (p5.js and IBM Plex Mono load from the web). `fresh:true` drops a piece when it closes, so its sound stops and it starts from the beginning next time; `dark:true` gives it a black ground and a white "Close".

On a phone the navigation folds into one "menu" button that opens the three sections.

Everything is in a single `index.html` (vanilla HTML/CSS/JS, no build step). Open it in a browser, or serve the folder with any static host such as GitHub Pages.

## Editing projects

The projects live in one array, `ALL`, near the top of the Surf Index section of the script. Works (or Experience, for `exp:true`) and the Surf Index read it, so a change there shows up in both places. Each project has:

| field | |
|---|---|
| `title`, `type`, `role`, `client` | shown in Works and in the Surf Index viewer |
| `more`, `link` | optional: further paragraphs after `text`, and `{href, label}` for the piece's own site (shown under its information in Experience) |
| `year` | `'2025'`, or a span such as `'2023 - 2026'`. The Surf Index sorts and groups by the last year and shows the span in full |
| `credits` | leave it `''` to hide the Credits line entirely |
| `text` | the description, one paragraph as a string. Leave it `''` to hide the description |
| `media` | the images and videos, in order (see below) |
| `date` | optional, `'YYYY-MM-DD'`. Within a year, dated projects are ordered by it; otherwise the list order is kept |

Works shows all of a project's media. The Surf Index has one entry per project: `media[0]` on the timeline, all of the media in the viewer.

## Adding images and video

Put the files in `assets/works/<project number>/`, numbered in order, for example `assets/works/001/01.jpg`, `02.jpg`, `03.mp4`. A static page cannot list a folder, so each file also needs its entry in the project's `media`:

```js
media:[{src:'assets/works/001/01.jpg', r:'1600/1000'}, {src:'assets/works/001/02.mp4', r:'1920/1080'}]
```

`r` is the file's own width / height. Images are never cropped. A `.mp4` plays as a muted loop. An entry without `src` (made with `box('4/5')`) shows a blue placeholder box of that ratio.

In Works the first item is the largest and leads the layout. If a project has videos, they always come first, before every image; the rest keep their order. Each item is numbered (`01 / 09`) in that order. Add `near:true` to an entry to show it small and close beside the item before it, for example `{src:'assets/works/003/02.webp', r:'1948/1828', near:true}`. `big:true` shows an item alone and larger, and `side:'l'` or `side:'r'` puts it against the left or right edge.

Every project has its files in `assets/works/`. They are web copies: images at most 2400 px on the longest side, videos re-encoded at 1280 px without sound.

## Contact

i love design! please hire me! · [tuonglamng.06@gmail.com](mailto:tuonglamng.06@gmail.com) · [Instagram](https://www.instagram.com/jaygerspencer/) · [Behance](https://www.behance.net/lamnguyentuong) · [Facebook](https://www.facebook.com/jjadeu/)
