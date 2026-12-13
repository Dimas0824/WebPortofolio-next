/**
 * Rute dunia DIBALIK — satu kamera, enam adegan. Kamera berada TEPAT di pose stasiun i saat w = i
 * (CatmullRom.getPoint membagi parameter rata per ruas). Di antara stasiun kamera "terbang".
 * Benang coral mengikuti rute: kusut di HALO, makin lurus tiap adegan, lurus sempurna di cakrawala.
 */
import * as THREE from "three";

export const FOV = 35;
export const CAM_DIST = 10; // jarak kamera → bidang fragmen di adegan 02 (proyeksi DOM ↔ world)
export const VIS_H = 2 * CAM_DIST * Math.tan(THREE.MathUtils.degToRad(FOV / 2));

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** pusat tiap adegan (dipakai komponen adegan) */
export const CENTER = {
    halo: v(0, 0, 0),
    cara: v(0, -2, -40),
    city: v(7, -9.5, -80),
    stars: v(2.2, -4, -123),
    layar: v(-6, -7.3, -164),
    sun: v(0, -6.5, -250),
};

export const STATIONS: { pos: THREE.Vector3; look: THREE.Vector3 }[] = [
    { pos: v(0, 0, 10), look: v(0, 0, 0) }, // 01 HALO
    { pos: v(0, -2, -30), look: v(0, -2, -40) }, // 02 DIBALIK — tegak lurus bidang fragmen
    { pos: v(7, -0.6, -60), look: v(7, -10.5, -82) }, // 03 HASIL — menunduk ke kota blueprint dari tinggi
    { pos: v(0, -4, -111), look: v(0.8, -4, -123) }, // 04 ALAT — konstelasi
    { pos: v(-6, -7, -150), look: v(-6, -7.3, -164) }, // 05 ORANGNYA — tegak lurus dinding layar
    { pos: v(0, -7.6, -200), look: v(0, -7, -240) }, // 06 NGOBROL — cakrawala
];
export const LAST = STATIONS.length - 1;

export const camCurve = new THREE.CatmullRomCurve3(STATIONS.map((s) => s.pos), false, "centripetal", 0.5);
export const lookCurve = new THREE.CatmullRomCurve3(STATIONS.map((s) => s.look), false, "centripetal", 0.5);

/** rng deterministik */
export function rng(seed: number) {
    let s = seed >>> 0;
    return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

/**
 * Titik benang: (1) gulungan kusut di belakang maskot, (2) menyusuri rute 6 unit di depan & 1.7 di bawah
 * kamera dengan kelokan yang mengecil, (3) garis lurus di cakrawala.
 * Mengembalikan titik + "u" (posisi rute 0..LAST) per titik untuk draw-range.
 */
export function threadPoints(compact = false): { pts: THREE.Vector3[]; u: number[] } {
    const k0 = compact ? 0.36 : 1; // layar portrait: gulungan lebih kecil supaya tidak menutupi wordmark
    const pts: THREE.Vector3[] = [];
    const u: number[] = [];
    // 1. kusut
    const C0 = v(0.35, compact ? 1.1 : 0.1, -4);
    const N0 = 260;
    for (let i = 0; i <= N0; i++) {
        const t = (i / N0) * Math.PI * 2 * 1.3;
        pts.push(
            v(
                C0.x + k0 * (1.55 * Math.sin(3 * t + 0.4) + 0.35 * Math.sin(11 * t)),
                C0.y + k0 * (2.05 * Math.sin(2 * t) + 0.3 * Math.cos(13 * t)),
                C0.z + 1.1 * Math.cos(5 * t) + 0.25 * Math.sin(17 * t),
            ),
        );
        u.push((i / N0) * 0.08);
    }
    // 2. menyusuri rute
    const N1 = 900;
    const tmp = new THREE.Vector3();
    const ahead = new THREE.Vector3();
    for (let i = 1; i <= N1; i++) {
        const s = 0.08 + (i / N1) * (LAST - 0.08);
        const t = s / LAST;
        camCurve.getPoint(Math.min(1, t), tmp);
        lookCurve.getPoint(Math.min(1, t), ahead);
        const dir = ahead.sub(tmp).normalize();
        // awal rute: tetap sejauh gulungan (tidak menyapu ke arah kamera), lalu menyatu ke 6.2 unit di depan
        const reach = 6.2 + Math.max(0, 1 - s / 0.7) * 8;
        const base = tmp.clone().addScaledVector(dir, reach).add(v(0, -1.7 * Math.min(1, s / 0.7), 0));
        const straight = Math.min(1, s / (LAST - 0.6));
        const amp = 1.6 * Math.pow(1 - straight, 1.6);
        const k = s * 9;
        base.x += amp * (Math.sin(k * 1.7) + 0.5 * Math.sin(k * 4.3));
        base.y += amp * 0.6 * Math.cos(k * 2.3);
        pts.push(base);
        u.push(s);
    }
    // 3. cakrawala: lurus ke kiri dan kanan
    const end = pts[pts.length - 1].clone();
    for (let i = 1; i <= 40; i++) {
        pts.push(v(end.x + i * 1.6, end.y, end.z - i * 0.15));
        u.push(LAST + i * 0.002);
    }
    return { pts, u };
}

/** fog bersama untuk semua ShaderMaterial (objek uniform yang sama dibagi) */
export const fog = {
    uFogColor: { value: new THREE.Color("#14303b") },
    uFogNear: { value: 8 },
    uFogFar: { value: 42 },
};
export const FOG_GLSL = /* glsl */ `
uniform vec3 uFogColor; uniform float uFogNear; uniform float uFogFar;
vec3 applyFog(vec3 c, float depth){ return mix(c, uFogColor, smoothstep(uFogNear, uFogFar, depth)); }
`;

export const sm = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
};
