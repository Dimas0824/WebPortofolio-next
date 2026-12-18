"use client";
import gsap from "gsap";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { TechGroup } from "@/content/types";
import { brandOf } from "@/lib/brand-icons";
import { FILTER_EVENT, type FilterDetail, TECH, TECH_SELECT_EVENT, worksUsing } from "@/lib/data";
import CircuitOverlay, { type CircuitHandle } from "./CircuitOverlay";
import Split from "./Split";
import TechMacropad from "./TechMacropad";
import { ArrowNE, ArrowRight, Dot } from "./ui";
import { useMotionPrefs } from "./useMotionPrefs";

const openArchive = (detail: FilterDetail) => window.dispatchEvent(new CustomEvent<FilterDetail>(FILTER_EVENT, { detail }));

const PAGE = 4;
const SEQ = [0, 1, 2, 3];

/**
 * Teknologi: satu state untuk kategori, grup tombol, tombol terpilih, dan karya terkait.
 * Menekan tombol hanya memilih (halaman tidak pindah); hanya tautan yang memindahkan halaman.
 */
export default function Tech() {
    const { calm } = useMotionPrefs();
    const [cat, setCat] = useState<TechGroup>("web");
    const [page, setPage] = useState(0);
    const [sel, setSel] = useState<number | null>(null);
    const [party, setParty] = useState(false);
    const [coarse, setCoarse] = useState(false);
    const [padRev, setPadRev] = useState(0);
    const padsMoved = useCallback(() => setPadRev((n) => n + 1), []);
    const history = useRef<number[]>([]);
    const partyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const root = useRef<HTMLDivElement>(null);
    const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
    const startRef = useRef<HTMLElement | null>(null);
    const pads = useRef<(HTMLElement | null)[]>([]);
    const port = useRef<HTMLElement | null>(null);
    const keyRefs = useRef<(HTMLElement | null)[]>([]);
    const circuit = useRef<CircuitHandle | null>(null);
    const firstRender = useRef(true);

    const active = TECH.find((t) => t.id === cat)!;
    const pages = Math.max(1, Math.ceil(active.keys.length / PAGE));
    const keys = useMemo(
        () =>
            active.keys.slice(page * PAGE, page * PAGE + PAGE).map((k) => {
                const icon = brandOf(k);
                return { icon, count: worksUsing(icon.label).length };
            }),
        [active, page],
    );
    const picked = sel !== null ? keys[sel] : null;
    const results = useMemo(() => (picked ? worksUsing(picked.icon.label) : []), [picked]);

    // titik awal jalur: panah tab aktif (lebar) atau tab itu sendiri (sempit); diset sebelum overlay mengukur
    useLayoutEffect(() => {
        const tab = tabRefs.current[cat];
        startRef.current = innerWidth >= 1024 ? (tab?.querySelector<HTMLElement>("[data-arrow]") ?? tab ?? null) : (tab ?? null);
    });

    useEffect(() => {
        setCoarse(matchMedia("(hover: none) and (pointer: coarse)").matches);
        return () => void (partyTimer.current && clearTimeout(partyTimer.current));
    }, []);

    const choose = (id: TechGroup) => {
        if (id === cat) return;
        setCat(id);
        setPage(0);
        setSel(null);
        history.current = [];
    };

    // dari arsip proyek: "Kembali ke Teknologi" memilih kategori asal
    const chooseRef = useRef(choose);
    chooseRef.current = choose;
    useEffect(() => {
        const on = (e: Event) => chooseRef.current((e as CustomEvent<TechGroup>).detail);
        window.addEventListener(TECH_SELECT_EVENT, on);
        return () => window.removeEventListener(TECH_SELECT_EVENT, on);
    }, []);

    // ganti kategori/grup: keycap baru turun sekali + satu pulsa dari kategori ke pad
    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        // keycap DOM saja; keycap 3D dianimasikan oleh scene-nya sendiri
        const faces = keyRefs.current.map((k) => k?.querySelector(".mp-key-face")).filter((f): f is Element => !!f);
        if (!calm && faces.length) {
            gsap.killTweensOf(faces);
            gsap.fromTo(faces, { y: -16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.36, ease: "back.out(1.6)", stagger: 0.04, clearProps: "transform,opacity,visibility" });
        }
        const t = setTimeout(() => circuit.current?.pulse(), 60);
        return () => clearTimeout(t);
    }, [cat, page, calm]);

    const select = (i: number) => {
        setSel(i);
        circuit.current?.pulse(i);
        // easter egg: 1-2-3-4 berurutan dalam satu kategori -> semua LED menyala sekali
        history.current = [...history.current, i].slice(-4);
        if (history.current.length === 4 && history.current.every((v, k) => v === SEQ[k])) {
            history.current = [];
            setParty(true);
            if (partyTimer.current) clearTimeout(partyTimer.current);
            partyTimer.current = setTimeout(() => setParty(false), 900);
        }
    };

    const catIndex = TECH.findIndex((t) => t.id === cat);
    const first = results[0];

    return (
        <section id="teknologi" aria-labelledby="teknologi-title" className="relative py-20 md:py-28">
            <div ref={root} className="wrap relative grid items-center gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
                <CircuitOverlay
                    root={root}
                    start={startRef}
                    pads={pads}
                    port={port}
                    lit={sel}
                    all={party}
                    label={`${String(catIndex + 1).padStart(2, "0")} / ${active.label.toUpperCase()}`}
                    calm={calm}
                    measureKey={`${cat}-${page}-${keys.length}-${padRev}`}
                    handle={circuit}
                />
                <div className="relative z-10">
                    <h2 id="teknologi-title" className="display h-section text-ivory">
                        <Split text="Teknologi">
                            <Dot />
                        </Split>
                    </h2>
                    <div role="tablist" aria-label="Kategori teknologi" className="mt-8 grid max-w-[30rem] grid-cols-2 gap-x-5 lg:mt-12 lg:grid-cols-1">
                        {TECH.map((t, i) => {
                            const on = t.id === cat;
                            return (
                                <button
                                    key={t.id}
                                    ref={(el) => {
                                        tabRefs.current[t.id] = el;
                                    }}
                                    role="tab"
                                    id={`tab-${t.id}`}
                                    aria-selected={on}
                                    aria-controls="tech-panel"
                                    tabIndex={on ? 0 : -1}
                                    onClick={() => choose(t.id)}
                                    onKeyDown={(e) => {
                                        const n = TECH.length;
                                        const map: Record<string, number> = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: n - 1 };
                                        if (!(e.key in map)) return;
                                        e.preventDefault();
                                        const next = TECH[(map[e.key] + n) % n];
                                        choose(next.id);
                                        tabRefs.current[next.id]?.focus();
                                    }}
                                    className={`group flex min-h-11 w-full items-center justify-between border-b border-hairline py-2.5 text-left text-[clamp(1.35rem,2.9vw,2.6rem)] font-extrabold leading-[1.1] tracking-tight transition-colors lg:py-3.5 ${
                                        on ? "text-orange" : "text-ivory hover:text-orange"
                                    }`}
                                >
                                    <span className={`flex items-center gap-2 transition-transform duration-500 ease-out-expo lg:gap-4 ${on ? "translate-x-0" : "group-hover:translate-x-2"}`}>
                                        {t.label}
                                        {on && (
                                            <span aria-hidden className="pad-lights grid shrink-0 grid-cols-2 gap-[3px]">
                                                {keys.map((key, slot) => (
                                                    <span key={key.icon.label} data-lit={party || sel === slot} />
                                                ))}
                                            </span>
                                        )}
                                    </span>
                                    <span
                                        data-arrow
                                        aria-hidden
                                        className={`hidden text-[0.7em] transition-all duration-500 ease-spring lg:inline-block ${on ? "translate-x-0 opacity-100" : "-translate-x-4 opacity-0"}`}
                                    >
                                        <ArrowRight />
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div id="tech-panel" role="tabpanel" aria-labelledby={`tab-${cat}`} className="relative z-10 flex flex-col items-center pt-6 lg:pt-0">
                    <TechMacropad keys={keys} groupLabel={active.label} selected={sel} party={party} calm={calm} onSelect={select} pads={pads} port={port} keyRefs={keyRefs} onPadsMoved={padsMoved} />

                    {pages > 1 && (
                        <div className="mt-6 flex items-center gap-4 text-[0.95rem] font-bold text-ivory">
                            <button type="button" disabled={page === 0} onClick={() => (setPage((p) => p - 1), setSel(null))} className="min-h-11 px-2 disabled:opacity-40">
                                ‹ Grup sebelumnya
                            </button>
                            <span className="text-muted">
                                {page + 1}/{pages}
                            </span>
                            <button type="button" disabled={page >= pages - 1} onClick={() => (setPage((p) => p + 1), setSel(null))} className="min-h-11 px-2 disabled:opacity-40">
                                Grup berikutnya ›
                            </button>
                        </div>
                    )}

                    {/* hasil ringkas: hanya relasi yang benar-benar ada di data proyek */}
                    <div aria-live="polite" className="mt-8 flex min-h-[3.25rem] flex-wrap items-center justify-center gap-x-5 gap-y-1 text-center text-[clamp(1.05rem,1.5vw,1.45rem)] font-bold text-ivory">
                        {!picked ? (
                            <p className="text-[0.95rem] font-semibold text-muted">{coarse ? "Ketuk salah satu tombol." : "Tekan salah satu tombol, atau angka 1–4."}</p>
                        ) : first ? (
                            <>
                                <span className="inline-flex items-center gap-4">
                                    {picked.icon.label}
                                    <ArrowRight className="text-orange" />
                                    <a href={first.link} target="_blank" rel="noopener noreferrer" className="group inline-flex min-h-11 items-center gap-1.5 hover:text-orange">
                                        {first.short} <ArrowNE />
                                        <span className="sr-only">(repositori, tab baru)</span>
                                    </a>
                                </span>
                                {results.length > 1 && (
                                    <button type="button" onClick={() => openArchive({ tech: picked.icon.label, from: cat })} className="min-h-11 text-[0.92rem] font-bold text-muted underline-offset-4 hover:text-orange hover:underline">
                                        +{results.length - 1} lainnya · lihat {results.length} proyek {picked.icon.label}
                                    </button>
                                )}
                            </>
                        ) : (
                            <p>
                                {picked.icon.label} <ArrowRight className="mx-2 text-orange" />
                                <span className="text-muted">belum ada proyek publik</span>
                            </p>
                        )}
                    </div>
                    <button type="button" onClick={() => openArchive({ group: cat, from: cat })} className="link-u mt-3 text-[clamp(1rem,1.2vw,1.15rem)] text-ivory">
                        Lihat proyek {active.noun} <ArrowNE />
                    </button>
                </div>
            </div>
        </section>
    );
}
