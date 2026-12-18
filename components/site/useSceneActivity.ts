"use client";
import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { queueGpuWork } from "@/lib/gpuQueue";

/*
 * Dua tahap terpisah:
 *  - warm   : scene disiapkan di luar layar (unduh, tekstur, konteks WebGL, shader, frame pertama, physics mengendap)
 *             lewat antrean GPU bersama (lib/gpuQueue): setelah halaman dimuat, saat scroll diam, sesudah video
 *             maskot. Bukan saat seksi didekati: di tengah/selepas scroll GPU sibuk me-raster konten baru dan
 *             membuat konteks WebGL bisa memblok main thread 300–850 ms (saat senggang ±7 ms).
 *  - active : terlihat, tab aktif, dan halaman tidak sedang bergulir -> render/physics berjalan.
 */

/** Seksi sudah sedekat ini: jangan menunggu scroll diam selamanya, terima jeda kecil daripada kartu 2D. */
const URGENT = "100% 0px";

export function useSceneActivity(ref: RefObject<HTMLElement | null>) {
    const [warm, setWarm] = useState(false);
    const [active, setActive] = useState(false);
    const release = useRef<(() => void) | null>(null);

    // tahap 1: ambil giliran di antrean GPU
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        let near = false;
        const io = new IntersectionObserver(([e]) => (near = e.isIntersecting), { rootMargin: URGENT });
        io.observe(el);
        const r = queueGpuWork({ prio: 3, quiet: 700, maxWait: Infinity, urgent: () => near, hold: 6000, start: () => setWarm(true) });
        release.current = r;
        return () => {
            io.disconnect();
            r();
        };
    }, [ref]);

    // tahap 2: terlihat & scroll diam -> jalan
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        let visible = false;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const update = () => {
            clearTimeout(timer);
            setActive(false);
            if (!visible || document.hidden) return;
            timer = setTimeout(() => setActive(true), 160);
        };
        const io = new IntersectionObserver(
            (entries) => {
                visible = entries[entries.length - 1].intersectionRatio >= 0.1;
                if (visible) window.addEventListener("scroll", update, { passive: true });
                else window.removeEventListener("scroll", update);
                update();
            },
            { threshold: 0.1 },
        );
        io.observe(el);
        document.addEventListener("visibilitychange", update);
        return () => {
            clearTimeout(timer);
            io.disconnect();
            window.removeEventListener("scroll", update);
            document.removeEventListener("visibilitychange", update);
        };
    }, [ref]);

    /** Panggil saat scene siap (frame pertama tergambar) atau gagal -> giliran scene berikutnya. */
    const settled = useCallback(() => {
        release.current?.();
        release.current = null;
    }, []);

    return { warm, active, settled };
}
