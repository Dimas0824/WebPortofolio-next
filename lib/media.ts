/**
 * Video maskot = MP4 H.264 "stacked alpha" (atas warna, bawah mask) yang digabung WebGL di AlphaVideo.
 * Jalan di semua browser modern (termasuk Safari/iOS). Tanpa WebGL / mode statis -> gambar diam.
 */
export function canPlayMascot(): boolean {
    if (typeof document === "undefined") return false;
    return hasWebGL() && document.createElement("video").canPlayType('video/mp4; codecs="avc1.640029"') !== "";
}

/**
 * Cek WebGL tanpa membuat konteks. Membuat konteks uji itu sinkron dan menunggu proses GPU:
 * saat GPU sibuk me-raster (mis. di tengah scroll) satu konteks uji bisa memblok main thread 300–850 ms.
 * Kegagalan sungguhan (GPU diblokir, konteks hilang) tetap ditangkap di tempat konteks asli dibuat
 * (AlphaVideo onFail, LanyardScene onFail/Safe) dan jatuh ke gambar diam / kartu 2D.
 */
export function hasWebGL(): boolean {
    return typeof window !== "undefined" && "WebGLRenderingContext" in window;
}

/** Mode statis (?motion=reduced) -> gambar diam, tanpa animasi. */
export function isStaticMode(): boolean {
    return typeof document !== "undefined" && document.documentElement.hasAttribute("data-rm");
}

export const MEDIA = {
    idle: { video: "/media/samid-idle-450.mp4", still: "/media/samid-idle.webp" },
    reaction: { video: "/media/samid-reaction-450.mp4", still: "/media/samid-reaction.webp" },
    wave: { video: "/media/samid-wave-450.mp4", still: "/media/samid-wave.webp" },
} as const;

export type Clip = keyof typeof MEDIA;
