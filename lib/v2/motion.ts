/**
 * Runtime gerak DIBALIK — semua library animasi scroll di-load DINAMIS (bukan first-load JS):
 * gsap + ScrollTrigger + lenis baru diunduh setelah hydrate. Konten selalu terbaca tanpa JS.
 */
import type { gsap as GSAP } from "gsap";
import type { ScrollTrigger as ST } from "gsap/ScrollTrigger";
import type Lenis from "lenis";

export type Motion = { gsap: typeof GSAP; ScrollTrigger: typeof ST };

let motionP: Promise<Motion> | null = null;
export function loadMotion(): Promise<Motion> {
    return (motionP ??= Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([g, s]) => {
        g.gsap.registerPlugin(s.ScrollTrigger);
        return { gsap: g.gsap, ScrollTrigger: s.ScrollTrigger };
    }));
}

/**
 * Animasi SELALU menyala — setelan OS (prefers-reduced-motion, mis. Windows "Animation effects" mati)
 * sengaja diabaikan atas permintaan pemilik situs. Opt-out eksplisit: ?motion=reduce (disimpan),
 * kembali dengan ?motion=full. Penanda pra-paint: html[data-rm] (lihat JS_FLAG di app/layout.tsx).
 */
export const prefersReduced = () => typeof document !== "undefined" && document.documentElement.hasAttribute("data-rm");
export const isCoarse = () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

/* ── Lenis singleton (diisi SmoothScroll) ── */
let lenis: Lenis | null = null;
export const setLenis = (l: Lenis | null) => (lenis = l);
export const getLenis = () => lenis;

/* ── target scroll kustom: section di dalam jembatan (pin) tidak punya offsetTop yang berarti ── */
const resolvers = new Map<string, () => number>();
export function registerTarget(id: string, fn: () => number) {
    resolvers.set(id, fn);
    return () => {
        if (resolvers.get(id) === fn) resolvers.delete(id);
    };
}

/** scroll ke #id: pakai resolver (jembatan) → Lenis → native */
export function scrollToId(id: string) {
    const custom = resolvers.get(id);
    const el = document.getElementById(id);
    let y = custom ? custom() : el ? el.getBoundingClientRect().top + window.scrollY - (id === "top" ? 0 : 88) : null;
    // section tinggi (mode dunia): #cara → langsung ke akhir adegan (kartu sudah terbalik), lainnya → awal panel sticky
    if (!custom && el && y != null && el.hasAttribute("data-tall") && document.documentElement.dataset.world === "on") {
        const top = el.getBoundingClientRect().top + window.scrollY;
        y = id === "cara" ? top + (el.offsetHeight - window.innerHeight) * 0.97 : top + (el.offsetHeight - window.innerHeight) * 0.35;
    }
    if (y == null) return;
    if (lenis) lenis.scrollTo(Math.max(0, y), { duration: 1.4 });
    else window.scrollTo({ top: Math.max(0, y), behavior: prefersReduced() ? "auto" : "smooth" });
    if (history.replaceState) history.replaceState(null, "", id === "top" ? location.pathname : `#${id}`);
}

/** event layout: dipicu setelah ScrollTrigger.refresh() — garis coral menghitung ulang path */
export const LAYOUT_EVENT = "story:layout";
