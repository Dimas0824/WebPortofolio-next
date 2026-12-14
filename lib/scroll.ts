import type Lenis from "lenis";

/** Satu instance Lenis untuk seluruh halaman (dibuat MotionRuntime). */
let lenis: Lenis | null = null;

export const setLenis = (l: Lenis | null) => {
    lenis = l;
};
export const getLenis = () => lenis;

/** Gulir ke elemen/selector; pakai Lenis bila aktif, fallback scrollIntoView. */
export function scrollToTarget(target: string | HTMLElement, offset = 0) {
    const el = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset, duration: 1.3 });
    else el.scrollIntoView({ behavior: "smooth", block: "start" });
}

export const lockScroll = () => lenis?.stop();
export const unlockScroll = () => lenis?.start();
