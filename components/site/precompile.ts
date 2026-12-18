import type * as THREE from "three";

/**
 * Kompilasi shader tanpa memblok main thread (KHR_parallel_shader_compile bila ada).
 * Diberi batas waktu: di three r187, program yang dihapus saat polling membuat isReady() mengembalikan null
 * selamanya dan compileAsync tak pernah selesai (terjadi mis. pada remount StrictMode).
 */
export function precompile(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, limit = 1500) {
    return Promise.race([
        gl.compileAsync(scene, camera).catch(() => {}),
        new Promise<void>((r) => setTimeout(r, limit)),
    ]);
}
