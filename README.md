# quentinriffard.com

Personal site of Quentin Riffard: one static page, no build step, served by GitHub Pages at https://quentinriffard.com.

## Layout

- `index.html`, `style.css`, `favicon.svg`: the page
- `fonts/`: Space Grotesk and JetBrains Mono, self-hosted (SIL Open Font License, see the `OFL-*.txt` files)
- `img/`: portrait (`quentin.webp`/`.jpg`) and link-preview image (`og.jpg`)
- `CNAME`: custom domain for GitHub Pages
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

Code under the MIT license (see `LICENSE`). Fonts under the SIL Open Font License.
