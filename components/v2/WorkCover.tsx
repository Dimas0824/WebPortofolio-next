import type React from "react";
import type { PortfolioItem } from "@/content/types";

/**
 * Cover art generatif per proyek (SVG geometri murni, ±1-3KB/kartu, deterministik dari judul).
 * Motif dipilih dari isi proyek; animasinya (.v2-cov-anim) hanya berjalan saat kartu menghadap depan / di-hover.
 */
const C = {
  ink: "#ECEFDC",
  muted: "#9DB6BC",
  coral: "#FF6036",
  sun: "#FBC02D",
  teal: "#2A5C6D",
  tealHi: "#3E7C8E",
  deep: "#163640",
};

type Motif = "water" | "twin" | "chip" | "receipt" | "rank" | "shield" | "table" | "chart" | "cluster" | "phone" | "words" | "graph";

const RULES: Array<[RegExp, Motif, string]> = [
  [/floodwatch.*dashboard/i, "water", "iot / tinggi muka air"],
  [/floodwatch.*simulator|digital twin/i, "twin", "digital twin / telemetry"],
  [/floodwatch.*esp32|firmware/i, "chip", "esp32-c6 / ultrasonik"],
  [/invoice|kwitansi|kasir|payto|pos\b/i, "receipt", "transaksi / cetak"],
  [/magnet|magang/i, "rank", "roc · multimoora"],
  [/secure|v2.*mvc|pentest/i, "shield", "hardening / pentest"],
  [/lstm|forecast/i, "chart", "lstm / prediksi"],
  [/segment|cluster|streamlytics/i, "cluster", "segmentasi pengguna"],
  [/kerjain|scheduler|flutter/i, "phone", "mobile / tugas harian"],
  [/text mining|tiktok|nlp/i, "words", "tf-idf / text mining"],
  [/search|algorithm/i, "graph", "bfs · dfs · ucs"],
];

export function motifOf(w: PortfolioItem): { motif: Motif; label: string } {
  for (const [re, motif, label] of RULES) if (re.test(w.title)) return { motif, label };
  return { motif: "table", label: (w.category ?? "web").toLowerCase() };
}

