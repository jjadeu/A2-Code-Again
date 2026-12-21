# A2-Code-Again

The portfolio of jaygerspencer, told as one continuous journey:

1. **Personality map**: "Who of a designer do you think I am?" Guess where I sit on two axes (Đen Vâu ↔ Tyler, The Creator; Kendrick Lamar ↔ Travis Scott).
2. **Kinetic typography**: a rolling reel, part-time designer → full-time …
3. **Statement and Surf Index**: an oversized statement, then a horizontally scrolling timeline of every project, newest first, grouped by year. Click an entry to open all of its images and its details.
4. **Works**: the project archive, with a fixed index of the 13 projects and a scrolling page for each.

Everything is in a single `index.html` (vanilla HTML/CSS/JS, no build step). Open it in a browser, or serve the folder with any static host such as GitHub Pages.

## Editing projects

The projects live in one array, `P`, near the top of the Surf Index section of the script. Works and the Surf Index both read it, so a change there shows up in both places. Each project has:

| field | |
|---|---|
| `title`, `type`, `role`, `client` | shown in Works and in the Surf Index viewer |
| `year` | `'2025'`, or a span such as `'2023 - 2026'`. The Surf Index sorts and groups by the last year and shows the span in full |
| `credits` | leave it `''` to hide the Credits line entirely |
| `text` | the description, a list of paragraphs. Leave it `[]` to hide the description |
| `media` | the images and videos, in order (see below) |
| `date` | optional, `'YYYY-MM-DD'`. Within a year, dated projects are ordered by it; otherwise the list order is kept |

Works shows all of a project's media. The Surf Index has one entry per project: `media[0]` on the timeline, all of the media in the viewer.

## Adding images and video

Put the files in `assets/works/<project number>/`, numbered in order, for example `assets/works/001/01.jpg`, `02.jpg`, `03.mp4`. A static page cannot list a folder, so each file also needs its entry in the project's `media`:

```js
media:[{src:'assets/works/001/01.jpg', r:'1600/1000'}, {src:'assets/works/001/02.mp4', r:'1920/1080'}]
```

`r` is the file's own width / height. Images are never cropped. A `.mp4` plays as a muted loop. An entry without `src` (made with `box('4/5')`) shows a blue placeholder box of that ratio.

At the moment no project has real files yet: every project shows placeholder boxes.

## Contact

i love design! please hire me! · [tuonglamng.06@gmail.com](mailto:tuonglamng.06@gmail.com) · [Instagram](https://www.instagram.com/jaygerspencer/) · [Behance](https://www.behance.net/lamnguyentuong) · [Facebook](https://www.facebook.com/jjadeu/)
