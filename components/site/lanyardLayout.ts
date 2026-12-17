/**
 * Tata letak bersama lanyard 3D & kartu 2D: tinggi dunia yang terlihat (unit) untuk rasio area visual.
 * Kartu 2D memakai rumus yang sama supaya penyilangan 2D -> 3D tidak melompat.
 */
export const RIG_W = 2.9;

export function viewHeight(aspect: number, compact: boolean) {
    return Math.max(compact ? 5.4 : 5.8, RIG_W / Math.max(0.1, aspect));
}

/** geser kartu ke kanan di desktop (unit dunia) agar dekat judul seperti referensi */
export const shiftX = (compact: boolean) => (compact ? 0 : 0.25);