function seeded(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** gelombang 2 periode (lebar 800) -> translateX(-50%) = loop mulus */
function wave(base: number, amp: number, k: number, phase = 0) {
  let d = `M0 300 L0 ${base}`;
  for (let x = 0; x <= 800; x += 16) d += ` L${x} ${(base + amp * Math.sin((x / 400) * Math.PI * 2 * k + phase)).toFixed(1)}`;
  return `${d} L800 300 Z`;
}

const anim = (a: string, extra?: React.CSSProperties): React.CSSProperties => ({ animation: a, ...extra });

function Water() {
  return (
    <>
      {[60, 120, 180].map((y, i) => (
        <g key={y}>
          <line x1="0" x2="400" y1={y} y2={y} stroke={i === 0 ? C.coral : C.muted} strokeOpacity={i === 0 ? 0.8 : 0.25} strokeDasharray="4 6" />
          <text x="392" y={y - 6} textAnchor="end" fontFamily="monospace" fontSize="10" fill={i === 0 ? C.coral : C.muted} fillOpacity="0.85">
            {["BAHAYA", "SIAGA", "AMAN"][i]}
          </text>
        </g>
      ))}
      <path className="v2-cov-anim" d={wave(150, 10, 2)} fill={C.teal} style={anim("v2-cov-wave 7s linear infinite")} />
      <path className="v2-cov-anim" d={wave(162, 8, 3, 1)} fill={C.tealHi} fillOpacity="0.55" style={anim("v2-cov-wave 4.5s linear infinite")} />
      <circle className="v2-cov-anim" cx="300" cy="150" r="5" fill={C.sun} style={anim("v2-cov-pulse 1.6s ease-in-out infinite")} />
    </>
  );
}

function Twin() {
  return (
    <>
      <rect x="20" y="40" width="160" height="200" rx="10" fill={C.teal} fillOpacity="0.35" />
      <rect x="220" y="40" width="160" height="200" rx="10" fill="none" stroke={C.muted} strokeOpacity="0.5" strokeDasharray="5 5" />
      <clipPath id="tw-l"><rect x="20" y="40" width="160" height="200" rx="10" /></clipPath>
      <clipPath id="tw-r"><rect x="220" y="40" width="160" height="200" rx="10" /></clipPath>
      <g clipPath="url(#tw-l)">
        <path className="v2-cov-anim" d={wave(150, 9, 2)} fill={C.tealHi} style={anim("v2-cov-wave 6s linear infinite")} />
      </g>
      <g clipPath="url(#tw-r)">
        <path className="v2-cov-anim" d={wave(150, 9, 2)} fill="none" stroke={C.ink} strokeOpacity="0.7" strokeDasharray="3 4" style={anim("v2-cov-wave 6s linear infinite")} />
      </g>
      <path d="M186 140 h28 m-8 -6 l8 6 l-8 6" fill="none" stroke={C.coral} strokeWidth="2.5" />
      <text x="200" y="128" textAnchor="middle" fontFamily="monospace" fontSize="9" fill={C.coral}>MQTT</text>
    </>
  );
}

function Chip() {
  const pins = Array.from({ length: 6 }, (_, i) => 128 + i * 14);
  return (
    <>
      {[0, 1, 2].map((i) => (
        <circle key={i} className="v2-cov-anim" cx="200" cy="150" r="70" fill="none" stroke={C.sun} strokeWidth="2"
          style={anim(`v2-cov-ping 2.4s ease-out ${i * 0.8}s infinite`)} />
      ))}
      <rect x="150" y="100" width="100" height="100" rx="8" fill={C.deep} stroke={C.ink} strokeOpacity="0.6" strokeWidth="2" />
      {pins.map((p) => (
        <g key={p} stroke={C.ink} strokeOpacity="0.5" strokeWidth="3">
          <line x1={p} x2={p} y1="88" y2="100" />
          <line x1={p} x2={p} y1="200" y2="212" />
          <line y1={p - 28 + 50} y2={p - 28 + 50} x1="138" x2="150" />
          <line y1={p - 28 + 50} y2={p - 28 + 50} x1="250" x2="262" />
        </g>
      ))}
      <text x="200" y="146" textAnchor="middle" fontFamily="monospace" fontSize="13" fontWeight="700" fill={C.ink}>ESP32</text>
      <text x="200" y="164" textAnchor="middle" fontFamily="monospace" fontSize="10" fill={C.coral}>C6</text>
      <circle className="v2-cov-anim" cx="236" cy="114" r="4" fill={C.coral} style={anim("v2-cov-blink 1s steps(1,end) infinite")} />
    </>
  );
}

function Receipt({ seed }: { seed: string }) {
  const r = seeded(seed); // RNG lokal per render -> render ganda (StrictMode) tetap identik dengan SSR
  const rows = Array.from({ length: 7 }, (_, i) => ({ y: 70 + i * 22, w: 60 + r() * 70, p: 30 + r() * 30 }));
  return (
    <>
      <rect x="110" y="18" width="180" height="16" rx="8" fill={C.deep} stroke={C.ink} strokeOpacity="0.3" />
      <g className="v2-cov-anim" style={anim("v2-cov-print 2.6s cubic-bezier(.16,1,.3,1) infinite alternate")}>
        <path d="M122 26 H278 V262 l-13 10 l-13 -10 l-13 10 l-13 -10 l-13 10 l-13 -10 l-13 10 l-13 -10 l-13 10 l-13 -10 l-13 10 l-13 -10 Z" fill={C.ink} fillOpacity="0.92" />
        <rect x="140" y="44" width="60" height="8" rx="2" fill={C.coral} />
        {rows.map((row, i) => (
          <g key={i} fill={C.deep} fillOpacity="0.55">
            <rect x="140" y={row.y} width={row.w} height="6" rx="2" />
            <rect x={260 - row.p} y={row.y} width={row.p} height="6" rx="2" />
          </g>
        ))}
        {Array.from({ length: 22 }, (_, i) => (
          <rect key={i} x={142 + i * 5.2} y="232" width={i % 3 ? 2 : 3.2} height="20" fill={C.deep} />
        ))}
      </g>
    </>
  );
}

function Rank({ seed }: { seed: string }) {
  const r = seeded(seed); // RNG lokal per render -> render ganda (StrictMode) tetap identik dengan SSR
  const vals = Array.from({ length: 6 }, () => 0.35 + r() * 0.6).sort((a, b) => b - a);
  return (
    <>
      {vals.map((v, i) => (
        <g key={i}>
          <text x="40" y={66 + i * 36} fontFamily="monospace" fontSize="11" fill={i === 0 ? C.sun : C.muted}>
            {String(i + 1).padStart(2, "0")}
          </text>
          <rect x="70" y={54 + i * 36} width={290} height="16" rx="4" fill={C.teal} fillOpacity="0.3" />
          <rect className="v2-cov-anim" x="70" y={54 + i * 36} width={290 * v} height="16" rx="4" fill={i === 0 ? C.coral : C.tealHi}
            style={anim(`v2-cov-grow 3.2s cubic-bezier(.83,0,.17,1) ${i * 0.18}s infinite`, { transformOrigin: "left center" })} />
        </g>
      ))}
    </>
  );
}

function Shield() {
  return (
    <>
      {Array.from({ length: 8 }, (_, i) => (
        <line key={`h${i}`} x1="0" x2="400" y1={20 + i * 38} y2={20 + i * 38} stroke={C.muted} strokeOpacity="0.1" />
      ))}
      <path d="M200 52 L266 78 V146 C266 196 236 226 200 246 C164 226 134 196 134 146 V78 Z" fill={C.deep} stroke={C.ink} strokeOpacity="0.7" strokeWidth="3" />
      <rect x="178" y="138" width="44" height="40" rx="6" fill={C.coral} />
      <path d="M186 138 V124 a14 14 0 0 1 28 0 V138" fill="none" stroke={C.coral} strokeWidth="6" />
      <circle cx="200" cy="156" r="5" fill={C.deep} />
      <rect className="v2-cov-anim" x="134" y="52" width="132" height="3" fill={C.sun}
        style={anim("v2-cov-scan 2.2s cubic-bezier(.83,0,.17,1) infinite alternate")} />
    </>
  );
}

function Table({ seed }: { seed: string }) {
  const r = seeded(seed); // RNG lokal per render -> render ganda (StrictMode) tetap identik dengan SSR
  return (
    <>
      <rect x="30" y="34" width="340" height="232" rx="10" fill={C.deep} stroke={C.ink} strokeOpacity="0.2" />
      <rect x="30" y="34" width="340" height="30" rx="10" fill={C.teal} fillOpacity="0.6" />
      {[0, 1, 2].map((i) => <circle key={i} cx={48 + i * 14} cy="49" r="4" fill={[C.coral, C.sun, C.muted][i]} />)}
      {Array.from({ length: 6 }, (_, i) => {
        const st = r();
        return (
          <g key={i}>
            <rect x="50" y={82 + i * 30} width={90 + r() * 70} height="7" rx="2" fill={C.ink} fillOpacity="0.4" />
            <rect x="290" y={78 + i * 30} width="56" height="15" rx="7.5" fill={st > 0.66 ? C.coral : st > 0.33 ? C.sun : C.tealHi} fillOpacity="0.85" />
          </g>
        );
      })}
    </>
  );
}

function Chart({ seed }: { seed: string }) {
  const r = seeded(seed); // RNG lokal per render -> render ganda (StrictMode) tetap identik dengan SSR
  let y = 190;
  const pts: string[] = [];
  for (let x = 30; x <= 260; x += 10) {
    y = Math.max(70, Math.min(240, y + (r() - 0.52) * 26));
    pts.push(`${x},${y.toFixed(1)}`);
  }
  const fc: string[] = [`260,${y.toFixed(1)}`];
  for (let x = 270; x <= 370; x += 10) {
    y = Math.max(60, Math.min(240, y - 4 + (r() - 0.5) * 10));
    fc.push(`${x},${y.toFixed(1)}`);
  }
  return (
    <>
      {[80, 130, 180, 230].map((gy) => <line key={gy} x1="30" x2="370" y1={gy} y2={gy} stroke={C.muted} strokeOpacity="0.12" />)}
      <rect x="260" y="50" width="110" height="200" fill={C.coral} fillOpacity="0.07" />
      <text x="366" y="64" textAnchor="end" fontFamily="monospace" fontSize="10" fill={C.coral}>FORECAST</text>
      <polyline className="v2-cov-anim" points={pts.join(" ")} fill="none" stroke={C.ink} strokeWidth="2.5" pathLength={1}
        strokeDasharray="1" style={anim("v2-cov-draw 2.4s cubic-bezier(.16,1,.3,1) infinite alternate", { ["--len" as string]: 1 })} />
      <polyline points={fc.join(" ")} fill="none" stroke={C.coral} strokeWidth="2.5" strokeDasharray="5 5" />
    </>
  );
}

function Cluster({ seed }: { seed: string }) {
  const r = seeded(seed); // RNG lokal per render -> render ganda (StrictMode) tetap identik dengan SSR
  const centers = [
    { x: 120, y: 110, c: C.coral },
    { x: 280, y: 100, c: C.sun },
    { x: 200, y: 210, c: C.tealHi },
  ];
  return (
    <>
      {centers.map((k, ki) => (
        <g key={ki}>
          <circle cx={k.x} cy={k.y} r="52" fill={k.c} fillOpacity="0.06" stroke={k.c} strokeOpacity="0.35" strokeDasharray="3 5" />
          {Array.from({ length: 14 }, (_, i) => {
            const a = r() * Math.PI * 2;
            const d = Math.sqrt(r()) * 44;
            return (
              <circle key={i} className="v2-cov-anim" cx={k.x + Math.cos(a) * d} cy={k.y + Math.sin(a) * d} r="4.5" fill={k.c}
                style={anim(`v2-cov-pulse 2.2s ease-in-out ${(i * 0.13 + ki * 0.4).toFixed(2)}s infinite`)} />
            );
          })}
          <path d={`M${k.x - 7} ${k.y} h14 M${k.x} ${k.y - 7} v14`} stroke={C.ink} strokeWidth="2.5" />
        </g>
      ))}
    </>
  );
}

function Phone() {
  return (
    <>
      <rect x="140" y="20" width="120" height="250" rx="22" fill={C.deep} stroke={C.ink} strokeOpacity="0.6" strokeWidth="3" />
      <rect x="182" y="30" width="36" height="8" rx="4" fill={C.ink} fillOpacity="0.3" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <rect x="156" y={60 + i * 38} width="88" height="28" rx="8" fill={C.teal} fillOpacity="0.5" />
          <circle cx="172" cy={74 + i * 38} r="7" fill="none" stroke={i < 3 ? C.coral : C.muted} strokeWidth="2" />
          {i < 3 && (
            <path className="v2-cov-anim" d={`M168 ${74 + i * 38} l3 3 l6 -6`} fill="none" stroke={C.coral} strokeWidth="2.5" pathLength={1}
              strokeDasharray="1" style={anim(`v2-cov-draw 1.6s ease ${i * 0.35}s infinite alternate`, { ["--len" as string]: 1 })} />
          )}
          <rect x="186" y={71 + i * 38} width={40 - i * 4} height="6" rx="3" fill={C.ink} fillOpacity="0.45" />
        </g>
      ))}
    </>
  );
}

