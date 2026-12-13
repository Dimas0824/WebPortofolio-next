"use client";
import { useEffect, useRef, useState } from "react";
import { CHAPTERS, TOTAL, hud } from "@/content/chapters";
import { useChapter } from "@/lib/v2/store";
import { prefersReduced, scrollToId } from "@/lib/v2/motion";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>_#";

/** label "0X / 07 — NAMA" dengan scramble singkat saat chapter berganti */
function useScramble(text: string) {
    const [out, setOut] = useState(text);
    useEffect(() => {
        if (prefersReduced()) {
            setOut(text);
            return;
        }
        let f = 0;
        const frames = 14;
        const id = window.setInterval(() => {
            f++;
            const reveal = Math.floor((f / frames) * text.length);
            setOut(
                Array.from(text)
                    .map((c, i) => (i < reveal || c === " " ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0]))
                    .join(""),
            );
            if (f >= frames) {
                window.clearInterval(id);
                setOut(text);
            }
        }, 28);
        return () => window.clearInterval(id);
    }, [text]);
    return out;
}

/** HUD tetap: ID kiri, chapter kanan, progress coral→sun di bawah, "Lewati ↓" selama 01–02. */
export default function StoryHUD() {
    const i = useChapter();
    const c = CHAPTERS[i];
    const label = useScramble(`${c.n} / ${TOTAL} — ${c.hud}`);
    const bar = useRef<HTMLDivElement>(null);
    useEffect(() => {
        let raf = 0;
        const upd = () => {
            raf = 0;
            const max = document.documentElement.scrollHeight - window.innerHeight;
            if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
        };
        const on = () => {
            if (!raf) raf = requestAnimationFrame(upd);
        };
        upd();
        window.addEventListener("scroll", on, { passive: true });
        window.addEventListener("resize", on);
        return () => {
            window.removeEventListener("scroll", on);
            window.removeEventListener("resize", on);
            cancelAnimationFrame(raf);
        };
    }, []);
    return (
        <>
            <div className="v2-hud pointer-events-none fixed inset-x-0 top-[78px] z-40 mx-auto flex max-w-[1180px] items-start justify-between px-4 font-v2-mono text-[10px] uppercase tracking-[.2em] md:top-[92px] md:px-6">
                <p className="hidden text-v2-muted md:block">
                    {hud.id} · <span className="text-emerald-300">{hud.status}</span>
                </p>
                <p className="ml-auto text-v2-sun" aria-live="polite" aria-atomic="true">
                    <span className="sr-only">Bagian </span>
                    {label}
                </p>
            </div>
            <button
                type="button"
                onClick={() => scrollToId("works")}
                className={`v2-skip-story fixed left-4 top-[70px] z-40 md:bottom-6 md:left-auto md:right-6 md:top-auto rounded-full border border-v2-hairline bg-v2-canvas/80 px-4 py-2 font-v2-mono text-[10px] uppercase tracking-[.2em] text-v2-ink backdrop-blur-md transition-all duration-300 hover:border-v2-coral hover:text-v2-coral ${
                    i <= 1 ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
                }`}
                tabIndex={i <= 1 ? 0 : -1}
                aria-hidden={i > 1}
            >
                {hud.skip.id}
            </button>
            <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 h-[3px] bg-v2-ink/5" aria-hidden="true">
                <div ref={bar} className="h-full origin-left bg-gradient-to-r from-v2-coral to-v2-sun" style={{ transform: "scaleX(0)" }} />
            </div>
        </>
    );
}
