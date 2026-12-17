import * as THREE from "three";

/**
 * Studio gelap dengan softbox, dirender ke PMREM (lokal, tanpa unduhan HDR). Dipakai lanyard & macropad:
 * krom terlihat kontras, plastik/akrilik menangkap kilau hanya di tepi dan bevel.
 */
export function studioEnvironment() {
    const scene = new THREE.Scene();
    const trash: { dispose(): void }[] = [];
    const mat = (v: number, tint: [number, number, number] = [1, 1, 1]) => {
        const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
        m.color.setRGB(tint[0] * v, tint[1] * v, tint[2] * v);
        trash.push(m);
        return m;
    };
    const box = new THREE.BoxGeometry(1, 1, 1);
    const plane = new THREE.PlaneGeometry(1, 1);
    trash.push(box, plane);
    const room = new THREE.Mesh(box, mat(1, [0.03, 0.045, 0.05]));
    room.scale.setScalar(30);
    scene.add(room);
    const panel = (w: number, h: number, v: number, x: number, y: number, z: number, tint?: [number, number, number]) => {
        const m = new THREE.Mesh(plane, mat(v, tint));
        m.scale.set(w, h, 1);
        m.position.set(x, y, z);
        m.lookAt(0, 0, 0);
        scene.add(m);
    };
    panel(7, 4, 6, -4, 6, 6); // softbox kunci kiri-atas-depan
    panel(3, 1.2, 5, 1.5, 3, 9); // highlight kecil di depan
    panel(9, 6, 0.9, -1, -1, 11, [0.85, 0.95, 1]); // softbox frontal redup: muka datar krom tidak hitam
    panel(1.2, 10, 3.2, 7, 1, 4); // strip kanan
    panel(1.2, 10, 1.6, -8, 0, -1); // rim kiri-belakang
    panel(12, 3, 0.5, 0, -7, 3, [0.6, 0.9, 0.95]); // pantulan lantai teal
    return { scene, dispose: () => trash.forEach((t) => t.dispose()) };
}
