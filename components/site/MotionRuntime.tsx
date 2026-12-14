"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useEffect } from "react";
import { isStaticMode } from "@/lib/media";
import { setLenis } from "@/lib/scroll";

declare global {
    interface Window {
        __reveal?: boolean;
    }
}

/**
 * Satu runtime untuk scroll halus (Lenis) + seluruh animasi scroll (GSAP ScrollTrigger).
 * Hook deklaratif di markup:
 *   [data-rv]          reveal saat masuk viewport ("pop" = skala+rotasi, default = naik)
 *   [data-split]       judul: huruf-huruf (.split-char) naik bergiliran
 *   [data-speed="n"]   parallax (n positif = lebih lambat dari scroll)
 *   [data-draw]        garis tumbuh dari atas mengikuti scroll
 *   [data-float]       mengambang pelan terus-menerus
 *   [data-hero=*]      hero: kata/karakter/subjudul bergerak beda kecepatan saat discroll keluar
 */
export default function MotionRuntime() {
    useEffect(() => {
        window.__reveal = true;
        const root = document.documentElement;
        const reveal = (els: Element[]) => els.forEach((e) => e.setAttribute("data-in", ""));
        if (isStaticMode()) {
            reveal(Array.from(document.querySelectorAll("[data-rv]")));
            return;
        }

        gsap.registerPlugin(ScrollTrigger);
        const lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.95, anchors: { duration: 1.3 } });
        setLenis(lenis);
        // dev saja: memudahkan tes otomatis menggulir lewat Lenis
        if (process.env.NODE_ENV !== "production") (window as unknown as { __lenis?: Lenis }).__lenis = lenis;
        lenis.on("scroll", ScrollTrigger.update);
        const tick = (t: number) => lenis.raf(t * 1000);
        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);

        const ctx = gsap.context(() => {
            // ── reveal umum
            const rv = gsap.utils.toArray<HTMLElement>("[data-rv]");
            rv.forEach((el) => {
                const pop = el.dataset.rv === "pop";
                gsap.set(el, pop ? { autoAlpha: 0, scale: 0.9, rotate: -4, y: 30 } : { autoAlpha: 0, y: 36 });
            });
            reveal(rv);
            ScrollTrigger.batch(rv, {
                start: "top 90%",
                once: true,
                onEnter: (batch) =>
                    gsap.to(batch, { autoAlpha: 1, y: 0, scale: 1, rotate: 0, duration: 1.1, ease: "expo.out", stagger: 0.09, overwrite: true }),
            });

            // ── judul per huruf
            gsap.utils.toArray<HTMLElement>("[data-split]").forEach((h) => {
                const chars = h.querySelectorAll(".split-char");
                gsap.from(chars, {
                    yPercent: 115,
                    rotate: 8,
                    autoAlpha: 0,
                    duration: 0.9,
                    ease: "expo.out",
                    stagger: 0.028,
                    scrollTrigger: { trigger: h, start: "top 88%", once: true },
                });
            });

            // ── parallax
            gsap.utils.toArray<HTMLElement>("[data-speed]").forEach((el) => {
                const sp = parseFloat(el.dataset.speed || "0.2");
                gsap.fromTo(
                    el,
                    { yPercent: sp * 30 },
                    { yPercent: -sp * 30, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } },
                );
            });

            // ── garis linimasa tergambar
            gsap.utils.toArray<HTMLElement>("[data-draw]").forEach((el) => {
                gsap.fromTo(
                    el,
                    { scaleY: 0 },
                    { scaleY: 1, ease: "none", transformOrigin: "top", scrollTrigger: { trigger: el, start: "top 75%", end: "bottom 55%", scrub: 0.6 } },
                );
            });

            // ── mengambang
            gsap.utils.toArray<HTMLElement>("[data-float]").forEach((el, i) => {
                gsap.to(el, { y: i % 2 ? 9 : -9, duration: 2.4 + (i % 3) * 0.5, ease: "sine.inOut", yoyo: true, repeat: -1, delay: i * 0.3 });
            });

            // ── hero: keluar layar berlapis
            const hero = document.getElementById("top");
            if (hero) {
                const st = { trigger: hero, start: "top top", end: "bottom top", scrub: true };
                gsap.to("[data-hero=word]", { yPercent: -18, scale: 1.08, autoAlpha: 0.2, ease: "none", scrollTrigger: st });
                gsap.to("[data-hero=char]", { yPercent: 10, ease: "none", scrollTrigger: st });
                gsap.to("[data-hero=sub]", { yPercent: 60, autoAlpha: 0, ease: "none", scrollTrigger: { ...st, end: "40% top" } });
            }
        });

        // gambar & font memengaruhi tinggi -> hitung ulang posisi trigger
        const refresh = () => ScrollTrigger.refresh();
        window.addEventListener("load", refresh);
        document.fonts?.ready.then(refresh);

        return () => {
            window.removeEventListener("load", refresh);
            ctx.revert();
            gsap.ticker.remove(tick);
            lenis.destroy();
            setLenis(null);
            root.removeAttribute("data-lenis");
        };
    }, []);
    return null;
}
