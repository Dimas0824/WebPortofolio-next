"use client";
import { LazyMotion, m } from "framer-motion";
import { loadFeatures, useMotionOff } from "@/lib/v2/framer";
import { useState } from "react";
import { DIMAS_VB, Glyph, LAYOUT, ORDER, GLYPHS } from "../HeroWordmark";

/**
 * Satu-satunya efek walikan di Scene 1: hover DIMAS → tiap huruf berbalik (flip 3D, stagger) sambil
 * pindah ke slot cerminnya → SAMID. Mouse keluar → kembali. Touch: tap untuk toggle.
 * Reduced-motion: teks langsung berganti tanpa animasi. SSR/no-JS = DIMAS statis (posisi identik).
 */
export default function WalikWordmark({ className = "" }: { className?: string }) {
    const [walik, setWalik] = useState(false);
    const reduce = useMotionOff();
    const pos = LAYOUT[walik ? "SAMID" : "DIMAS"];
    return (
        <LazyMotion features={loadFeatures} strict>
            <span
                className={`relative block h-full cursor-default [perspective:900px] ${className}`}
                style={{ aspectRatio: `${DIMAS_VB} / 200` }}
                onPointerEnter={(e) => e.pointerType === "mouse" && setWalik(true)}
                onPointerLeave={(e) => e.pointerType === "mouse" && setWalik(false)}
                onClick={() => setWalik((v) => !v)}
                data-walik={walik ? "SAMID" : "DIMAS"}
                data-cursor={walik ? "DIMAS" : "SAMID?"}
            >
                {ORDER.map((k, i) => (
                    <m.span
                        key={k}
                        className="absolute top-0 block h-full [transform-style:preserve-3d]"
                        style={{ width: `${(GLYPHS[k].w / DIMAS_VB) * 100}%` }}
                        initial={false}
                        animate={{ left: `${(pos[k] / DIMAS_VB) * 100}%`, rotateY: walik ? 360 : 0 }}
                        transition={
                            reduce
                                ? { duration: 0 }
                                : { duration: 0.75, delay: (walik ? i : ORDER.length - 1 - i) * 0.07, ease: [0.65, 0, 0.35, 1] }
                        }
                    >
                        <Glyph k={k} />
                    </m.span>
                ))}
            </span>
        </LazyMotion>
    );
}
