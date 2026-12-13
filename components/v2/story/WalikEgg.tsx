"use client";
import { useEffect } from "react";

/**
 * Easter egg walikan: ketik "samid" di mana saja (bukan di input) → semua huruf heading berbalik
 * selama 2 detik lalu kembali. Reduced-motion: dimatikan total.
 */
export default function WalikEgg() {
    useEffect(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        let buf = "";
        let t = 0;
        const on = (e: KeyboardEvent) => {
            const tg = e.target as HTMLElement | null;
            if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName))) return;
            if (e.key.length !== 1 || e.metaKey || e.ctrlKey || e.altKey) return;
            buf = (buf + e.key.toLowerCase()).slice(-5);
            if (buf !== "samid") return;
            buf = "";
            const root = document.documentElement;
            root.classList.remove("is-walik");
            void root.offsetWidth;
            root.classList.add("is-walik");
            window.clearTimeout(t);
            t = window.setTimeout(() => root.classList.remove("is-walik"), 2000);
        };
        window.addEventListener("keydown", on);
        return () => {
            window.removeEventListener("keydown", on);
            window.clearTimeout(t);
        };
    }, []);
    return null;
}
