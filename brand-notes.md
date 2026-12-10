# The Game Awards 2026 branding (observed on thegameawards.com, 2026-12-10)

Observed in a real browser on the official site's live-event page (the /nominees, /categories and /news routes redirect to the home page on show day). Values below are computed styles and CSS custom properties read from the page, not guesses.

## Colours (CSS custom properties from `:root`)
| Role | Hex |
|---|---|
| Page / body background ("dark-9", deep navy-teal) | `#051922` |
| Button text / secondary dark ("dark-85") | `#072533` |
| Near-black page-bg overlay ("deep") | `#0A1011` (at ~95% alpha, `#0A1011F2`) |
| Surface dark | `#141F21` |
| Primary blue | `#177BA9` |
| Light blue / cyan accent | `#2ACDDB` |
| Light secondary accent (pale blue-grey) | `#9DC3CD` |
| Gold / CTA orange | `#FF9F59` |
| Gold light (gradient top) | `#FFC192` |
| Ticker / winner glow / borders | `#F2A366` |
| Tile border | `#4E7178`; voted/pressed tile `#3B5E64` |
| Text on dark | `#FFFFFF` |

Key gradients: gold CTA `linear-gradient(180deg, #FFC192 -> #FF9F59)` (each at 90% alpha); hero/dark panels `linear-gradient(150deg, deep 60% -> #177BA9 60% -> deep 60%)`; footer `linear-gradient(-7.7deg, #177BA9 37%, deep 83%)`. Card glow: `0 0 50px` of light blue (~70%).

## Typefaces
- Body / UI: **Gellix** (geometric sans; web font "gellix", fallback Arial Narrow). Nav and headings are set in uppercase.
- Display headline: **ABC Arizona Serif** (the site loads the "Unlicensed Trial" cut; fallback Georgia). The H1 on the live page is white serif with one accent word in orange `#FF9F59`.

## Visual motifs
- Dark teal-navy night palette with a single warm orange/gold accent; cyan used for highlights and glows.
- The winged-trophy (Game Awards statue) as hero art: faceted low-poly gold figure with swept-back wings, dark and out-of-focus city skyline behind (og:image).
- The logo mark is a pair of angular, diagonal-striped wings (an abstract "X"/eagle shape built from four parallelogram strips). It is shown white in the header and orange (`#FF9F59`-ish) as the favicon.
- Uppercase labels, thin dividers, gold gradient pill buttons, tiles with teal-grey borders and soft cyan glow, scrims over photography.

## Logo files in `assets/brand/`
- `tga-2026-logo-white.svg` - the header wing mark, white, transparent (source: `https://assets.thegameawards.com/2026/07/2fb40f3a-small_logo.svg`).
- `tga-2026-logo-gold.svg` - same paths recoloured to `#FF9F59` (derived by me).
- `tga-2026-logo-gold.png` - official favicon image, orange wings, transparent, 323x300 (`https://assets.thegameawards.com/2026/08/7aa3d3dd-image-21.png`).
- `tga-2026-hero-trophy.jpg` - the site's dark trophy hero/og image, downscaled to 1920x1080 (`https://assets.thegameawards.com/2026/09/5d8a34f0-image-11.png`).

Note: the site header uses only the wing mark; no full wordmark ("THE GAME AWARDS") logo file was exposed on the pages I could load.

## Source URLs
- https://thegameawards.com/ (live-event page; computed styles, CSS variables, og:image, favicon)
- https://thegameawards.com/watch (header markup and logo SVG; nav: Home, News, Nominees, Categories, Players' Voice, About, Rewind, FAQ, Watch)
- Show time on site: THU. DEC. 10 at 7:30P ET / 4:30P PT / 12:30A GMT
