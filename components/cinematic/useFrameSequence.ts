"use client";
import { useEffect, useRef, useState } from "react";
import { MOBILE_MAX } from "./chapters";

/**
 * Frame sequence pre-rendered (video AI → WebP per frame) untuk <canvas>.
 * - manifest: /sequence/manifest.json  { frameCount, fps, placeholder?, desktop:{w,h,path,focalX,focalY}, mobile:{...}, poster }
 * - Frame dummy (scripts/make-placeholder-frames.mjs -> /sequence-placeholder/, di-.gitignore) HANYA dimuat
 *   bila URL berisi ?seq=placeholder. Tanpa manifest valid di /sequence/ → mode "lite".
 * - Preload progresif: frame 0 → stride 8, 4, 2, 1. Frame yang belum termuat diganti frame terdekat yang sudah ada.
 */
export type SetSpec = { w: number; h: number; path: string; focalX?: number; focalY?: number; ext?: string };
export type Manifest = { frameCount: number; fps: number; placeholder?: boolean; desktop: SetSpec; mobile?: SetSpec; poster?: string };
export type SeqState = { mode: "loading" | "frames" | "lite"; loaded: number };

const CONCURRENCY = 6;

function order(n: number) {
  const seen = new Uint8Array(n);
  const out: number[] = [];
  for (const stride of [n, 8, 4, 2, 1]) {
    for (let i = 0; i < n; i += stride) {
      if (!seen[i]) {
        seen[i] = 1;
        out.push(i);
      }
    }
  }
  return out;
}

export function drawCover(g: CanvasRenderingContext2D, img: CanvasImageSource, iw: number, ih: number, w: number, h: number, fx = 0.5, fy = 0.5) {
  const s = Math.max(w / iw, h / ih);
  const dw = iw * s;
  const dh = ih * s;
  // titik fokus diusahakan di tengah layar tanpa memperlihatkan tepi gambar
  const dx = Math.min(0, Math.max(w - dw, w / 2 - fx * dw));
  const dy = Math.min(0, Math.max(h - dh, h / 2 - fy * dh));
  g.drawImage(img, dx, dy, dw, dh);
  return { dx, dy, dw, dh };
}

export function useFrameSequence() {
  const [state, setState] = useState<SeqState>({ mode: "loading", loaded: 0 });
  const frames = useRef<(HTMLImageElement | null)[]>([]);
  const spec = useRef<{ m: Manifest; set: SetSpec } | null>(null);

  useEffect(() => {
    let dead = false;
    const wantPlaceholder = /[?&]seq=placeholder/.test(location.search);
    fetch(wantPlaceholder ? "/sequence-placeholder/manifest.json" : "/sequence/manifest.json", { cache: "no-cache" })
      .then((r) => (r.ok ? (r.json() as Promise<Manifest>) : Promise.reject()))
      .then((m) => {
        if (dead) return;
        if (!m?.frameCount || !m.desktop) throw new Error("lite");
        const set = window.innerWidth <= MOBILE_MAX && m.mobile ? m.mobile : m.desktop;
        spec.current = { m, set };
        frames.current = new Array(m.frameCount).fill(null);
        const queue = order(m.frameCount);
        let done = 0;
        let qi = 0;
        const next = () => {
          if (dead || qi >= queue.length) return;
          const i = queue[qi++];
          const im = new Image();
          im.decoding = "async";
          im.onload = im.onerror = () => {
            if (dead) return;
            if (im.naturalWidth) frames.current[i] = im;
            done++;
            if (done === 1 || done % 4 === 0 || done === m.frameCount) setState({ mode: "frames", loaded: done / m.frameCount });
            next();
          };
          im.src = `${set.path.replace(/\/?$/, "/")}${String(i + 1).padStart(4, "0")}.${set.ext ?? "webp"}`;
        };
        for (let k = 0; k < CONCURRENCY; k++) next();
      })
      .catch(() => !dead && setState({ mode: "lite", loaded: 1 }));
    return () => {
      dead = true;
    };
  }, []);

  /** gambar frame terdekat yang sudah termuat; mengembalikan rect cover-fit (untuk hotspot) */
  const drawFrame = (g: CanvasRenderingContext2D, idx: number, w: number, h: number) => {
    const s = spec.current;
    if (!s) return null;
    const arr = frames.current;
    let img: HTMLImageElement | null = null;
    for (let d = 0; d < arr.length && !img; d++) img = arr[idx - d] ?? arr[idx + d] ?? null;
    if (!img) return null;
    return drawCover(g, img, s.set.w, s.set.h, w, h, s.set.focalX, s.set.focalY);
  };

  return { state, drawFrame, frameCount: () => spec.current?.m.frameCount ?? 0 };
}
