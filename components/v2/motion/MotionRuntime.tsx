"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Runtime motion tunggal (tanpa dependency). Visual ada di globals.css ("v2 MOTION SYSTEM v2"); di sini hanya state:
 *  - [data-reveal]   -> [data-inview] sekali saat masuk viewport; yang masuk bersamaan dapat --rd (stagger).
 *  - [data-loop]     -> [data-inview] di-toggle (loop berhenti di luar layar).
 *  - [data-scramble] -> teks di-"decode" ala terminal (data-scramble-delay ms; dipangkas bila intro sudah ditonton).
 *  - [data-magnetic] -> elemen ditarik halus ke arah kursor.
 */
const GLYPHS = "!<>-_\\/[]{}=+*^?#01ABCDEF";
const STAGGER_MS = 80;
const STAGGER_CAP = 6;

function scramble(el: HTMLElement, rm: boolean) {
  const final = el.dataset.text ?? el.textContent ?? "";
  el.dataset.text = final;
  if (rm || !final.trim()) return;
  const frames = 22;
  let f = 0;
  const tick = () => {
    f++;
    const p = f / frames;
    el.textContent = Array.from(final, (c, i) =>
      c === " " || c === "/" || i / final.length < p ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0],
    ).join("");
    if (f < frames) window.setTimeout(tick, 40);
    else el.textContent = final;
  };
  tick();
}

export default function MotionRuntime() {
  const pathname = usePathname();

  useEffect(() => {
    (window as unknown as { __v2motion?: boolean }).__v2motion = true;
    const root = document.documentElement;
    if (!("IntersectionObserver" in window)) {
      root.removeAttribute("data-motion");
      return;
    }
    root.setAttribute("data-motion", "on");
    const rm = root.hasAttribute("data-rm");
    const offs: Array<() => void> = [];

    // ── reveal / scramble ──
    const once = new IntersectionObserver(
      (entries) => {
        let k = 0;
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          once.unobserve(el);
          if (el.hasAttribute("data-reveal")) {
            el.style.setProperty("--rd", `${Math.min(k++, STAGGER_CAP) * STAGGER_MS}ms`);
            el.setAttribute("data-inview", "");
          }
          if (el.hasAttribute("data-scramble")) {
            const delay = Number(el.dataset.scrambleDelay ?? 0);
            window.setTimeout(() => scramble(el, rm), delay);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    const loop = new IntersectionObserver((entries) => {
      for (const e of entries) e.target.toggleAttribute("data-inview", e.isIntersecting);
    });
    document.querySelectorAll<HTMLElement>("[data-reveal]:not([data-inview]), [data-scramble]").forEach((el) => once.observe(el));
    document.querySelectorAll<HTMLElement>("[data-loop]").forEach((el) => loop.observe(el));
    offs.push(() => {
      once.disconnect();
      loop.disconnect();
    });

    // ── tombol magnetis (hanya pointer presisi & motion penuh) ──
    const mags = Array.from(document.querySelectorAll<HTMLElement>("[data-magnetic]"));
    if (!rm && mags.length && window.matchMedia("(pointer: fine)").matches) {
      const onMove = (e: PointerEvent) => {
        for (const m of mags) {
          const r = m.getBoundingClientRect();
          const dx = e.clientX - (r.left + r.width / 2);
          const dy = e.clientY - (r.top + r.height / 2);
          const near = Math.hypot(dx, dy) < Math.max(r.width, r.height) * 0.9;
          m.style.setProperty("--mgx", near ? `${dx * 0.28}px` : "0px");
          m.style.setProperty("--mgy", near ? `${dy * 0.35}px` : "0px");
        }
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      offs.push(() => window.removeEventListener("pointermove", onMove));
    }

    return () => offs.forEach((f) => f());
  }, [pathname]);

  return null;
}
