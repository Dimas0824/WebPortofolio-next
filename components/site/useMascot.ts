"use client";
import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { type Clip, canPlayMascot, isStaticMode } from "@/lib/media";
import { useSceneActivity } from "./useSceneActivity";
import { isOwner, registerPlayer, setVisible, touchPlayer } from "@/lib/mascot";

type Opts = {
    /** id unik di halaman (koordinator) */
    id: "hero" | "contact";
    /** klip yang dipakai avatar ini; "idle" selalu ada dan diputar berulang */
    clips: readonly Clip[];
    /** elemen avatar (untuk visibilitas & pemuatan dekat viewport) */
    root: RefObject<HTMLElement | null>;
};

export type PlayOpts = { user?: boolean };

/**
 * Pemutar avatar bersama untuk Hero dan Kontak.
 *  - satu klip berjalan per avatar, dan satu avatar per halaman (lib/mascot)
 *  - klik berulang tidak diantrekan; aksi sengaja mengalahkan hover otomatis
 *  - callback terlambat (klip lama) diabaikan lewat token
 *  - selesai -> kembali ke idle hanya bila masih terlihat
 *  - video gagal (autoplay ditolak / WebGL / codec) -> gambar diam yang sesuai
 */
export function useMascot({ id, clips, root }: Opts) {
    const vids = useRef<Partial<Record<Clip, HTMLVideoElement | null>>>({});
    const active = useRef<Clip>("idle");
    const userClip = useRef(false);
    const { warm, active: inView, settled } = useSceneActivity(root, id);
    const stillTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [mode, setMode] = useState<"video" | "still" | null>(null);
    const [shown, setShown] = useState<Clip>("idle");
    const modeRef = useRef(mode);
    modeRef.current = mode;

    useEffect(() => {
        if (isStaticMode()) return void setMode("still");
        if (!warm) return;
        if (canPlayMascot()) setMode("video");
        else {
            settled();
            setMode("still");
        }
    }, [warm, settled]);

    const start = useCallback((c: Clip) => {
        const v = vids.current[c];
        if (!v || !isOwner(id)) return;
        v.play().catch((e: DOMException) => {
            // AbortError = play() disela pause() (normal saat berganti klip)
            if (e?.name === "NotAllowedError" || e?.name === "NotSupportedError") setMode("still");
        });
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

    // Hanya unggah frame baru jika avatar terlihat dan halaman sudah berhenti bergulir.
    useEffect(() => {
        if (mode === "video") setVisible(id, inView ? root.current?.clientHeight ?? 0 : 0);
    }, [id, mode, root, inView]);

    // Jangan panggil load() saat menyiapkan klip lain. Itu membatalkan wave yang
    // sudah diminta oleh Kontak ketika idle baru selesai dimuat.
    useEffect(() => {
        if (mode !== "video") return;
        const idle = vids.current.idle;
        if (idle) idle.preload = "auto";
        let done = false;
        const warm = () => {
            if (done) return;
            done = true;
            for (const c of clips) {
                const v = vids.current[c];
                if (c !== active.current && v) v.preload = "auto";
            }
        };
        idle?.addEventListener("canplaythrough", warm, { once: true });
        const t = setTimeout(warm, 4000);
        return () => {
            clearTimeout(t);
            idle?.removeEventListener("canplaythrough", warm);
        };
    }, [mode, clips]);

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
            if (isOwner(id)) start("idle");
            else setShown("idle");
        },
        [clips, id, start],
    );

    /** handler onPlaying per klip: tampilkan lapisan yang benar-benar berjalan */
    const playing = useCallback((c: Clip) => {
        settled();
        if (c === active.current) setShown(c);
    }, [settled]);

    const videoRef = useCallback(
        (c: Clip) => (el: HTMLVideoElement | null) => {
            vids.current[c] = el;
        },
        [],
    );

    const fail = useCallback(() => {
        settled();
        setMode("still");
    }, [settled]);

    return { mode, shown, play, ended, playing, videoRef, fail };
}
