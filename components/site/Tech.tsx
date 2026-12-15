"use client";
import gsap from "gsap";
import { useEffect, useMemo, useRef, useState } from "react";
import projectsData from "@/content/projects";
import type { TechGroup } from "@/content/types";
import { BRAND } from "@/lib/brand-icons";
import { FILTER_EVENT, type FilterDetail, TECH, TECH_SELECT_EVENT, usesTech } from "@/lib/data";
import { isStaticMode } from "@/lib/media";
import Split from "./Split";
import { ArrowRight, ArrowUp, Dot } from "./ui";

const openArchive = (detail: FilterDetail) => window.dispatchEvent(new CustomEvent<FilterDetail>(FILTER_EVENT, { detail }));

const ROT = ["-7deg", "6deg", "5deg", "-4deg"];
const OFFSET = ["translate(0%,0%)", "translate(8%,10%)", "translate(-4%,-2%)", "translate(4%,6%)"];

/** SQL Server tidak tersedia di simple-icons -> glyph basis data generik */
const SQLSERVER = {
    label: "SQL Server",
    hex: "#CC2927",
    path: "M12 2C7 2 3.5 3.6 3.5 5.5v13C3.5 20.4 7 22 12 22s8.5-1.6 8.5-3.5v-13C20.5 3.6 17 2 12 2Zm0 2c4.1 0 6.5 1.2 6.5 1.5S16.1 7 12 7 5.5 5.8 5.5 5.5 7.9 4 12 4Zm6.5 14.5c0 .3-2.4 1.5-6.5 1.5s-6.5-1.2-6.5-1.5v-2.9c1.5.8 3.9 1.4 6.5 1.4s5-.6 6.5-1.4v2.9Zm0-5c0 .3-2.4 1.5-6.5 1.5s-6.5-1.2-6.5-1.5v-2.9C7 11.4 9.4 12 12 12s5-.6 6.5-1.4v2.9Z",
};

