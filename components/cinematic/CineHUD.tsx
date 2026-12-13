"use client";
import { useEffect, useRef } from "react";
import { STORY } from "./story";

/**
 * HUD persisten untuk SELURUH halaman (satu tema): label sistem kiri atas, counter chapter kanan atas
 * (berganti dengan efek scramble), progress bar tipis di tepi bawah layar.
 */
const GLYPHS = "!<>-_\\/[]{}=+*^?#01";
const pad = (n: number) => String(n).padStart(2, "0");
const label = (i: number) => `${pad(i + 1)} / ${pad(STORY.length)} — ${STORY[i]}`;

export default function CineHUD() {
  const counter = useRef<HTMLSpanElement>(null);
  const sys = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let active = 0;
    let timer = 0;
    const show = (i: number) => {
      if (i === active || !counter.current) return;
      active = i;
      // label sistem hanya di hero; di section lain counter + progress saja (tak menabrak judul)
      if (sys.current) sys.current.style.opacity = i >= 4 ? "0" : "1";
      const text = label(i);
      let f = 0;
      window.clearTimeout(timer);
      const step = () => {
        f++;
        if (counter.current)
          counter.current.textContent = Array.from(text, (c, k) => (c === " " || k / text.length < f / 10 ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join("");
        if (f < 10) timer = window.setTimeout(step, 32);
      };
      step();
    };
    // hero (chapter 0-3) mengumumkan sendiri selama pin-nya aktif
    const hero = document.querySelector<HTMLElement>("[data-cine]");
    const heroActive = () => {
      if (!hero) return false;
      const r = hero.getBoundingClientRect();
      return r.top <= 1 && r.bottom >= window.innerHeight - 1;
    };
    const onChapter = (e: Event) => heroActive() && show((e as CustomEvent<number>).detail);
    // section: chapter = section yang memuat garis tengah layar (pin-spacer ikut dihitung)
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-chapter]"));
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? (window.scrollY / max).toFixed(4) : 0})`;
        if (heroActive()) return;
        const mid = window.innerHeight / 2;
        for (const el of sections) {
          const box = el.parentElement?.classList.contains("pin-spacer") ? el.parentElement : el;
          const r = box.getBoundingClientRect();
          if (r.top <= mid && r.bottom >= mid) {
            show(Number(el.dataset.chapter));
            break;
          }
        }
      });
    };
    window.addEventListener("cine:chapter", onChapter);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("cine:chapter", onChapter);
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40">
      <div ref={sys} className="absolute left-4 top-[84px] transition-opacity duration-500 font-v2-mono text-[10px] uppercase tracking-[.22em] text-v2-muted md:left-8 md:top-[96px]">
        <p className="text-v2-ink/90">SEQUENCE // ID-01</p>
        <p className="mt-1 flex items-center gap-2">
          <span className="cine-blink h-1.5 w-1.5 rounded-full bg-emerald-400" /> SYS: ONLINE <span className="hidden text-v2-sun/70 sm:inline">[AUTH_LVL.1]</span>
        </p>
      </div>
      <p className="absolute right-4 top-[84px] font-v2-mono text-[10px] uppercase tracking-[.22em] text-v2-ink/90 md:right-8 md:top-[96px]">
        <span ref={counter}>{label(0)}</span>
      </p>
      <span className="absolute inset-x-0 bottom-0 block h-[2px] bg-v2-ink/5">
        <span ref={bar} className="cine-bar block h-full w-full origin-left" style={{ transform: "scaleX(0)" }} />
      </span>
    </div>
  );
}
