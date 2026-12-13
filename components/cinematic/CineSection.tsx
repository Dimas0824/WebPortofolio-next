"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MOBILE_MAX, SCRUB } from "./chapters";
import type { SceneKey } from "./worldScenes";

gsap.registerPlugin(ScrollTrigger);

/**
 * Teknik hero diterapkan ke section lain (satu bahasa animasi untuk seluruh web):
 * - desktop & konten muat 1 layar: section di-PIN sepanjang `pin` x tinggi layar, di-scrub scroll;
 *   selain itu: tanpa pin, tetap di-scrub mengikuti posisi section.
 * - judul (.cine-w) masuk per kata: naik dari balik masker + blur -> tajam.
 * - elemen [data-step="n"] masuk berurutan dari kedalaman (y + blur + skala), urut n.
 * - [data-chapter] dibaca HUD global (chapter = section di tengah layar); [data-world] = adegan kanvas dunia.
 */
export default function CineSection({
  id,
  chapter,
  scene,
  pin = 1.2,
  className = "",
  children,
}: {
  id: string;
  chapter: number;
  scene: SceneKey;
  pin?: number;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const s = ref.current;
    if (!s) return;
    const root = document.documentElement;
    const rm = root.hasAttribute("data-rm");

    const ctx = gsap.context(() => {
      if (rm) return;

      const words = s.querySelectorAll(".cine-w > span");
      const steps = gsap.utils
        .toArray<HTMLElement>("[data-step]", s)
        .sort((a, b) => Number(a.dataset.step) - Number(b.dataset.step));
      const fits = s.offsetHeight <= window.innerHeight * 1.02;
      const pinned = pin > 0 && window.innerWidth > MOBILE_MAX && fits;

      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        scrollTrigger: pinned
          ? { trigger: s, start: "top top", end: `+=${pin * 100}%`, pin: true, scrub: SCRUB, anticipatePin: 1, invalidateOnRefresh: true }
          : { trigger: s, start: "top 85%", end: "top 15%", scrub: SCRUB, invalidateOnRefresh: true },
      });
      tl.fromTo(words, { yPercent: 110, opacity: 0, filter: "blur(12px)" }, { yPercent: 0, opacity: 1, filter: "blur(0px)", stagger: 0.035, duration: 0.3 }, 0);
      const groups = new Map<string, HTMLElement[]>();
      steps.forEach((el) => groups.set(el.dataset.step!, [...(groups.get(el.dataset.step!) ?? []), el]));
      let at = 0.2;
      groups.forEach((els) => {
        tl.fromTo(
          els,
          { opacity: 0, y: 70, scale: 0.96, filter: "blur(14px)" },
          { opacity: 1, y: 0, scale: 1, filter: "blur(0px)", duration: 0.3, stagger: 0.06, clearProps: "filter,scale" },
          at,
        );
        at += pinned ? 0.14 : 0.08;
      });
      tl.to({}, { duration: 0.15 }); // jeda: konten diam sebentar sebelum pin lepas

      // daftar <details> mengubah tinggi halaman -> hitung ulang posisi pin
      const onToggle = () => ScrollTrigger.refresh();
      s.addEventListener("toggle", onToggle, true);
      return () => s.removeEventListener("toggle", onToggle, true);
    }, s);
    return () => ctx.revert();
  }, [chapter, pin]);

  return (
    <section id={id} ref={ref} data-world={scene} data-chapter={chapter} className={`relative ${className}`}>
      {children}
    </section>
  );
}
