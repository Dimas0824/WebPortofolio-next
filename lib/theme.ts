export type Theme = "teal" | "dark";
export const THEME_KEY = "samid-theme";
export const THEME_EVENT = "samid:theme";

export function currentTheme(): Theme {
    if (typeof document === "undefined") return "teal";
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "teal";
}

function apply(t: Theme) {
    const d = document.documentElement;
    if (t === "dark") d.setAttribute("data-theme", "dark");
    else d.removeAttribute("data-theme");
    try {
        localStorage.setItem(THEME_KEY, t);
    } catch {}
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute("content", t === "dark" ? "#0A1519" : "#14303B");
    window.dispatchEvent(new CustomEvent<Theme>(THEME_EVENT, { detail: t }));
}

/**
 * Ganti tema dengan "tirai": lingkaran oranye lalu petrol menyapu dari titik klik, tema berganti di balik tirai,
 * lalu tirai memudar. Sengaja TIDAK memakai View Transitions API: lapisan ::view-transition menutupi dokumen
 * dan di Chrome/Windows kursor bisa hilang sampai mouse digerakkan. Tirai di sini pointer-events:none.
 */
let busy = false;
export function toggleTheme(origin?: { x: number; y: number }) {
    const next: Theme = currentTheme() === "dark" ? "teal" : "dark";
    if (busy) return;
    if (document.documentElement.hasAttribute("data-rm") || !("animate" in HTMLElement.prototype)) {
        apply(next);
        return;
    }
    busy = true;
    const x = origin?.x ?? innerWidth - 40;
    const y = origin?.y ?? 40;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 8;
    const layer = (bg: string) => {
        const el = document.createElement("div");
        el.setAttribute("aria-hidden", "true");
        el.style.cssText = `position:fixed;inset:0;z-index:300;pointer-events:none;background:${bg};clip-path:circle(0px at ${x}px ${y}px)`;
        document.body.appendChild(el);
        return el;
    };
    const ring = layer("#ff6035");
    const sheet = layer(next === "dark" ? "#0a1519" : "#14303b");
    const grow = [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${r}px at ${x}px ${y}px)` }];
    const ease = "cubic-bezier(0.76, 0, 0.24, 1)";
    ring.animate(grow, { duration: 560, easing: ease, fill: "forwards" });
    const a = sheet.animate(grow, { duration: 560, delay: 90, easing: ease, fill: "forwards" });
    a.onfinish = () => {
        apply(next);
        ring.remove();
        const out = sheet.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: "ease-out", fill: "forwards" });
        out.onfinish = () => {
            sheet.remove();
            busy = false;
        };
    };
}

/** Skrip pra-paint: pasang tema tersimpan sebelum first paint (tanpa kedip). Default = teal (desain utama). */
export const THEME_SCRIPT = `(function(){try{if(localStorage.getItem("${THEME_KEY}")==="dark"){document.documentElement.setAttribute("data-theme","dark")}}catch(e){}})();`;
