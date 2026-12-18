"use client";
import { useEffect, useState } from "react";
import { MOTION_EVENT, isMotionPaused } from "@/lib/mascot";
import { isStaticMode } from "@/lib/media";

/**
 * Preferensi gerak halaman (keputusan pemilik situs: OS prefers-reduced-motion diabaikan).
 *  still  = mode statis ?motion=reduced  -> tanpa WebGL/physics, perubahan state instan
 *  paused = "Jeda animasi" (tersimpan)   -> animasi nonesensial berhenti, state tetap bisa diubah
 * Nilai awal false di server & render pertama (tanpa hydration mismatch), lalu diisi setelah mount.
 */
export function useMotionPrefs() {
    const [still, setStill] = useState(false);
    const [paused, setPaused] = useState(false);
    useEffect(() => {
        setStill(isStaticMode());
        setPaused(isMotionPaused());
        const on = (e: Event) => setPaused((e as CustomEvent<boolean>).detail);
        window.addEventListener(MOTION_EVENT, on);
        return () => window.removeEventListener(MOTION_EVENT, on);
    }, []);
    return { still, paused, calm: still || paused };
}
