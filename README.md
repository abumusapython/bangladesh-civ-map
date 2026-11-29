# Bangladesh, as a strategy game

An interactive, Civilization-style hex map of all 64 districts of Bangladesh, built with **Next.js 15, React 19 and TypeScript**. Inspired by Andrej Karpathy's USA Civ map.

**Live demo:** _add your Vercel URL here_

![Preview](./public/preview.png)

## Features

- 64 districts on a hand-tuned hex cartogram, drawn in plain SVG (no map library)
- Five layers: terrain, population, density, area, division
- A "city screen" for each district: real population, area and density with national rank, terrain, game yields, what it's known for, and Wonders
- English / বাংলা toggle, with Bangla numerals
- District search, keyboard navigation and a responsive layout down to phone width
- An auto-generated Open Graph image for link previews on LinkedIn and X

## Data

| Field | Source |
| --- | --- |
| Population | BBS Population & Housing Census 2022 (enumerated) |
| Area | BBS, km² |
| Density | calculated: population ÷ area |
| Terrain, known-for, wonders | curated |
| Yields (food / production / gold) | game values set by terrain |

All data lives in [`lib/districts.ts`](./lib/districts.ts).

## Run locally

```bash
npm install
npm run dev
# open http://localhost:3000
```

## Project structure

```
app/
  layout.tsx            fonts, metadata, share tags
  page.tsx              home page
  about/page.tsx        data & sources page
  opengraph-image.tsx   generated share image
  globals.css           all styles
components/
  MapApp.tsx            the interactive map (client component)
lib/
  districts.ts          64 districts: data + hex positions
  game.ts               terrains, layers, colour scales, game rules
```

## Roadmap

- Upazila-level drill-down
- More datasets: literacy, rainfall, crop output, garment factories
- Turn-based mini game (grow cities, survive floods)
# bangladesh-civ-map
