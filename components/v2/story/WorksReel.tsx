"use client";
import { AnimatePresence, LazyMotion, m, type Variants } from "framer-motion";
import { loadFeatures, useMotionOff } from "@/lib/v2/framer";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { StoryWork } from "@/lib/v2/data";
import type { WorkGroup } from "@/content/types";

type Group = { key: WorkGroup; label: string; works: StoryWork[] };
type Labels = { problem: string; did: string; repo: string; scrollHint: string };

/**
 * Reel horizontal lama (wheel vertikal → horizontal, tombol panah, keyboard) + tab kelompok masalah.
 * Ganti kelompok → kartu keluar dengan FLIP (tema dibalik), kartu baru masuk dari sisi sebaliknya.
 * data-lenis-prevent-wheel: Lenis tidak ikut mengolah wheel di atas reel.
 */
export default function WorksReel({ groups, labels }: { groups: Group[]; labels: Labels }) {
    const [gi, setGi] = useState(0);
    const reduce = useMotionOff();
    const ref = useRef<HTMLDivElement>(null);
    const g = groups[gi];

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const onWheel = (e: WheelEvent) => {
            if (!(e.target instanceof Element) || !e.target.closest(".v2-scard")) return;
            if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
            const atStart = el.scrollLeft <= 1;
            const atEnd = el.scrollLeft >= el.scrollWidth - el.clientWidth - 1;
            if ((e.deltaY < 0 && atStart) || (e.deltaY > 0 && atEnd)) return;
            e.preventDefault();
            el.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientWidth : 1);
        };
        el.addEventListener("wheel", onWheel, { passive: false });
        return () => el.removeEventListener("wheel", onWheel);
    }, []);
    useEffect(() => {
        ref.current?.scrollTo({ left: 0 });
    }, [gi]);

    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        ref.current?.scrollBy({ left: (e.key === "ArrowRight" ? 1 : -1) * ref.current.clientWidth * 0.8, behavior: "smooth" });
    };
    const step = (dir: 1 | -1) => {
        const el = ref.current;
        if (!el) return;
        const card = el.querySelector<HTMLElement>(".v2-scard");
        el.scrollBy({ left: dir * (card ? card.offsetWidth + 20 : el.clientWidth * 0.8), behavior: "smooth" });
    };
    const onTabKey = (e: React.KeyboardEvent, i: number) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        const n = (i + (e.key === "ArrowRight" ? 1 : -1) + groups.length) % groups.length;
        setGi(n);
        document.getElementById(`works-tab-${groups[n].key}`)?.focus();
    };

    const card: Variants = {
        hidden: { opacity: 0, rotateY: -80, x: 30 },
        show: (i: number) => ({ opacity: 1, rotateY: 0, x: 0, transition: { delay: i * 0.07, duration: 0.55, ease: [0.22, 1, 0.36, 1] } }),
        exit: (i: number) => ({ opacity: 0, rotateY: 90, x: -20, transition: { delay: i * 0.05, duration: 0.32, ease: [0.55, 0, 1, 0.45] } }),
    };
    const arrow =
        "absolute top-1/2 z-30 hidden -translate-y-1/2 place-items-center rounded-full border border-v2-hairline bg-v2-raised p-3 text-v2-ink shadow-lg transition-transform hover:scale-110 md:grid";

    return (
        <LazyMotion features={loadFeatures} strict>
            <div className="mx-auto mb-6 flex max-w-[1180px] flex-wrap items-end justify-between gap-4 px-4 md:px-6">
                <div role="tablist" aria-label="Kelompok masalah" className="flex flex-wrap gap-2">
                    {groups.map((x, i) => (
                        <button
                            key={x.key}
                            id={`works-tab-${x.key}`}
                            role="tab"
                            type="button"
                            aria-selected={i === gi}
                            aria-controls="works-panel"
                            tabIndex={i === gi ? 0 : -1}
                            onClick={() => setGi(i)}
                            onKeyDown={(e) => onTabKey(e, i)}
                            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 font-v2-mono text-[11px] uppercase tracking-[.14em] transition-colors ${
                                i === gi ? "border-v2-coral bg-v2-coral text-v2-canvas" : "border-v2-hairline text-v2-muted hover:border-v2-ink/40 hover:text-v2-ink"
                            }`}
                        >
                            {x.label} <span className="opacity-60">{x.works.length}</span>
                        </button>
                    ))}
                </div>
                <p className="hidden font-v2-mono text-[10px] uppercase tracking-[.2em] text-v2-muted md:block" aria-hidden="true">
                    {labels.scrollHint}
                </p>
            </div>
            <div className="relative">
                <div
                    ref={ref}
                    id="works-panel"
                    role="tabpanel"
                    aria-labelledby={`works-tab-${g.key}`}
                    tabIndex={0}
                    onKeyDown={onKeyDown}
                    data-lenis-prevent-wheel
                    className="v2-reel mx-auto -my-10 flex max-w-[1180px] gap-5 overflow-x-auto px-4 py-10 outline-none [perspective:1400px] snap-x snap-proximity md:px-14"
                >
                    <AnimatePresence mode="wait" initial={false}>
                        <m.div key={g.key} className="flex gap-5" initial="hidden" animate="show" exit="exit">
                            {g.works.map((w, i) => (
                                <m.a
                                    key={w.title}
                                    custom={i}
                                    variants={reduce ? undefined : card}
                                    href={w.link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    draggable={false}
                                    data-cursor="buka" data-tilt="" className="v2-scard group flex min-h-[340px] w-[82vw] shrink-0 snap-center select-none flex-col rounded-[22px] border border-v2-hairline bg-v2-raised p-5 no-underline sm:w-[360px] md:w-[calc((min(100vw,1180px)-7rem-2.5rem)/3)] md:p-6"
                                >
                                    <span className="flex items-start justify-between gap-2">
                                        <span className="font-v2-mono text-[11px] leading-tight">
                                            <span className="text-v2-sun">{String(i + 1).padStart(2, "0")}</span>{" "}
                                            <span className="uppercase text-v2-muted">/ {g.label}</span>
                                        </span>
                                        <span className="grid aspect-square w-8 shrink-0 place-items-center rounded-lg border border-v2-hairline font-v2-mono text-xs text-v2-muted transition-colors group-hover:border-v2-coral group-hover:text-v2-coral" aria-hidden>
                                            ↗
                                        </span>
                                    </span>
                                    <h3 className="mt-3 font-v2-display text-[1.5rem] font-bold uppercase leading-[.95] text-v2-ink">{w.title}</h3>
                                    <span className="mt-4 block font-v2-mono text-[10px] uppercase tracking-[.2em] text-v2-coral">{labels.problem}</span>
                                    <span className="mt-1.5 block text-[15px] font-semibold leading-snug text-v2-ink">{w.problem}</span>
                                    <span className="mt-4 block font-v2-mono text-[10px] uppercase tracking-[.2em] text-v2-sun">{labels.did}</span>
                                    <span className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-v2-muted">{w.did}</span>
                                    <span className="mt-auto flex flex-wrap gap-1.5 pt-4">
                                        {w.tech.slice(0, 3).map((t) => (
                                            <span key={t} className="rounded-full border border-v2-hairline px-2.5 py-1 font-v2-mono text-[10px] uppercase text-v2-muted">
                                                {t}
                                            </span>
                                        ))}
                                    </span>
                                    <span className="mt-4 inline-flex items-center gap-2 font-v2-display text-base font-black uppercase text-v2-coral">
                                        {labels.repo} <span aria-hidden>↗</span>
                                        <span className="sr-only">— {w.title}, tab baru</span>
                                    </span>
                                </m.a>
                            ))}
                        </m.div>
                    </AnimatePresence>
                </div>
                <button type="button" aria-label="Proyek sebelumnya" onClick={() => step(-1)} className={`${arrow} left-3 md:left-4`}>
                    <ChevronLeft />
                </button>
                <button type="button" aria-label="Proyek berikutnya" onClick={() => step(1)} className={`${arrow} right-3 md:right-4`}>
                    <ChevronRight />
                </button>
            </div>
        </LazyMotion>
    );
}
