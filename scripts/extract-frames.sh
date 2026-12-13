#!/usr/bin/env bash
# Video AI (one-shot) -> frame WebP untuk CinematicSequence + manifest.json.
# Pakai:  bash scripts/extract-frames.sh final.mp4 [final-mobile-9x16.mp4]
# Tanpa argumen ke-2, versi mobile = crop tengah portrait dari video desktop.
set -euo pipefail

IN="${1:?pakai: scripts/extract-frames.sh <input.mp4> [mobile.mp4]}"
MOB="${2:-$1}"
FPS="${FPS:-24}"
OUT="public/sequence"

rm -rf "$OUT/d" "$OUT/m"
mkdir -p "$OUT/d" "$OUT/m"

# desktop
ffmpeg -v error -y -i "$IN" -vf "fps=${FPS},scale=1920:-2" -c:v libwebp -quality 72 "$OUT/d/%04d.webp"
# mobile: crop tengah ke 9:16 bila sumbernya landscape
if [ "$MOB" = "$IN" ]; then
  ffmpeg -v error -y -i "$MOB" -vf "fps=${FPS},crop=ih*9/16:ih,scale=1080:-2" -c:v libwebp -quality 65 "$OUT/m/%04d.webp"
else
  ffmpeg -v error -y -i "$MOB" -vf "fps=${FPS},scale=1080:-2" -c:v libwebp -quality 65 "$OUT/m/%04d.webp"
fi
cp "$OUT/d/0001.webp" "$OUT/poster.webp"

node - "$OUT" "$FPS" <<'JS'
const fs = require("fs");
const [out, fps] = process.argv.slice(2);
const count = (d) => fs.readdirSync(`${out}/${d}`).filter((f) => f.endsWith(".webp")).length;
const size = (d) => {
  // dimensi dari header WebP (VP8/VP8L/VP8X)
  const b = fs.readFileSync(`${out}/${d}/0001.webp`);
  const t = b.toString("ascii", 12, 16);
  if (t === "VP8 ") return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  if (t === "VP8L") { const v = b.readUInt32LE(21); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 }; }
  return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
};
const n = Math.min(count("d"), count("m"));
const bytes = fs.readdirSync(`${out}/d`).reduce((s, f) => s + fs.statSync(`${out}/d/${f}`).size, 0);
const manifest = {
  frameCount: n,
  fps: Number(fps),
  desktop: { ...size("d"), path: "/sequence/d/", focalX: 0.5, focalY: 0.5 },
  mobile: { ...size("m"), path: "/sequence/m/", focalX: 0.5, focalY: 0.5 },
  poster: "/sequence/poster.webp",
};
fs.writeFileSync(`${out}/manifest.json`, JSON.stringify(manifest, null, 2));
console.log(`frames: ${n} · desktop total ${(bytes / 1048576).toFixed(1)} MB`);
if (bytes > 15 * 1048576) console.log("PERINGATAN: > 15 MB — turunkan FPS (FPS=20 bash ...) atau quality.");
JS
