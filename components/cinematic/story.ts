/** Urutan chapter SELURUH halaman — hero (0-3) lalu section (4-7). Dipakai HUD global & section. */
export const STORY = ["GENESIS", "SIGNAL", "SYSTEM", "IMPACT", "WORKS", "STACK", "ABOUT", "CONTACT"] as const;

/** pengumuman chapter aktif ke HUD global */
export function announceChapter(index: number) {
  window.dispatchEvent(new CustomEvent("cine:chapter", { detail: index }));
}
