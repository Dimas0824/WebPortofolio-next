/**
 * Daftar chapter + teks HUD — modul kecil terpisah supaya komponen client (navbar, HUD) tidak ikut
 * membundel seluruh copy content/story.ts ke browser.
 */
import type { Chapter, Copy } from "./types";

const t = (id: string, en: string): Copy => ({ id, en });

export const CHAPTERS: Chapter[] = [
    { n: "01", id: "top", hud: "HALO" },
    { n: "02", id: "cara", hud: "DIBALIK", nav: "CARA" },
    { n: "03", id: "works", hud: "HASIL", nav: "WORKS" },
    { n: "04", id: "stack", hud: "ALAT", nav: "STACK" },
    { n: "05", id: "about", hud: "ORANGNYA", nav: "ABOUT" },
    { n: "06", id: "kontak", hud: "NGOBROL", nav: "KONTAK" },
];
export const TOTAL = String(CHAPTERS.length).padStart(2, "0");

export const hud = {
    id: "SAMID // ID-01",
    status: "SYS: ONLINE",
    skip: t("Lewati ↓", "Skip ↓"),
};
