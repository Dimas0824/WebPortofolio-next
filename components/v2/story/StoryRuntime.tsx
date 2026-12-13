"use client";
import { useEffect } from "react";
import { LAYOUT_EVENT, isCoarse, loadMotion, prefersReduced, scrollToId, setLenis } from "@/lib/v2/motion";
import { setChapter, worldStore, type Rect } from "@/lib/v2/store";

/**
 * Orkestra gerak DIBALIK (render null):
 *  1. gsap + ScrollTrigger + lenis di-load dinamis (bukan first-load JS)
 *  2. mode dunia: "on" (canvas 3D + section tinggi/sticky) atau "flow" (reduced-motion / tanpa WebGL)
 *  3. scroll → worldStore.w (posisi kamera di rute) + p[i] (progress adegan selama section "ditahan")
 *  4. timeline section 02 (di-scrub), reveal heading per kata, chapter aktif, klik → layar dibalik
 */
export const STORY = {
    lenisLerp: 0.085,
    /** lebar zona "tahan" kamera untuk section non-sticky (× tinggi viewport) */
    hold: 0.18,
};

function webglOK() {
    try {
        const c = document.createElement("canvas");
        const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
        gl?.getExtension("WEBGL_lose_context")?.loseContext();
        return !!gl;
    } catch {
        return false;
    }
}

type Stop = { a: number; b: number };
const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10); // smootherstep: berangkat & tiba lembut

