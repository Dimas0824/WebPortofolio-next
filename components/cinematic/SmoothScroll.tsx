"use client";
import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { LENIS_LERP } from "./chapters";

gsap.registerPlugin(ScrollTrigger);

/** Lenis (scroll inersia "berat") disinkronkan ke ticker GSAP + ScrollTrigger. Mati pada mode gerak-dikurangi. */
export default function SmoothScroll() {
  useEffect(() => {
    const root = document.documentElement;
    if (root.hasAttribute("data-rm")) return;

    const lenis = new Lenis({ lerp: LENIS_LERP, smoothWheel: true, anchors: false });
    (window as unknown as { __lenis?: Lenis }).__lenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // semua anchor internal (#works, #kontak, skip intro…) lewat Lenis, dengan offset tinggi navbar
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
      const id = a.getAttribute("href")!;
      const el = id.length > 1 ? document.querySelector<HTMLElement>(id) : null;
      if (!el) return;
      e.preventDefault();
      lenis.scrollTo(el, { offset: -72, duration: 1.4 });
      history.replaceState(null, "", id);
    };
    document.addEventListener("click", onClick);

    // posisi pin bergantung font & gambar -> refresh setelah termuat
    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh);
    window.addEventListener("load", refresh);

    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("load", refresh);
      gsap.ticker.remove(tick);
      lenis.destroy();
      delete (window as unknown as { __lenis?: Lenis }).__lenis;
    };
  }, []);
  return null;
}

/** scroll terprogram yang menghormati Lenis bila aktif */
export function scrollToTarget(sel: string) {
  const el = document.querySelector<HTMLElement>(sel);
  if (!el) return;
  const lenis = (window as unknown as { __lenis?: Lenis }).__lenis;
  if (lenis) lenis.scrollTo(el, { offset: -72, duration: 1.6 });
  else el.scrollIntoView({ behavior: "smooth" });
}