function Words({ seed }: { seed: string }) {
  const r = seeded(seed); // RNG lokal per render -> render ganda (StrictMode) tetap identik dengan SSR
  const rows = Array.from({ length: 8 }, (_, i) => {
    let x = 34;
    const out: Array<{ x: number; w: number; hot: boolean }> = [];
    while (x < 340) {
      const w = 18 + r() * 52;
      if (x + w > 366) break;
      out.push({ x, w, hot: r() > 0.86 });
      x += w + 8;
    }
    return { y: 44 + i * 28, out };
  });
  return (
    <>
      {rows.map((row, ri) =>
        row.out.map((wd, wi) => (
          <rect key={`${ri}-${wi}`} className={wd.hot ? "v2-cov-anim" : undefined} x={wd.x} y={row.y} width={wd.w} height="12" rx="3"
            fill={wd.hot ? C.coral : C.ink} fillOpacity={wd.hot ? 0.95 : 0.16}
            style={wd.hot ? anim(`v2-cov-pulse 2s ease-in-out ${((ri + wi) * 0.11).toFixed(2)}s infinite`) : undefined} />
        )),
      )}
    </>
  );
}

function Graph({ seed }: { seed: string }) {
  const r = seeded(seed); // RNG lokal per render -> render ganda (StrictMode) tetap identik dengan SSR
  const nodes = Array.from({ length: 10 }, (_, i) => ({
    x: 50 + (i % 5) * 75 + (r() - 0.5) * 30,
    y: 80 + Math.floor(i / 5) * 120 + (r() - 0.5) * 40,
  }));
  const edges: Array<[number, number]> = [];
  nodes.forEach((_, i) => {
    if (i % 5 < 4) edges.push([i, i + 1]);
    if (i < 5) edges.push([i, i + 5]);
    if (i < 4 && r() > 0.5) edges.push([i, i + 6]);
  });
  const path = [0, 5, 6, 1, 2, 7, 8, 9];
  const d = path.map((n, i) => `${i ? "L" : "M"}${nodes[n].x.toFixed(1)} ${nodes[n].y.toFixed(1)}`).join(" ");
  return (
    <>
      {edges.map(([a, b], i) => (
        <line key={i} x1={nodes[a].x} y1={nodes[a].y} x2={nodes[b].x} y2={nodes[b].y} stroke={C.muted} strokeOpacity="0.3" strokeWidth="2" />
      ))}
      <path className="v2-cov-anim" d={d} fill="none" stroke={C.coral} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" pathLength={1}
        strokeDasharray="1" style={anim("v2-cov-draw 3s cubic-bezier(.83,0,.17,1) infinite alternate", { ["--len" as string]: 1 })} />
      {nodes.map((n, i) => (
        <circle key={i} cx={n.x} cy={n.y} r={i === 0 || i === 9 ? 10 : 7} fill={i === 0 ? C.sun : i === 9 ? C.coral : C.deep} stroke={C.ink} strokeOpacity="0.7" strokeWidth="2" />
      ))}
    </>
  );
}

