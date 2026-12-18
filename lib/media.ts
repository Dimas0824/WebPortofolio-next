/**
 * Video maskot = MP4 H.264 "stacked alpha" (atas warna, bawah mask) yang digabung WebGL di AlphaVideo.
 * Jalan di semua browser modern (termasuk Safari/iOS). Tanpa WebGL / mode statis -> gambar diam.
 */
export function canPlayMascot(): boolean {
    if (typeof document === "undefined") return false;
    try {
        const c = document.createElement("canvas");
        if (!c.getContext("webgl")) return false;
    } catch {
        return false;
    }
    return document.createElement("video").canPlayType('video/mp4; codecs="avc1.640029"') !== "";
}

/** Mode statis (?motion=reduced) -> gambar diam, tanpa animasi. */
export function isStaticMode(): boolean {
    return typeof document !== "undefined" && document.documentElement.hasAttribute("data-rm");
}

export const MEDIA = {
    idle: { video: "/media/samid-idle.mp4", still: "/media/samid-idle.webp" },
    reaction: { video: "/media/samid-reaction.mp4?v=2", still: "/media/samid-reaction.webp" },
    wave: { video: "/media/samid-wave.mp4?v=2", still: "/media/samid-wave.webp" },
} as const;

export type Clip = keyof typeof MEDIA;
