/**
 * Tata letak bersama lanyard 3D & kartu 2D: tinggi dunia yang terlihat (unit) untuk rasio area visual.
 * Kartu 2D memakai rumus yang sama supaya penyilangan 2D -> 3D tidak melompat.
 */
export const RIG_W = 3.25;
export const REST_Y = -0.78;
export const PIVOT_X = 0.17;
export const BAND_W = 0.4;
export const FOLD_H = 0.35;
export const RING_DEPTH = 0.21;
export const SWIVEL_TOP = -FOLD_H - RING_DEPTH - 0.06;
export const CLASP = { top: SWIVEL_TOP - 0.12, s: 1.2 };
export const CLIP_LEN = -CLASP.top + 0.412 * CLASP.s;
export const HOLDER = { w: 2, h: 3.22, r: 0.18, d: 0.06 };
export const HOLDER_SCALE_X = 0.92;

export function viewHeight(aspect: number, compact: boolean) {
    return Math.max(compact ? 5.4 : 5.7, RIG_W / Math.max(0.1, aspect));
}

/** geser kartu ke kanan di desktop (unit dunia) agar dekat judul seperti referensi */
export function shiftX(compact: boolean, aspect: number) {
    if (compact) return -PIVOT_X;
    // Sisakan ruang untuk menarik ke kanan pada layar desktop yang tinggi.
    return Math.min(0.39, viewHeight(aspect, false) * aspect / 2 - PIVOT_X - 1.47);
}
