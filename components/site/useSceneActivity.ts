"use client";
import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { queueGpuWork } from "@/lib/gpuQueue";
import { isStaticMode } from "@/lib/media";

/** Muat sekali setelah objek terlihat dan scroll berhenti. Pertahankan frame terakhir saat bergulir. */
export function useSceneActivity(ref: RefObject<HTMLElement | null>, kind: "hero" | "contact" | "lanyard" = "lanyard") {
    const [warm, setWarm] = useState(false);
    const [active, setActive] = useState(false);
    const release = useRef<(() => void) | null>(null);
    const settled = useCallback(() => {
        release.current?.();
        release.current = null;
    }, []);

    useEffect(() => {
        const el = ref.current;
        if (!el || isStaticMode()) return;
        let started = false;
        let visible = false;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const update = () => {
            clearTimeout(timer);
            settled();
            setActive(false);
            if (!visible || document.hidden) return;
            timer = setTimeout(() => {
                setActive(true);
                if (started) return;
                release.current = queueGpuWork({
                    prio: kind === "hero" ? 0 : kind === "contact" ? 1 : 2,
                    quiet: 140,
                    maxWait: Infinity,
                    hold: kind === "lanyard" ? 6000 : 1500,
                    start: () => {
                        started = true;
                        setWarm(true);
                    },
                });
            }, 160);
        };
        const io = new IntersectionObserver(
            (entries) => {
                visible = entries[entries.length - 1].intersectionRatio >= 0.12;
                if (visible) window.addEventListener("scroll", update, { passive: true });
                else window.removeEventListener("scroll", update);
                update();
            },
            { threshold: 0.12 },
        );
        io.observe(el);
        document.addEventListener("visibilitychange", update);
        return () => {
            clearTimeout(timer);
            settled();
            io.disconnect();
            window.removeEventListener("scroll", update);
            document.removeEventListener("visibilitychange", update);
        };
    }, [ref, kind, settled]);

    return { warm, active, settled };
}
