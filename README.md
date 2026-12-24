# quentinriffard.com

Personal site of Quentin Riffard: static pages, no build step, served by GitHub Pages at https://quentinriffard.com.

## Layout

- `index.html`, `style.css`, `favicon.svg`: the page
- `fonts/`: Space Grotesk and JetBrains Mono, self-hosted (SIL Open Font License, see the `OFL-*.txt` files)
- `img/`: portrait (`quentin.webp`/`.jpg`), link-preview image (`og.jpg`), and portfolio pictures (`watch-*.webp`, `alda-*.webp`)
- `garmin-face-watch/`: the live watch faces. `faces.js` is generated from the watch code by `tools/web.py` in the private `garmin` repository; do not edit it
- `CNAME`: custom domain for GitHub Pages
- `robots.txt`, `sitemap.xml`: for search engines; add new pages to the sitemap by hand
- `.nojekyll`: serve files as is, without Jekyll
- `.github/workflows/check.yml`: fails if the page references a missing local file

## Preview locally

```sh
python3 -m http.server
```

then open http://localhost:8000.

## Deploy

Push to `main`. GitHub Pages deploys the branch root directly; there is no build step.

The custom domain comes from `CNAME`. The absolute URLs in the `<head>` of `index.html` (`canonical`, `og:url`, `og:image`) point at https://quentinriffard.com/ and must change with it.

## License

Code under the MIT license (see `LICENSE`), except `garmin-face-watch/` and `img/watch-*.webp`: the watch faces are © 2026 Quentin Riffard, all rights reserved. Fonts under the SIL Open Font License.