export default function StoryRuntime() {
    useEffect(() => {
        const rm = prefersReduced();
        let dead = false;
        const cleanups: (() => void)[] = [];

        const onClick = (e: MouseEvent) => {
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
            const a = (e.target as Element | null)?.closest?.("a[href^='#']") as HTMLAnchorElement | null;
            if (!a) return;
            const id = a.getAttribute("href")!.slice(1);
            if (!id || (!document.getElementById(id) && id !== "top")) return;
            e.preventDefault();
            requestAnimationFrame(() => requestAnimationFrame(() => scrollToId(id)));
        };
        document.addEventListener("click", onClick);
        cleanups.push(() => document.removeEventListener("click", onClick));

        (async () => {
            const { gsap, ScrollTrigger } = await loadMotion();
            if (dead) return;
            const worldOn = !rm && webglOK();
            const coarse = isCoarse() || window.innerWidth < 768;

            if (!rm) {
                const { default: Lenis } = await import("lenis");
                if (dead) return;
                const lenis = new Lenis({ lerp: STORY.lenisLerp, smoothWheel: true, anchors: false });
                setLenis(lenis);
                lenis.on("scroll", ScrollTrigger.update);
                lenis.on("scroll", (l: { velocity: number }) => worldStore.set({ v: l.velocity }));
                const tick = (t: number) => lenis.raf(t * 1000);
                gsap.ticker.add(tick);
                gsap.ticker.lagSmoothing(0);
                cleanups.push(() => {
                    gsap.ticker.remove(tick);
                    lenis.destroy();
                    setLenis(null);
                });
            }

            if (worldOn) {
                document.documentElement.dataset.world = "on";
                worldStore.set({ mode: "on", coarse });
            } else worldStore.set({ mode: "flow" });

            const sections = Array.from(document.querySelectorAll<HTMLElement>("main section[data-chapter]"));

            /* ───── scroll → kamera ───── */
            let stops: Stop[] = [];
            const update = () => {
                if (!stops.length) return;
                const y = window.scrollY;
                const p = stops.map(({ a, b }) => (b > a ? Math.min(1, Math.max(0, (y - a) / (b - a))) : y >= b ? 1 : 0));
                let w = stops.length - 1;
                for (let i = 0; i < stops.length; i++) {
                    const s = stops[i];
                    const n = stops[i + 1];
                    if (y <= s.b) {
                        w = i;
                        break;
                    }
                    if (n && y < n.a) {
                        w = i + ease((y - s.b) / Math.max(1, n.a - s.b));
                        break;
                    }
                }
                worldStore.set({ w, p });
            };
            const measure = () => {
                const vh = window.innerHeight;
                const max = Math.max(0, document.documentElement.scrollHeight - vh);
                let prev = 0;
                stops = sections.map((s, i) => {
                    const top = s.getBoundingClientRect().top + window.scrollY;
                    const h = s.offsetHeight;
                    let a: number;
                    let b: number;
                    if (i === 0) [a, b] = [0, 0];
                    else if (worldOn && s.hasAttribute("data-tall")) [a, b] = [top, top + Math.max(0, h - vh)];
                    else {
                        const c = top + h / 2 - vh / 2;
                        [a, b] = [c - STORY.hold * vh, c + STORY.hold * vh];
                    }
                    if (i === sections.length - 1) [a, b] = [Math.min(a, max), max];
                    a = Math.min(Math.max(a, prev), max);
                    b = Math.max(Math.min(b, max), a);
                    prev = b;
                    return { a, b };
                });
                const sticky = document.querySelector<HTMLElement>("#cara .scene-sticky");
                if (sticky) {
                    const rb = sticky.getBoundingClientRect();
                    const cards: Rect[] = Array.from(sticky.querySelectorAll<HTMLElement>("[data-card]")).map((c) => {
                        const r = c.getBoundingClientRect();
                        return { x: r.left - rb.left, y: r.top - rb.top, w: r.width, h: r.height };
                    });
                    worldStore.set({ cards });
                }
                update();
            };
            window.addEventListener("scroll", update, { passive: true });
            cleanups.push(() => window.removeEventListener("scroll", update));

            const ctx = gsap.context(() => {
                /* ───── section 02: timeline di-scrub sepanjang section (sticky) ───── */
                const cara = document.getElementById("cara");
                if (cara && worldOn) {
                    const head = cara.querySelector("header")!;
                    const [l1, l2] = Array.from(head.querySelectorAll("h2 > span"));
                    const cards = cara.querySelectorAll<HTMLElement>("[data-card]");
                    const outers = cara.querySelectorAll<HTMLElement>("[data-flip-outer]");
                    const tl = gsap.timeline({
                        defaults: { ease: "none" },
                        scrollTrigger: { trigger: cara, start: "top top", end: "bottom bottom", scrub: 0.5 },
                    });
                    tl.set({}, {}, 1);
                    tl.from(head.querySelector("p"), { autoAlpha: 0, y: 12, duration: 0.04 }, 0);
                    if (l1) tl.from(l1.querySelectorAll(".wi"), { yPercent: 105, autoAlpha: 0, filter: "blur(12px)", duration: 0.1, stagger: 0.01 }, 0.02);
                    if (l2) tl.from(l2.querySelectorAll(".wi"), { yPercent: 105, autoAlpha: 0, filter: "blur(12px)", duration: 0.1, stagger: 0.01 }, 0.3);
                    tl.from(cara.querySelectorAll("[data-fade]"), { autoAlpha: 0, y: 14, duration: 0.06, stagger: 0.02 }, 0.7);
                    tl.from(cards, { autoAlpha: 0, duration: 0.06, stagger: 0.008 }, 0.76);
                    tl.fromTo(outers, { rotateY: 0 }, { rotateY: 180, duration: 0.05, stagger: 0.02, ease: "power2.inOut" }, 0.82);
                } else {
                    const grid = document.querySelector("[data-cara-grid]");
                    if (grid && !rm)
                        gsap.fromTo(
                            grid.querySelectorAll("[data-flip-outer]"),
                            { rotateY: 0 },
                            { rotateY: 180, duration: 0.9, ease: "power3.inOut", stagger: 0.16, scrollTrigger: { trigger: grid, start: "top 72%", once: true } },
                        );
                }
                if (rm) return;

                /* ───── intro hero (sekali, hanya kalau dibuka di paling atas) ───── */
                const top = document.getElementById("top");
                if (top && window.scrollY < 40) {
                    const q = (s: string) => Array.from(top.querySelectorAll<HTMLElement>(s));
                    const cols = q(".lg\\:flex > [data-halo-out]");
                    // tampilkan dulu (CSS pra-paint menyembunyikan) supaya nilai akhir from() = terlihat
                    gsap.set(q("[data-halo-out]"), { autoAlpha: 1 });
                    document.documentElement.classList.add("intro-done");
                    const intro = gsap.timeline({ defaults: { ease: "expo.out" } });
                    // badge salam saja (bukan kolom wordmark — satu elemen hanya satu tween intro)
                    intro.from(q(":scope > div > [data-halo-out]:first-child"), { y: -30, autoAlpha: 0, duration: 0.9 }, 0.1);
                    if (cols[0]) intro.from(cols[0], { x: -120, autoAlpha: 0, filter: "blur(14px)", duration: 1.4 }, 0.15);
                    if (cols[1]) intro.from(cols[1], { x: 120, autoAlpha: 0, filter: "blur(14px)", duration: 1.4 }, 0.15);
                    intro.from(q("[data-maskot]"), { y: 70, scale: 0.94, duration: 1.6, ease: "expo.out" }, 0);
                    intro.from(q("[data-halo-out] .wi"), { yPercent: 110, autoAlpha: 0, duration: 1.1, stagger: 0.04 }, 0.45);
                    intro.from(q("[data-halo-out] p:not(:has(.wi))"), { y: 18, autoAlpha: 0, duration: 0.9, stagger: 0.05 }, 0.7);
                    intro.from(q("[data-magnet]"), { y: 30, autoAlpha: 0, duration: 1, stagger: 0.08 }, 0.8);
                } else document.documentElement.classList.add("intro-done");

                /* ───── heading melengkung mengikuti kecepatan scroll ───── */
                const heads = gsap.utils.toArray<HTMLElement>("main h2[data-words]");
                if (heads.length) {
                    const skew = gsap.quickTo(heads, "skewY", { duration: 0.5, ease: "power3.out" });
                    const off = worldStore.subscribe(() => skew(Math.max(-6, Math.min(6, worldStore.get().v * -0.18))));
                    cleanups.push(off);
                }

                /* ───── heading per kata + fade body (selain section 02 di mode dunia) ───── */
                const free = (el: Element) => !(worldOn && el.closest("#cara"));
                gsap.utils.toArray<HTMLElement>("[data-words]").filter(free).forEach((h) => {
                    gsap.from(h.querySelectorAll(".wi"), {
                        yPercent: 105,
                        autoAlpha: 0,
                        filter: "blur(12px)",
                        duration: 1.1,
                        ease: "expo.out",
                        stagger: 0.04,
                        scrollTrigger: { trigger: h, start: "top 86%", once: true },
                    });
                });
                gsap.utils.toArray<HTMLElement>("[data-fade]").filter(free).forEach((el) => {
                    gsap.from(el, { autoAlpha: 0, y: 18, duration: 0.9, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 90%", once: true } });
                });
                /* hero keluar: komposisi memudar & naik saat kamera mulai terbang */
                const halo = document.querySelector<HTMLElement>("#top > div");
                if (halo && worldOn)
                    gsap.to(halo, { autoAlpha: 0, y: -70, scale: 0.96, ease: "none", scrollTrigger: { trigger: "#top", start: "top top", end: "bottom 30%", scrub: true } });
                /* garis bawah tombol email = ujung benang */
                const end = document.querySelector("[data-thread-end]");
                if (end) gsap.fromTo(end, { "--u": 0 }, { "--u": 1, duration: 1.4, ease: "expo.inOut", scrollTrigger: { trigger: end, start: "top 92%", once: true } });
            });

            /* ───── chapter aktif ───── */
            sections.forEach((el) => {
                const i = Number(el.dataset.chapter);
                ctx.add(() => ScrollTrigger.create({ trigger: el, start: "top 55%", end: "bottom 55%", onToggle: (s) => s.isActive && setChapter(i) }));
            });

            /* ───── klik → ubin layar dibalik dari titik klik (section 05) ───── */
            const about = document.getElementById("about");
            const onFlip = (e: MouseEvent) => {
                if ((e.target as Element).closest("a,button,input,[role=button]")) return;
                worldStore.set({ click: { x: (e.clientX / window.innerWidth) * 2 - 1, y: -(e.clientY / window.innerHeight) * 2 + 1, t: performance.now() } });
            };
            if (about && worldOn) {
                about.addEventListener("click", onFlip);
                cleanups.push(() => about.removeEventListener("click", onFlip));
            }

            const onRefresh = () => {
                measure();
                window.dispatchEvent(new Event(LAYOUT_EVENT));
            };
            ScrollTrigger.addEventListener("refresh", onRefresh);
            ScrollTrigger.refresh();
            onRefresh();
            document.fonts?.ready.then(() => !dead && ScrollTrigger.refresh());
            window.addEventListener("load", () => !dead && ScrollTrigger.refresh(), { once: true });
            if (location.hash.length > 1) requestAnimationFrame(() => scrollToId(location.hash.slice(1)));

            cleanups.push(() => {
                ScrollTrigger.removeEventListener("refresh", onRefresh);
                ctx.revert();
                delete document.documentElement.dataset.world;
                worldStore.set({ mode: "pending", w: 0 });
            });
        })();

        return () => {
            dead = true;
            cleanups.reverse().forEach((f) => f());
        };
    }, []);
    return null;
}
