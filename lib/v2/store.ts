/** store mini tanpa dependensi: chapter aktif (HUD/navbar) + state dunia 3D (kamera, progress adegan, interaksi). */
import { useSyncExternalStore } from "react";

function createStore<T extends object>(initial: T) {
    let state = initial;
    const subs = new Set<() => void>();
    return {
        get: () => state,
        set(next: Partial<T>) {
            state = { ...state, ...next };
            subs.forEach((f) => f());
        },
        subscribe(f: () => void) {
            subs.add(f);
            return () => {
                subs.delete(f);
            };
        },
    };
}

/* ── chapter aktif 0..5 ── */
export const chapterStore = createStore<{ i: number }>({ i: 0 });
export const setChapter = (i: number) => chapterStore.get().i !== i && chapterStore.set({ i });
export const useChapter = () => useSyncExternalStore(chapterStore.subscribe, () => chapterStore.get().i, () => 0);

/* ── dunia 3D ── */
export type Rect = { x: number; y: number; w: number; h: number };
export type WorldState = {
    /** "flow" = tanpa dunia 3D (reduced-motion / WebGL gagal) → section biasa */
    mode: "pending" | "on" | "flow";
    /** posisi kamera di sepanjang rute: 0 = HALO … 5 = NGOBROL (pecahan = sedang terbang) */
    w: number;
    /** progress lokal tiap adegan 0..1 (selama section-nya "ditahan"/sticky) */
    p: number[];
    /** rect 4 kartu DOM section 02 (px viewport) → fragmen 3D mendarat di sana */
    cards: Rect[];
    /** alat yang sedang di-hover di section ALAT → konstelasi menyala */
    tool: string | null;
    /** klik di section ORANGNYA (NDC -1..1) → gelombang balik ubin layar dari titik itu */
    click: { x: number; y: number; t: number } | null;
    coarse: boolean;
    /** kecepatan scroll Lenis (px/frame, bertanda) → FOV kick, kemiringan kamera, debu menyala */
    v: number;
};
export const worldStore = createStore<WorldState>({ mode: "pending", w: 0, p: [0, 0, 0, 0, 0, 0], cards: [], tool: null, click: null, coarse: false, v: 0 });
export const useWorldMode = () => useSyncExternalStore(worldStore.subscribe, () => worldStore.get().mode, () => "pending" as const);