export default function Tech() {
    const [cat, setCat] = useState<TechGroup>("web");
    const [shown, setShown] = useState<TechGroup>("web");
    const keys = useRef<(HTMLDivElement | null)[]>([]);
    const busy = useRef<gsap.core.Tween | null>(null);
    const first = useRef(true);
    const active = TECH.find((t) => t.id === cat)!;
    const visible = TECH.find((t) => t.id === shown)!;

    // tuts lama ditekan tenggelam -> isi berganti -> tuts baru jatuh & memantul
    const choose = (id: TechGroup) => {
        if (id === cat) return;
        setCat(id);
        const els = keys.current.filter(Boolean);
        if (isStaticMode() || !els.length) {
            setShown(id);
            return;
        }
        busy.current?.kill();
        busy.current = gsap.to(els, {
            y: 30,
            rotationX: -40,
            autoAlpha: 0,
            duration: 0.22,
            ease: "power2.in",
            stagger: 0.05,
            onComplete: () => setShown(id),
        });
    };

    // dari arsip proyek: "Kembali ke Teknologi" memilih kategori asal
    const chooseRef = useRef(choose);
    chooseRef.current = choose;
    useEffect(() => {
        const on = (e: Event) => chooseRef.current((e as CustomEvent<TechGroup>).detail);
        window.addEventListener(TECH_SELECT_EVENT, on);
        return () => window.removeEventListener(TECH_SELECT_EVENT, on);
    }, []);

    // jumlah proyek per teknologi (sumber data sama dengan arsip); 0 = keycap hanya label
    const counts = useMemo(() => {
        const m = new Map<string, number>();
        for (const t of TECH)
            for (const k of t.keys) {
                const label = k === "sqlserver" ? SQLSERVER.label : BRAND[k].label;
                m.set(label, projectsData.filter((p) => usesTech(p, label)).length);
            }
        return m;
    }, []);

    useEffect(() => {
        if (first.current) {
            first.current = false;
            return;
        }
        const els = keys.current.filter(Boolean);
        gsap.fromTo(
            els,
            { y: -40, rotationX: 45, autoAlpha: 0 },
            { y: 0, rotationX: 0, autoAlpha: 1, duration: 0.6, ease: "back.out(1.8)", stagger: 0.05, transformPerspective: 700 },
        );
    }, [shown]);

    return (
        <section id="teknologi" aria-labelledby="teknologi-title" className="wrap relative py-20 md:py-28">
            <div className="grid items-center gap-12 md:grid-cols-[1fr_1fr] md:gap-10">
                <div>
                    <div className="relative w-fit">
                        <h2 id="teknologi-title" className="display h-section text-ivory">
                            <Split text="Teknologi">
                                <Dot />
                            </Split>
                        </h2>
                    </div>
                    <div role="tablist" aria-label="Kategori teknologi" aria-orientation="vertical" className="mt-8 max-w-[30rem]">
                        {TECH.map((t, i) => {
                            const on = t.id === cat;
                            return (
                                <button
                                    key={t.id}
                                    role="tab"
                                    id={`tab-${t.id}`}
                                    aria-selected={on}
                                    aria-controls="tech-panel"
                                    tabIndex={on ? 0 : -1}
                                    onClick={() => choose(t.id)}
                                    onKeyDown={(e) => {
                                        const d = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
                                        if (!d) return;
                                        e.preventDefault();
                                        const n = TECH[(i + d + TECH.length) % TECH.length];
                                        choose(n.id);
                                        document.getElementById(`tab-${n.id}`)?.focus();
                                    }}
                                    data-rv
                                    className={`group flex w-full items-center justify-between border-b border-hairline py-3 text-left text-[clamp(1.7rem,2.9vw,2.7rem)] font-extrabold leading-[1.1] tracking-tight transition-colors last:border-b-0 md:py-3.5 ${
                                        on ? "text-orange" : "text-ivory hover:text-orange"
                                    }`}
                                >
                                    <span className={`transition-transform duration-500 ease-out-expo ${on ? "translate-x-0" : "group-hover:translate-x-2"}`}>{t.label}</span>
                                    <span aria-hidden className={`text-[0.7em] transition-all duration-500 ease-spring ${on ? "translate-x-0 opacity-100" : "-translate-x-4 opacity-0"}`}>
                                        <ArrowRight />
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div id="tech-panel" role="tabpanel" aria-labelledby={`tab-${cat}`} className="relative">
                    <ul className="mx-auto grid w-[min(88%,25rem)] grid-cols-2 gap-[8%] p-[5%]" aria-label={`Teknologi ${visible.label}`}>
                        {visible.keys.map((k, i) => {
                            const b = k === "sqlserver" ? SQLSERVER : BRAND[k];
                            const n = counts.get(b.label) ?? 0;
                            const face = (
                                <div className="relative z-10 flex h-full flex-col items-center justify-center gap-[6%] pb-[4%]">
                                    <svg viewBox="0 0 24 24" className="h-[34%] w-[34%]" aria-hidden>
                                        <path d={b.path} fill={b.hex === "#000000" ? "#111" : b.hex} />
                                    </svg>
                                    <span className="text-[clamp(0.8rem,1.25vw,1.1rem)] font-extrabold tracking-tight text-[#1b1d1c]">{b.label}</span>
                                    {n > 0 && (
                                        <span className="text-[clamp(0.62rem,0.8vw,0.75rem)] font-bold text-[#5a5640]">
                                            {n} proyek
                                        </span>
                                    )}
                                </div>
                            );
                            const style = { transform: `rotate(${ROT[i]})`, ["--rot" as string]: `rotate(${ROT[i]})` };
                            return (
                                <li key={i} style={{ transform: OFFSET[i] }}>
                                    <div
                                        ref={(el) => {
                                            keys.current[i] = el;
                                        }}
                                    >
                                        {n > 0 ? (
                                            // hanya bila ada proyek yang benar-benar memakai teknologi ini
                                            <button
                                                type="button"
                                                onClick={() => openArchive({ tech: b.label, from: cat })}
                                                aria-label={`${b.label}: lihat ${n} proyek`}
                                                className="keycap is-link block aspect-square w-full"
                                                style={style}
                                            >
                                                {face}
                                            </button>
                                        ) : (
                                            <div className="keycap aspect-square" style={style}>
                                                {face}
                                            </div>
                                        )}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                    <div className="mt-6 flex justify-center">
                        <button
                            type="button"
                            onClick={() => openArchive({ group: cat, from: cat })}
                            className="link-u text-[clamp(1rem,1.2vw,1.15rem)] text-ivory"
                        >
                            Lihat proyek {active.noun} <ArrowUp />
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
}
