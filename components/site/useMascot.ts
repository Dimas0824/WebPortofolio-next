"use client";
import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { type Clip, canPlayMascot, isStaticMode } from "@/lib/media";
import { queueGpuWork } from "@/lib/gpuQueue";
import { isOwner, registerPlayer, setVisible, touchPlayer } from "@/lib/mascot";

/**
 * Gambar diam dulu, video (konteks WebGL + upload frame) menyusul lewat antrean GPU setelah halaman dimuat.
 * Hero segera (±0,3 s setelah load, tak menunggu lama); avatar di seksi bawah bergiliran saat scroll diam.
 */
const UPGRADE: Record<string, { prio: number; quiet: number; maxWait: number }> = {
    hero: { prio: 0, quiet: 120, maxWait: 600 },
    polaroid: { prio: 1, quiet: 500, maxWait: Infinity },
    contact: { prio: 2, quiet: 500, maxWait: Infinity },
};

type Opts = {
    /** id unik di halaman (koordinator) */
    id: string;
    /** klip yang dipakai avatar ini; "idle" selalu ada dan diputar berulang */
    clips: readonly Clip[];
    /** elemen avatar (untuk visibilitas & pemuatan dekat viewport) */
    root: RefObject<HTMLElement | null>;
    /** idle boleh berjalan? (mis. Polaroid hanya saat sisi depan) */
    canIdle?: () => boolean;
    /** jarak pemuatan sebelum masuk viewport */
    nearMargin?: string;
};

export type PlayOpts = { user?: boolean };

/**
 * Pemutar avatar bersama untuk Hero, Polaroid, dan Kontak.
 *  - satu klip berjalan per avatar, dan satu avatar per halaman (lib/mascot)
 *  - klik berulang tidak diantrekan; aksi sengaja mengalahkan hover otomatis
 *  - callback terlambat (klip lama) diabaikan lewat token
 *  - selesai -> kembali ke idle hanya bila masih terlihat dan canIdle()
 *  - video gagal (autoplay ditolak / WebGL / codec) -> gambar diam yang sesuai
 */
