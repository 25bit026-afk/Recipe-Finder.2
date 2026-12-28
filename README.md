# Flame & Fork — Recipe Finder

A modern, responsive recipe finder built with semantic HTML, modern CSS, and vanilla JavaScript. Features **250 offline-ready recipes across 25 countries and regional cuisines**, live filtering, full-screen recipe reading, serving scaling, step-by-step cooking timers, favorites, and a persistent shopping list.

## Features

- **250 Curated & Global Recipes** — 25 countries and regions with 10 recipes each (`assets/images/` contains all 250 local JPEG photographs).
- **Clean Multi-View Navigation** — Switch effortlessly between **Home**, **Recipes**, **Countries**, and **Favorites**.
- **Search & Multi-Filter Discovery** — Search by dish, ingredient, cuisine, or tag; filter by meal category, cuisine, dietary preference (`Vegetarian`, `Vegan`, `Gluten-Free`, `High-Protein`), max time, difficulty, and sort order.
- **Full-Screen Recipe View** — Opens every dish in a full-viewport native `<dialog>` reader with:
  - Live **serving scaler** with culinary fractions (`¼`, `⅓`, `½`, `⅔`, `¾`)
  - Interactive ingredient prep checkboxes and **Add unchecked to list** / **Copy ingredients**
  - Clickable step completion and inline **cooking timers** with Web Audio chime
  - Estimated nutrition bars, chef's note, related recipes, and print-friendly layout (`@media print`)
- **Shopping List** — Persistent `localStorage` checklist with add, toggle, remove, copy, and clear actions.
- **Optional Live Catalog Search** — Search additional recipes online via the public [TheMealDB](https://www.themealdb.com/) API.
- **Teal & Orange Theme** — Dramatic dark default (`#08121A` background, `#E06D3B` accent, `#2EC4B6` teal) with one-click Light / Dark toggle and System preference option.
- **Accessibility & Offline Ready** — Works via HTTP or directly via `file://`, with keyboard-accessible native dialogs, `aria-live` status updates, zero inline event handlers, and safe DOM rendering.

## Project Structure

```text
recipefinder/
├── index.html              # App shell (kept at root for GitHub Pages)
├── css/
│   └── styles.css          # Theme tokens, layout, full-screen dialog & print styles
├── js/
│   ├── recipes-data.js     # 26 flagship recipes
│   ├── recipes-extra.js    # 224 additional global recipes (10 per collection)
│   └── app.js              # Search, filters, views, modal, timers & shopping list
├── assets/
│   └── images/             # 250 local recipe photographs (.jpg)
├── .gitignore
├── .nojekyll               # Serves static files cleanly on GitHub Pages
├── LICENSE
└── README.md
```

## Run Locally

Open `index.html` directly in your browser, **or** serve it locally with any static server:

```bash
# Node.js
npx serve .

# Python 3
python -m http.server 8765
```

Then visit `http://localhost:8765`.

## Deploy to GitHub Pages

1. Push this repository to GitHub (keep `index.html`, `css/`, `js/`, `assets/`, and `.nojekyll` at the repository root).
2. In your GitHub repo, go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, then click **Save**.
4. Wait ~1 minute and open the published URL shown at the top of the Pages settings screen.

## Notes

- Favorites, theme preference, and shopping list items are stored locally in browser `localStorage`.
- The Weekly Digest form in the footer is a local demo and does not transmit data.
- The 224 imported recipes in `js/recipes-extra.js` use real recipes and photos from TheMealDB; their prep/cook times, nutrition estimates, ratings, and dietary tags are generated programmatically rather than manually kitchen-tested.

## License

Released under the [MIT License](LICENSE).
