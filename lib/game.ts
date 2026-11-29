import { District, Division, Terrain, density } from "./districts";

export type Lang = "en" | "bn";

export interface TerrainInfo {
  label: string;
  labelBn: string;
  color: string;
  // Game-style yields. These are flavour values per terrain, not statistics.
  food: number;
  production: number;
  gold: number;
}

export const terrains: Record<Terrain, TerrainInfo> = {
  urban: { label: "Metropolis", labelBn: "মহানগর", color: "#9aa3ad", food: 1, production: 4, gold: 5 },
  plains: { label: "Delta Plains", labelBn: "বদ্বীপ সমভূমি", color: "#7fae4a", food: 4, production: 2, gold: 1 },
  barind: { label: "Barind Tract", labelBn: "বরেন্দ্র ভূমি", color: "#c2703f", food: 3, production: 2, gold: 2 },
  char: { label: "River Chars", labelBn: "নদীর চর", color: "#d6c48d", food: 3, production: 1, gold: 1 },
  haor: { label: "Haor Wetland", labelBn: "হাওর", color: "#4aa3c4", food: 3, production: 1, gold: 2 },
  tea: { label: "Tea Hills", labelBn: "চা-পাহাড়", color: "#2f8a55", food: 2, production: 2, gold: 4 },
  hills: { label: "Hill Tracts", labelBn: "পার্বত্য অঞ্চল", color: "#8c6a42", food: 1, production: 3, gold: 2 },
  coastal: { label: "Coast", labelBn: "উপকূল", color: "#e3cf8e", food: 3, production: 2, gold: 3 },
  mangrove: { label: "Mangrove", labelBn: "ম্যানগ্রোভ", color: "#1f6b45", food: 2, production: 3, gold: 2 },
};

export const divisionColors: Record<Division, string> = {
  Dhaka: "#e0a63b",
  Chattogram: "#d9604c",
  Rajshahi: "#b07cc6",
  Khulna: "#3fa37a",
  Barishal: "#4b8fd6",
  Sylhet: "#2fb3a6",
  Rangpur: "#c9c24a",
  Mymensingh: "#e07fa4",
};

/** Civ-style city size from real population: roughly √(population / 100k). */
export const citySize = (d: District) => Math.max(1, Math.round(Math.sqrt(d.population / 100_000)));

export type LayerId = "terrain" | "population" | "density" | "division" | "area";

export interface Layer {
  id: LayerId;
  label: string;
  labelBn: string;
  value?: (d: District) => number;
  format?: (v: number, lang: Lang) => string;
  log?: boolean;
}

const nf = (lang: Lang) => new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-US");

export const formatNumber = (v: number, lang: Lang) => nf(lang).format(Math.round(v));

export const formatCompact = (v: number, lang: Lang) =>
  new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-US", { notation: "compact", maximumFractionDigits: 1 }).format(v);

export const layers: Layer[] = [
  { id: "terrain", label: "Terrain", labelBn: "ভূপ্রকৃতি" },
  {
    id: "population",
    label: "Population",
    labelBn: "জনসংখ্যা",
    value: (d) => d.population,
    format: formatCompact,
    log: true,
  },
  {
    id: "density",
    label: "Density",
    labelBn: "ঘনত্ব",
    value: density,
    format: (v, l) => `${formatNumber(v, l)}/km²`,
    log: true,
  },
  { id: "area", label: "Area", labelBn: "আয়তন", value: (d) => d.areaKm2, format: (v, l) => `${formatNumber(v, l)} km²` },
  { id: "division", label: "Division", labelBn: "বিভাগ" },
];

// Sequential ramp (light gold -> deep crimson) for numeric layers.
const ramp = ["#fbf0c9", "#f6d27a", "#eea94b", "#df7a36", "#c24a2c", "#8e2a24"];

const hexToRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

export function rampColor(t: number): string {
  const x = Math.min(1, Math.max(0, t)) * (ramp.length - 1);
  const i = Math.min(ramp.length - 2, Math.floor(x));
  const f = x - i;
  const a = hexToRgb(ramp[i]);
  const b = hexToRgb(ramp[i + 1]);
  const c = a.map((v, k) => Math.round(v + (b[k] - v) * f));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export const rampStops = ramp;

export function layerDomain(layer: Layer, all: District[]): [number, number] {
  const vals = all.map(layer.value!);
  return [Math.min(...vals), Math.max(...vals)];
}

export function normalize(layer: Layer, v: number, [lo, hi]: [number, number]) {
  if (layer.log) return (Math.log(v) - Math.log(lo)) / (Math.log(hi) - Math.log(lo));
  return (v - lo) / (hi - lo);
}

/**
 * Colour for a tile. Numeric layers blend rank (so the 64 tiles spread across the whole ramp
 * instead of Dhaka washing everything else out) with the log-scaled value (so real gaps still show).
 */
export function tileColor(layer: Layer, d: District, domain: [number, number] | null, all: District[]): string {
  if (layer.id === "terrain") return terrains[d.terrain].color;
  if (layer.id === "division") return divisionColors[d.division];
  const v = layer.value!(d);
  const below = all.filter((x) => layer.value!(x) < v).length;
  const byRank = below / (all.length - 1);
  return rampColor(0.6 * byRank + 0.4 * normalize(layer, v, domain!));
}

/** Rank of a district (1 = highest) for a numeric getter. */
export function rankOf(d: District, all: District[], get: (d: District) => number) {
  return [...all].sort((a, b) => get(b) - get(a)).findIndex((x) => x.id === d.id) + 1;
}
