"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { District, districts, divisionsBn, density, Division } from "@/lib/districts";
import {
  Lang,
  LayerId,
  citySize,
  divisionColors,
  formatCompact,
  formatNumber,
  layerDomain,
  layers,
  rampStops,
  rankOf,
  terrains,
  tileColor,
} from "@/lib/game";

const S = 38; // hex radius in SVG units
const W = Math.sqrt(3) * S;
const H = 1.5 * S;
const PAD = S * 1.15;

const center = (q: number, r: number): [number, number] => [PAD + W * (q + (r & 1 ? 0.5 : 0)), PAD + H * r];

const hexPoints = (cx: number, cy: number, s: number) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 30);
    return `${(cx + s * Math.cos(a)).toFixed(1)},${(cy + s * Math.sin(a)).toFixed(1)}`;
  }).join(" ");

const maxQ = Math.max(...districts.map((d) => d.q));
const maxR = Math.max(...districts.map((d) => d.r));
const VB_W = PAD * 2 + W * (maxQ + 0.5);
const VB_H = PAD * 2 + H * maxR;

// Ocean tiles around the land, for the game-board look.
const occupied = new Set(districts.map((d) => `${d.q},${d.r}`));
const oceanTiles: [number, number][] = [];
for (let r = -1; r <= maxR + 1; r++)
  for (let q = -1; q <= maxQ + 1; q++) if (!occupied.has(`${q},${r}`)) oceanTiles.push([q, r]);

const totalPop = districts.reduce((s, d) => s + d.population, 0);
const totalArea = districts.reduce((s, d) => s + d.areaKm2, 0);

const t = {
  title: { en: "Bangladesh, as a strategy game", bn: "বাংলাদেশ, স্ট্র্যাটেজি গেমের মানচিত্রে" },
  sub: {
    en: "64 districts on a hex board, built from Census 2022 data",
    bn: "জনশুমারি ২০২২-এর ডেটায় ৬৪ জেলার হেক্স বোর্ড",
  },
  search: { en: "Find a district…", bn: "জেলা খুঁজুন…" },
  pop: { en: "Population", bn: "জনসংখ্যা" },
  area: { en: "Area", bn: "আয়তন" },
  dens: { en: "Density", bn: "ঘনত্ব" },
  size: { en: "City size", bn: "শহরের আকার" },
  known: { en: "Known for", bn: "যে জন্য বিখ্যাত" },
  wonder: { en: "Wonder", bn: "বিস্ময়" },
  yields: { en: "Yields", bn: "উৎপাদন" },
  food: { en: "Food", bn: "খাদ্য" },
  prod: { en: "Production", bn: "উৎপাদন" },
  gold: { en: "Gold", bn: "সোনা" },
  rank: { en: "rank", bn: "অবস্থান" },
  of: { en: "of 64", bn: "৬৪-এর মধ্যে" },
  pick: {
    en: "Select a tile to open its city screen.",
    bn: "কোনো টাইলে ক্লিক করে জেলার বিস্তারিত দেখুন।",
  },
  districts: { en: "Districts", bn: "জেলা" },
  wonders: { en: "Wonders", bn: "বিস্ময়" },
  people: { en: "People", bn: "মানুষ" },
  advisor: { en: "Advisor", bn: "উপদেষ্টা" },
  yieldNote: {
    en: "Yields are game values set by terrain; population, area and density are real.",
    bn: "উৎপাদনের মান গেমের জন্য ভূপ্রকৃতি অনুযায়ী ধরা; জনসংখ্যা, আয়তন ও ঘনত্ব আসল ডেটা।",
  },
  sources: { en: "Data & sources", bn: "ডেটা ও সূত্র" },
  close: { en: "Close", bn: "বন্ধ" },
};