export default function WorkCover({ work, index }: { work: PortfolioItem; index: number }) {
  const { motif, label } = motifOf(work);
  return (
    <svg viewBox="0 0 400 300" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <rect width="400" height="300" fill={C.deep} />
      <radialGradient id={`cv-g-${index}`} cx="30%" cy="20%" r="90%">
        <stop offset="0" stopColor={C.tealHi} stopOpacity="0.35" />
        <stop offset="1" stopColor={C.deep} stopOpacity="0" />
      </radialGradient>
      <rect width="400" height="300" fill={`url(#cv-g-${index})`} />
      {motif === "water" && <Water />}
      {motif === "twin" && <Twin />}
      {motif === "chip" && <Chip />}
      {motif === "receipt" && <Receipt seed={work.title} />}
      {motif === "rank" && <Rank seed={work.title} />}
      {motif === "shield" && <Shield />}
      {motif === "table" && <Table seed={work.title} />}
      {motif === "chart" && <Chart seed={work.title} />}
      {motif === "cluster" && <Cluster seed={work.title} />}
      {motif === "phone" && <Phone />}
      {motif === "words" && <Words seed={work.title} />}
      {motif === "graph" && <Graph seed={work.title} />}
      <text x="14" y="288" fontFamily="monospace" fontSize="10" letterSpacing="1.5" fill={C.muted} fillOpacity="0.9">
        FIG.{String(index + 1).padStart(2, "0")} — {label.toUpperCase()}
      </text>
    </svg>
  );
}
