// Frame dummy untuk menguji scrub/preload/sinkron chapter sebelum video AI siap.
// Pakai:  node scripts/make-placeholder-frames.mjs   lalu buka  /?seq=placeholder
// Output ke public/sequence-placeholder/ (di-.gitignore) -> hanya dimuat bila URL berisi ?seq=placeholder.
import fs from "node:fs";
import sharp from "sharp";

const OUT = "public/sequence-placeholder"; // di-.gitignore; frame asli -> public/sequence/
const N = Number(process.env.FRAMES ?? 150);
const CHAPTERS = [
  [0, 0.2, "GENESIS"],
  [0.26, 0.48, "SIGNAL"],
  [0.54, 0.76, "SYSTEM"],
  [0.82, 1, "IMPACT"],
];
const chapterAt = (p) => CHAPTERS.reduce((a, c) => (p >= c[0] - 0.02 ? c[2] : a), "GENESIS");

function svg(w, h, i) {
  const p = i / (N - 1);
  const cx = w * (0.2 + 0.6 * p);
  const cy = h * (0.5 + 0.25 * Math.sin(p * Math.PI * 4));
  const r = Math.min(w, h) * 0.08;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#14303B"/><stop offset="1" stop-color="#000"/></linearGradient></defs>
  <rect width="100%" height="100%" fill="url(#g)"/>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#FF6036" stroke-width="${r * 0.12}"/>
  <text x="50%" y="46%" text-anchor="middle" font-family="monospace" font-weight="700" font-size="${Math.min(w, h) * 0.22}" fill="#ECEFDC" fill-opacity="0.9">${String(i + 1).padStart(4, "0")}</text>
  <text x="50%" y="60%" text-anchor="middle" font-family="monospace" font-size="${Math.min(w, h) * 0.05}" fill="#FBC02D" letter-spacing="8">${chapterAt(p)} · ${(p * 100).toFixed(0)}%</text>
</svg>`;
}

async function make(dir, w, h, q) {
  fs.rmSync(`${OUT}/${dir}`, { recursive: true, force: true });
  fs.mkdirSync(`${OUT}/${dir}`, { recursive: true });
  for (let i = 0; i < N; i++) {
    await sharp(Buffer.from(svg(w, h, i))).webp({ quality: q }).toFile(`${OUT}/${dir}/${String(i + 1).padStart(4, "0")}.webp`);
  }
}

await make("d", 1920, 1080, 60);
await make("m", 1080, 1920, 55);
fs.copyFileSync(`${OUT}/d/0001.webp`, `${OUT}/poster.webp`);
fs.writeFileSync(
  `${OUT}/manifest.json`,
  JSON.stringify(
    {
      placeholder: true,
      frameCount: N,
      fps: 24,
      desktop: { w: 1920, h: 1080, path: "/sequence-placeholder/d/", focalX: 0.5, focalY: 0.5 },
      mobile: { w: 1080, h: 1920, path: "/sequence-placeholder/m/", focalX: 0.5, focalY: 0.5 },
      poster: "/sequence-placeholder/poster.webp",
    },
    null,
    2,
  ),
);
console.log(`${N} frame placeholder x2 -> ${OUT}/ (buka /?seq=placeholder)`);