export default function MapApp() {
  const [lang, setLang] = useState<Lang>("en");
  const [layerId, setLayerId] = useState<LayerId>("terrain");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const panelRef = useRef<HTMLElement>(null);

  // On narrow screens the panel sits below the map, so bring it into view on selection.
  useEffect(() => {
    if (selectedId && window.innerWidth <= 980) panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [selectedId]);

  const L = (k: keyof typeof t) => t[k][lang];
  const nameOf = (d: District) => (lang === "bn" ? d.nameBn : d.name);

  const layer = layers.find((l) => l.id === layerId)!;
  const domain = useMemo(() => (layer.value ? layerDomain(layer, districts) : null), [layer]);
  const selected = districts.find((d) => d.id === selectedId) ?? null;
  const hovered = districts.find((d) => d.id === hoverId) ?? null;

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return districts.filter((d) => d.name.toLowerCase().includes(q) || d.nameBn.includes(query.trim())).slice(0, 6);
  }, [query]);

  const advisorLine = useMemo(() => {
    const top = [...districts].sort((a, b) => b.population - a.population)[0];
    const dense = [...districts].sort((a, b) => density(b) - density(a))[0];
    const sparse = [...districts].sort((a, b) => density(a) - density(b))[0];
    const big = [...districts].sort((a, b) => b.areaKm2 - a.areaKm2)[0];
    const share = ((top.population / totalPop) * 100).toFixed(1);
    const lines: Record<LayerId, { en: string; bn: string }> = {
      terrain: {
        en: "Rivers shape everything here. Chars, haors and mangroves cover much of the board.",
        bn: "এখানে সবকিছু নদীর হাতে গড়া। চর, হাওর আর ম্যানগ্রোভে বোর্ডের বড় অংশ ঢাকা।",
      },
      population: {
        en: `${top.name} alone holds ${share}% of the nation's people.`,
        bn: `শুধু ${top.nameBn} জেলাতেই দেশের ${new Intl.NumberFormat("bn-BD").format(+share)}% মানুষের বাস।`,
      },
      density: {
        en: `${dense.name} packs ${formatNumber(density(dense), "en")} people per km², while ${sparse.name} has ${formatNumber(density(sparse), "en")}.`,
        bn: `${dense.nameBn} জেলায় প্রতি বর্গকিমিতে ${formatNumber(density(dense), "bn")} জন, আর ${sparse.nameBn} জেলায় মাত্র ${formatNumber(density(sparse), "bn")} জন।`,
      },
      area: {
        en: `${big.name} is the largest district at ${formatNumber(big.areaKm2, "en")} km².`,
        bn: `আয়তনে সবচেয়ে বড় ${big.nameBn}, ${formatNumber(big.areaKm2, "bn")} বর্গকিমি।`,
      },
      division: {
        en: "Eight divisions, sixty-four districts. Pick a colour to see where each realm begins.",
        bn: "আটটি বিভাগ, চৌষট্টিটি জেলা। রং দেখে বুঝুন কোন বিভাগ কোথায়।",
      },
    };
    return lines[layerId][lang];
  }, [layerId, lang]);

  const readout = hovered ?? selected;

  return (
    <div className={`app ${lang === "bn" ? "lang-bn" : ""}`}>
      <header className="topbar">
        <div className="brand">
          <span className="crest" aria-hidden>
            ⬢
          </span>
          <div>
            <h1>{L("title")}</h1>
            <p>{L("sub")}</p>
          </div>
        </div>
        <div className="controls">
          <div className="search">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={L("search")}
              aria-label={L("search")}
            />
            {matches.length > 0 && (
              <ul className="results">
                {matches.map((d) => (
                  <li key={d.id}>
                    <button
                      onClick={() => {
                        setSelectedId(d.id);
                        setQuery("");
                      }}
                    >
                      {nameOf(d)} <small>{lang === "bn" ? divisionsBn[d.division] : d.division}</small>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="seg" role="group" aria-label="Language">
            <button className={lang === "en" ? "on" : ""} onClick={() => setLang("en")}>
              EN
            </button>
            <button className={lang === "bn" ? "on" : ""} onClick={() => setLang("bn")}>
              বাং
            </button>
          </div>
        </div>
      </header>

      <section className="stats">
        <Stat label={L("people")} value={formatCompact(totalPop, lang)} />
        <Stat label={L("districts")} value={formatNumber(64, lang)} />
        <Stat label={L("area")} value={`${formatCompact(totalArea, lang)} km²`} />
        <Stat label={L("wonders")} value={formatNumber(districts.filter((d) => d.wonder).length, lang)} />
      </section>

      <nav className="layers" aria-label="Map layers">
        {layers.map((l) => (
          <button key={l.id} className={l.id === layerId ? "on" : ""} onClick={() => setLayerId(l.id)}>
            {lang === "bn" ? l.labelBn : l.label}
          </button>
        ))}
      </nav>

      <main className="stage">
        <div className="board">
          <div className="advisor">
            <b>{L("advisor")}:</b> {advisorLine}
          </div>

          <svg
            viewBox={`0 0 ${VB_W.toFixed(0)} ${VB_H.toFixed(0)}`}
            className="map"
            role="img"
            aria-label="Hex map of Bangladesh districts"
            onMouseLeave={() => setHoverId(null)}
          >
            <defs>
              <filter id="lift" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#000" floodOpacity="0.45" />
              </filter>
              <radialGradient id="shine" cx="35%" cy="25%" r="80%">
                <stop offset="0%" stopColor="#fff" stopOpacity="0.35" />
                <stop offset="60%" stopColor="#fff" stopOpacity="0" />
                <stop offset="100%" stopColor="#000" stopOpacity="0.25" />
              </radialGradient>
            </defs>

            {oceanTiles.map(([q, r]) => {
              const [cx, cy] = center(q, r);
              return <polygon key={`o${q},${r}`} points={hexPoints(cx, cy, S - 1.5)} className="ocean" />;
            })}

            {districts.map((d) => {
              const [cx, cy] = center(d.q, d.r);
              const isSel = d.id === selectedId;
              const isHov = d.id === hoverId;
              const label = nameOf(d);
              const fs = label.length > 11 ? 7.5 : label.length > 8 ? 8.5 : 10;
              const fill = tileColor(layer, d, domain, districts);
              return (
                <g
                  key={d.id}
                  className={`tile ${isSel ? "sel" : ""} ${isHov ? "hov" : ""}`}
                  onMouseEnter={() => setHoverId(d.id)}
                  onClick={() => setSelectedId(d.id)}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setSelectedId(d.id)}
                  tabIndex={0}
                  role="button"
                  aria-label={`${d.name}, ${d.division} division`}
                >
                  <polygon points={hexPoints(cx, cy, S - 1.5)} fill={fill} filter="url(#lift)" />
                  <polygon points={hexPoints(cx, cy, S - 1.5)} fill="url(#shine)" pointerEvents="none" />
                  <polygon points={hexPoints(cx, cy, S - 5)} className="bevel" pointerEvents="none" />
                  {d.wonder && (
                    <text x={cx} y={cy - 15} className="wonder" textAnchor="middle" pointerEvents="none">
                      ★
                    </text>
                  )}
                  <text x={cx} y={cy + 3} textAnchor="middle" className="tname" fontSize={fs} pointerEvents="none">
                    {label}
                  </text>
                  <g pointerEvents="none">
                    <circle cx={cx} cy={cy + 17} r={7.5} className="pop-badge" />
                    <text x={cx} y={cy + 20.2} textAnchor="middle" className="pop-num">
                      {lang === "bn" ? formatNumber(citySize(d), "bn") : citySize(d)}
                    </text>
                  </g>
                  {isSel && <polygon points={hexPoints(cx, cy, S + 1)} className="sel-ring" pointerEvents="none" />}
                </g>
              );
            })}
          </svg>

          <div className="readout" aria-live="polite">
            {readout ? (
              <>
                <b>{nameOf(readout)}</b>
                <span>
                  {layer.value
                    ? layer.format!(layer.value(readout), lang)
                    : layerId === "terrain"
                      ? lang === "bn"
                        ? terrains[readout.terrain].labelBn
                        : terrains[readout.terrain].label
                      : lang === "bn"
                        ? divisionsBn[readout.division]
                        : readout.division}
                </span>
              </>
            ) : (
              <span className="muted">{L("pick")}</span>
            )}
          </div>

          <Legend layerId={layerId} lang={lang} domain={domain} />
        </div>

        <aside ref={panelRef} className={`panel ${selected ? "open" : ""}`} aria-label="District details">
          {selected ? <CityScreen d={selected} lang={lang} L={L} onClose={() => setSelectedId(null)} /> : <Intro lang={lang} L={L} />}
        </aside>
      </main>

      <footer className="foot">
        <span>
          {lang === "bn"
            ? "সূত্র: বিবিএস জনশুমারি ২০২২। হেক্স মানচিত্রটি আনুমানিক, প্রকৃত সীমানা নয়।"
            : "Source: BBS Population & Housing Census 2022. The hex layout is approximate, not true borders."}
        </span>
        <a href="/about">{L("sources")} →</a>
      </footer>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

function Legend({ layerId, lang, domain }: { layerId: LayerId; lang: Lang; domain: [number, number] | null }) {
  const layer = layers.find((l) => l.id === layerId)!;
  if (layerId === "terrain")
    return (
      <div className="legend grid">
        {Object.entries(terrains).map(([k, v]) => (
          <span key={k}>
            <i style={{ background: v.color }} />
            {lang === "bn" ? v.labelBn : v.label}
          </span>
        ))}
      </div>
    );
  if (layerId === "division")
    return (
      <div className="legend grid">
        {(Object.keys(divisionColors) as Division[]).map((k) => (
          <span key={k}>
            <i style={{ background: divisionColors[k] }} />
            {lang === "bn" ? divisionsBn[k] : k}
          </span>
        ))}
      </div>
    );
  return (
    <div className="legend">
      <div className="ramp" style={{ background: `linear-gradient(90deg, ${rampStops.join(",")})` }} />
      <div className="ramp-labels">
        <span>{layer.format!(domain![0], lang)}</span>
        <span>{lang === "bn" ? "কম → বেশি" : "low → high"}</span>
        <span>{layer.format!(domain![1], lang)}</span>
      </div>
    </div>
  );
}

type LFn = (k: keyof typeof t) => string;

function Intro({ lang, L }: { lang: Lang; L: LFn }) {
  const wonders = districts.filter((d) => d.wonder);
  return (
    <div className="intro">
      <h2>{lang === "bn" ? "কীভাবে খেলবেন" : "How to read the board"}</h2>
      <p>
        {lang === "bn"
          ? "প্রতিটি ষড়ভুজ একটি জেলা। নিচের সংখ্যাটি শহরের আকার, যা আসল জনসংখ্যা থেকে হিসাব করা। ★ মানে সেখানে একটি বিস্ময় আছে।"
          : "Each hexagon is a district. The number is its city size, worked out from real population. A ★ marks a Wonder."}
      </p>
      <p className="muted">{L("pick")}</p>
      <h3>{L("wonders")}</h3>
      <ul className="wonder-list">
        {wonders.map((d) => (
          <li key={d.id}>
            <span>★</span> {lang === "bn" ? d.wonder!.nameBn : d.wonder!.name}
            <small>{lang === "bn" ? d.nameBn : d.name}</small>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CityScreen({ d, lang, L, onClose }: { d: District; lang: Lang; L: LFn; onClose: () => void }) {
  const ter = terrains[d.terrain];
  const rows: { k: string; v: string; rank: number }[] = [
    { k: L("pop"), v: formatNumber(d.population, lang), rank: rankOf(d, districts, (x) => x.population) },
    { k: L("area"), v: `${formatNumber(d.areaKm2, lang)} km²`, rank: rankOf(d, districts, (x) => x.areaKm2) },
    { k: L("dens"), v: `${formatNumber(density(d), lang)}/km²`, rank: rankOf(d, districts, density) },
  ];
  const size = citySize(d);
  return (
    <div className="city">
      <button className="close" onClick={onClose} aria-label={L("close")}>
        ×
      </button>
      <div className="city-head" style={{ "--tc": ter.color } as CSSProperties}>
        <div className="size-badge" title={L("size")}>
          {formatNumber(size, lang)}
        </div>
        <div>
          <h2>{lang === "bn" ? d.nameBn : d.name}</h2>
          <p className="alt">{lang === "bn" ? d.name : d.nameBn}</p>
        </div>
      </div>
      <div className="chips">
        <span className="chip" style={{ borderColor: divisionColors[d.division] }}>
          {lang === "bn" ? `${divisionsBn[d.division]} বিভাগ` : `${d.division} Division`}
        </span>
        <span className="chip" style={{ borderColor: ter.color }}>
          {lang === "bn" ? ter.labelBn : ter.label}
        </span>
      </div>

      <dl className="facts">
        {rows.map((r) => (
          <div key={r.k}>
            <dt>{r.k}</dt>
            <dd>
              {r.v}
              <small>
                #{formatNumber(r.rank, lang)} {L("of")}
              </small>
            </dd>
          </div>
        ))}
      </dl>

      <h3>{L("yields")}</h3>
      <div className="yields">
        <Yield icon="🌾" label={L("food")} n={ter.food} />
        <Yield icon="⚒" label={L("prod")} n={ter.production} />
        <Yield icon="◉" label={L("gold")} n={ter.gold} />
      </div>
      <p className="note">{L("yieldNote")}</p>

      <h3>{L("known")}</h3>
      <p>{lang === "bn" ? d.knownForBn : d.knownFor}</p>

      {d.wonder && (
        <div className="wonder-card">
          <span>★ {L("wonder")}</span>
          <b>{lang === "bn" ? d.wonder.nameBn : d.wonder.name}</b>
        </div>
      )}
    </div>
  );
}

function Yield({ icon, label, n }: { icon: string; label: string; n: number }) {
  return (
    <div className="yield" title={label}>
      <span className="yi">{icon}</span>
      <span className="pips">
        {Array.from({ length: 5 }, (_, i) => (
          <i key={i} className={i < n ? "on" : ""} />
        ))}
      </span>
      <small>{label}</small>
    </div>
  );
}
