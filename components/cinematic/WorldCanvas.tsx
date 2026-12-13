"use client";
import { useEffect, useRef } from "react";
import { createWorld, type SceneKey, type SceneState } from "./worldScenes";

/**
 * Kanvas "dunia" fixed di belakang semua section setelah hero. Tiap section bertanda [data-world="<adegan>"]
 * memberi bobot (seberapa dekat ia ke tengah layar) & progress q (0..1 sepanjang lintasannya),
 * sehingga adegan saling melebur saat scroll — satu film tanpa potongan.
 * Hemat: dijeda saat hero sinematik menutupi layar / tab tersembunyi; DPR maks 1.5.
 */
export default function WorldCanvas({ nodeCats }: { nodeCats: number[] }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const g = cv?.getContext("2d", { alpha: false });
    if (!cv || !g) return;
    const world = createWorld(nodeCats);
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-world]"));
    const hero = document.querySelector<HTMLElement>("[data-cine]");
    let W = 0;
    let H = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = window.innerWidth;
      H = window.innerHeight;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const m = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: PointerEvent) => {
      m.tx = (e.clientX / window.innerWidth) * 2 - 1;
      m.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    // section ber-pin dibungkus .pin-spacer: ukur pembungkusnya agar progress ikut panjang pin
    const box = (el: HTMLElement) => (el.parentElement?.classList.contains("pin-spacer") ? el.parentElement : el).getBoundingClientRect();
    const t0 = performance.now();
    let raf = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden) return;
      if (hero) {
        const hr = hero.getBoundingClientRect();
        if (hr.top <= 1 && hr.bottom >= H - 1) return; // hero sinematik menutupi layar
      }
      m.x += (m.tx - m.x) * 0.05;
      m.y += (m.ty - m.y) * 0.05;
      const scenes: SceneState[] = sections.map((el) => {
        const r = box(el);
        const center = r.top + r.height / 2;
        const reach = r.height / 2 + H * 0.5;
        return {
          key: el.dataset.world as SceneKey,
          weight: Math.max(0, Math.min(1, 1.6 * (1 - Math.abs(center - H / 2) / reach))),
          q: Math.max(0, Math.min(1, (H - r.top) / (r.height + H))),
        };
      });
      // normalisasi kontinu: adegan dominan = 1, tetangga sebanding (melebur tanpa lompatan); dominan digambar terakhir
      const max = Math.max(0.0001, ...scenes.map((x) => x.weight));
      scenes.forEach((x) => (x.weight /= max));
      scenes.sort((a, b) => a.weight - b.weight);
      world.draw(g, W, H, scenes, (now - t0) / 1000, m.x, m.y);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
    };
  }, [nodeCats]);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 h-full w-full" />;
}
