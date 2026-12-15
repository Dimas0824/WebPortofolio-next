/**
 * Dua tema: "dark" (Darkroom, default) dan "paper" (kertas gading terang).
 * Satu sumber kebenaran: atribut html[data-theme]. Navbar, menu ID, dialog, 404, dan canvas nama
 * membaca atribut / variabel CSS yang sama, dan mendengarkan THEME_EVENT saat berganti.
 * Preferensi lama "teal" (varian terang sebelumnya) dipetakan ke "paper".
 */
export type Theme = "dark" | "paper";
export const THEME_KEY = "samid-theme";
export const THEME_EVENT = "samid:theme";
/** warna latar halaman per tema (meta theme-color & tirai transisi) */
export const THEME_BG: Record<Theme, string> = { dark: "#0a1519", paper: "#f3efdf" };

export function currentTheme(): Theme {
    if (typeof document === "undefined") return "dark";
    return document.documentElement.getAttribute("data-theme") === "paper" ? "paper" : "dark";
}

/** label tombol menyebut TUJUAN, bukan keadaan sekarang */
export const themeTargetLabel = (t: Theme) => (t === "dark" ? "Mode terang" : "Mode gelap");

function apply(t: Theme) {
    document.documentElement.setAttribute("data-theme", t);
    try {
        localStorage.setItem(THEME_KEY, t);
    } catch {}
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_BG[t]);
    window.dispatchEvent(new CustomEvent<Theme>(THEME_EVENT, { detail: t }));
}

/**
 * Ganti tema dengan "tirai": lingkaran oranye lalu warna tema baru menyebar dari titik klik, tema berganti
 * di balik tirai, lalu tirai memudar. Sengaja TIDAK memakai View Transitions API: lapisan ::view-transition
 * menutupi dokumen dan di Chrome/Windows kursor bisa hilang sampai mouse digerakkan. Tirai pointer-events:none.
 */
let busy = false;
export function toggleTheme(origin?: { x: number; y: number }) {
    const next: Theme = currentTheme() === "dark" ? "paper" : "dark";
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
    const sheet = layer(THEME_BG[next]);
    const grow = [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${r}px at ${x}px ${y}px)` }];
    const ease = "cubic-bezier(0.76, 0, 0.24, 1)";
    ring.animate(grow, { duration: 520, easing: ease, fill: "forwards" });
    const a = sheet.animate(grow, { duration: 520, delay: 70, easing: ease, fill: "forwards" });
    a.onfinish = () => {
        apply(next);
        ring.remove();
        const out = sheet.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: "ease-out", fill: "forwards" });
        out.onfinish = () => {
            sheet.remove();
            busy = false;
        };
    };
}

/**
 * Skrip pra-paint: pasang tema sebelum first paint (tanpa kilatan). Tanpa preferensi = Darkroom.
 * "teal" lama -> "paper" (dan disimpan ulang). Atribut SELALU diisi supaya CSS & canvas punya satu sumber.
 */
export const THEME_SCRIPT = `(function(){var t="dark";try{var s=localStorage.getItem("${THEME_KEY}");if(s==="paper"||s==="teal")t="paper";if(s==="teal")localStorage.setItem("${THEME_KEY}","paper")}catch(e){}
var d=document.documentElement;d.setAttribute("data-theme",t);
function m(){var e=document.querySelector('meta[name="theme-color"]');if(e)e.setAttribute("content",t==="paper"?"${THEME_BG.paper}":"${THEME_BG.dark}")}
m();document.addEventListener("DOMContentLoaded",m)})();`;