export function useMascot({ id, clips, root, canIdle = () => true, nearMargin = "600px" }: Opts) {
    const vids = useRef<Partial<Record<Clip, HTMLVideoElement | null>>>({});
    const active = useRef<Clip>("idle");
    const userClip = useRef(false);
    const visible = useRef(false);
    const stillTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const canIdleRef = useRef(canIdle);
    canIdleRef.current = canIdle;

    const [mode, setMode] = useState<"video" | "still" | null>(null);
    const [shown, setShown] = useState<Clip>("idle");
    const [near, setNear] = useState(false);
    const modeRef = useRef(mode);
    modeRef.current = mode;

    // diam -> video saat giliran antrean GPU tiba; slot dilepas saat klip mulai berjalan / gagal
    const release = useRef<(() => void) | null>(null);
    useEffect(() => {
        if (isStaticMode() || !canPlayMascot()) return void setMode("still");
        const u = UPGRADE[id] ?? { prio: 3, quiet: 500, maxWait: Infinity };
        const r = queueGpuWork({ ...u, hold: 1500, start: () => setMode("video") });
        release.current = r;
        return r;
    }, [id]);

    const allowed = (c: Clip) => c !== "idle" || canIdleRef.current();

    const start = useCallback((c: Clip) => {
        const v = vids.current[c];
        if (!v || !isOwner(id) || !allowed(c)) return;
        v.play().catch((e: DOMException) => {
            // AbortError = play() disela pause() (normal saat berganti klip)
            if (e?.name === "NotAllowedError" || e?.name === "NotSupportedError") setMode("still");
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    // koordinator: resume/pause klip aktif
    useEffect(() => {
        if (mode !== "video") return;
        return registerPlayer(
            id,
            () => vids.current[active.current]?.pause(),
            () => start(active.current),
        );
    }, [id, mode, start]);

    // visibilitas & pemuatan dekat viewport
    useEffect(() => {
        const el = root.current;
        if (!el || mode !== "video") return;
        const nearIo = new IntersectionObserver(
            ([e]) => {
                if (e.isIntersecting) {
                    setNear(true);
                    nearIo.disconnect();
                }
            },
            { rootMargin: nearMargin },
        );
        const io = new IntersectionObserver(
            ([e]) => {
                const px = e.isIntersecting && e.intersectionRatio >= 0.12 ? e.intersectionRect.height : 0;
                visible.current = px > 0;
                setVisible(id, px);
            },
            { threshold: [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 1] },
        );
        nearIo.observe(el);
        io.observe(el);
        return () => {
            nearIo.disconnect();
            io.disconnect();
        };
    }, [id, mode, root, nearMargin]);

    // idle dimuat saat dekat; klip interaksi menyusul setelah idle siap (hemat kuota)
    useEffect(() => {
        if (mode !== "video" || !near) return;
        const idle = vids.current.idle;
        if (idle && idle.preload !== "auto") {
            idle.preload = "auto";
            idle.load();
        }
        start(active.current);
        let done = false;
        const warm = () => {
            if (done) return;
            done = true;
            for (const c of clips) {
                const v = vids.current[c];
                if (c !== "idle" && v && v.preload !== "auto") {
                    v.preload = "auto";
                    v.load();
                }
            }
        };
        idle?.addEventListener("canplaythrough", warm, { once: true });
        const t = setTimeout(warm, 4000);
        return () => {
            clearTimeout(t);
            idle?.removeEventListener("canplaythrough", warm);
        };
    }, [mode, near, clips, start]);

    useEffect(
        () => () => {
            if (stillTimer.current) clearTimeout(stillTimer.current);
        },
        [],
    );

    /** putar klip. Kembalikan false bila diabaikan. */
    const play = useCallback(
        (c: Clip, { user = false }: PlayOpts = {}) => {
            if (user) touchPlayer(id);
            if (modeRef.current !== "video") {
                // gambar diam: tukar pose sebentar lalu kembali ke idle
                if (c !== "idle" && shownRef.current === c) return false;
                setShown(c);
                if (stillTimer.current) clearTimeout(stillTimer.current);
                if (c !== "idle") stillTimer.current = setTimeout(() => setShown("idle"), 2600);
                return true;
            }
            const cur = active.current;
            const curV = vids.current[cur];
            const running = cur !== "idle" && !!curV && !curV.paused && !curV.ended;
            if (running && cur === c) return false; // jangan ulang / antre klik yang sama
            if (running && userClip.current && !user) return false; // aksi sengaja > hover otomatis
            for (const k of clips) if (k !== c) vids.current[k]?.pause();
            active.current = c;
            userClip.current = c !== "idle" && user;
            const v = vids.current[c];
            if (!v) return false;
            if (c !== "idle") v.currentTime = 0;
            if (!isOwner(id) && user) touchPlayer(id);
            start(c);
            return true;
        },
        [id, clips, start],
    );
    const shownRef = useRef(shown);
    shownRef.current = shown;

    /** handler onEnded per klip */
    const ended = useCallback(
        (c: Clip) => {
            if (c !== active.current || c === "idle") return; // callback klip lama
            userClip.current = false;
            active.current = "idle";
            for (const k of clips) if (k !== "idle") vids.current[k]?.pause();
            if (visible.current) start("idle");
            else setShown("idle");
        },
        [clips, start],
    );

    /** handler onPlaying per klip: tampilkan lapisan yang benar-benar berjalan */
    const playing = useCallback((c: Clip) => {
        release.current?.();
        if (c === active.current) setShown(c);
    }, []);

    /** hentikan klip yang berjalan (mis. foto dibalik); klip aksi dibatalkan, kembali ke idle (diam) */
    const stop = useCallback(() => {
        vids.current[active.current]?.pause();
        if (active.current !== "idle") {
            active.current = "idle";
            userClip.current = false;
            setShown("idle");
        }
    }, []);

    /** lanjutkan idle bila diizinkan (mis. foto kembali ke depan) */
    const resume = useCallback(() => {
        if (active.current !== "idle") {
            vids.current[active.current]?.pause();
            active.current = "idle";
            userClip.current = false;
        }
        start("idle");
    }, [start]);

    const videoRef = useCallback(
        (c: Clip) => (el: HTMLVideoElement | null) => {
            vids.current[c] = el;
        },
        [],
    );

    const fail = useCallback(() => {
        release.current?.();
        setMode("still");
    }, []);

    return { mode, shown, near, play, ended, playing, stop, resume, videoRef, fail };
}
