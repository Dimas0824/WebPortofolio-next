"use client";
import { LazyMotion, m } from "framer-motion";
import { loadFeatures, useMotionOff } from "@/lib/v2/framer";
import { useState } from "react";

/**
 * Kartu yang BENAR-BENAR terbalik. Dua lapis rotasi supaya satu elemen = satu library:
 *  .flip-outer  → GSAP (scroll: pertanyaan → keputusan)
 *  .flip-inner  → framer-motion (hover/fokus/tap: balik lagi)
 * Depan = pertanyaan di atas kertas blueprint (sama dengan mesh 3D di jembatan → crossfade mulus),
 * belakang = keputusan nyata. Tanpa JS: kedua sisi dibuka bertumpuk (lihat html:not([data-js]) di CSS).
 */
export default function FlipCard({
    i,
    q,
    a,
    ctx,
    frontLabel,
    backLabel,
}: {
    i: number;
    q: string;
    a: string;
    ctx: string;
    frontLabel: string;
    backLabel: string;
}) {
    const [turned, setTurned] = useState(false);
    const reduce = useMotionOff();
    const n = String(i + 1).padStart(2, "0");
    return (
        <div className="flipcard" data-card={i}>
            <div className="flip-outer" data-flip-outer>
                <LazyMotion features={loadFeatures} strict>
                    <m.button
                        type="button"
                        className="flip-inner"
                        data-cursor="balik"
                        aria-pressed={turned}
                        onPointerEnter={(e) => e.pointerType === "mouse" && setTurned(true)}
                        onPointerLeave={(e) => e.pointerType === "mouse" && setTurned(false)}
                        onClick={(e) => e.detail === 0 || matchMedia("(pointer: coarse)").matches ? setTurned((v) => !v) : undefined}
                        initial={false}
                        animate={{ rotateY: turned ? 180 : 0 }}
                        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 150, damping: 19, mass: 0.9 }}
                    >
                        <span className="flip-face flip-front">
                            <span className="flex items-center justify-between font-v2-mono text-[10px] uppercase tracking-[.2em] text-v2-sun">
                                <span>{frontLabel}</span>
                                <span className="text-v2-ink/50">{n}</span>
                            </span>
                            <span className="mt-auto block font-v2-display text-[1.45rem] font-bold uppercase leading-[1.02] text-v2-ink md:text-[1.6rem]">{q}</span>
                            <span className="mt-3 block font-v2-mono text-[10px] uppercase tracking-[.16em] text-v2-muted" aria-hidden="true">
                                ↻ balik
                            </span>
                        </span>
                        <span className="flip-face flip-back">
                            <span className="flex items-center justify-between font-v2-mono text-[10px] uppercase tracking-[.2em] text-v2-canvas/70">
                                <span>{backLabel}</span>
                                <span>{n}</span>
                            </span>
                            <span className="mt-auto block font-v2-display text-[1.35rem] font-black uppercase leading-[1.02] text-v2-canvas md:text-[1.5rem]">{a}</span>
                            <span className="mt-3 block text-[12.5px] leading-snug text-v2-canvas/75">{ctx}</span>
                        </span>
                    </m.button>
                </LazyMotion>
            </div>
        </div>
    );
}
