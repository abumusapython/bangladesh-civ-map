import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Data & sources · Bangladesh hex map" };

export default function About() {
  return (
    <main className="about">
      <p>
        <Link href="/">← Back to the map</Link>
      </p>
      <h1>Data &amp; sources</h1>
      <p>
        This project turns public statistics about Bangladesh into a strategy-game board. Each of the 64 districts is
        one hexagon, coloured by the layer you pick.
      </p>

      <h2>What is real data</h2>
      <ul>
        <li>
          <b>Population</b>: Bangladesh Bureau of Statistics (BBS), Population &amp; Housing Census 2022, enumerated
          district figures.
        </li>
        <li>
          <b>Area</b>: district area in km², BBS.
        </li>
        <li>
          <b>Density</b>: population ÷ area, calculated in the app.
        </li>
        <li>
          <b>City size</b>: √(population ÷ 100,000), rounded. A game number, but it comes straight from population.
        </li>
      </ul>

      <h2>What is curated or game flavour</h2>
      <ul>
        <li>
          <b>Terrain</b>: each district gets one dominant landscape type (delta plains, chars, haor, tea hills, hill
          tracts, coast, mangrove, Barind tract, metropolis). Real districts mix several.
        </li>
        <li>
          <b>Yields</b> (food, production, gold) are set by terrain for the game feel. They are not economic statistics.
        </li>
        <li>
          <b>Known for</b> and <b>Wonders</b> are short hand-written notes on well-known places.
        </li>
        <li>
          <b>Hex positions</b> are a hand-tuned cartogram. Neighbouring tiles are roughly, not exactly, neighbouring
          districts.
        </li>
      </ul>

      <h2>Built with</h2>
      <p>Next.js (App Router), React and TypeScript. The map is plain SVG with no map library.</p>
    </main>
  );
}
