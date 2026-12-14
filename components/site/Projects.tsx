"use client";
import gsap from "gsap";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { TechGroup } from "@/content/types";
import { KINDS, TECH, type Work, kindOf } from "@/lib/data";
import { isStaticMode } from "@/lib/media";
import { lockScroll, scrollToTarget, unlockScroll } from "@/lib/scroll";
import { PreviewArt, themeOf } from "./ProjectPreview";
import Split from "./Split";
import { ArrowNE, ArrowRight, Dot, Glint, IconX } from "./ui";

export const FILTER_EVENT = "proyek:filter";

const GROUP_LABEL: Record<TechGroup, string> = Object.fromEntries(TECH.map((t) => [t.id, t.label])) as Record<TechGroup, string>;
const pad = (n: number) => String(n + 1).padStart(2, "0");

function Card({ w, i, onOpen }: { w: Work; i: number; onOpen: () => void }) {
    return (
        <article className="group relative">
            <div
                className={`relative aspect-[16/11] overflow-hidden rounded-[22px] ${themeOf(w)} shadow-[0_30px_60px_-30px_rgb(0_0_0/0.7)] transition-transform duration-700 ease-out-expo group-hover:-translate-y-1.5`}
            >
                <PreviewArt work={w} />
                <div aria-hidden className="absolute inset-0 rounded-[22px] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12),inset_0_1px_0_rgb(255_255_255/0.25)]" />
                <span className="absolute left-4 top-4 rounded-full bg-black/25 px-3 py-1 font-mono text-xs font-bold tracking-wider text-white backdrop-blur-md">{pad(i)}</span>
                <span
                    aria-hidden
                    className="absolute bottom-3.5 right-3.5 grid h-10 w-10 translate-y-3 scale-75 place-items-center rounded-full bg-orange text-ink opacity-0 shadow-lg transition-all duration-500 ease-spring group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100"
                >
                    <ArrowNE className="h-4 w-4" />
                </span>
            </div>
            <div className="mt-4 flex items-start justify-between gap-3 px-1">
                <div>
                    <h3 className="text-[clamp(1.3rem,1.6vw,1.6rem)] font-extrabold leading-tight tracking-tight text-ivory">
                        <button type="button" onClick={onOpen} aria-haspopup="dialog" className="inline-flex items-center gap-2 text-left after:absolute after:inset-0 after:content-['']">
                            {w.short} <ArrowNE className="text-orange" />
                        </button>
                    </h3>
                    <p className="mt-0.5 text-[clamp(0.95rem,1.05vw,1.05rem)] font-medium text-ivory/75">{w.tagline}</p>
                </div>
                <ul className="mt-2 hidden flex-wrap justify-end gap-1.5 xl:flex" aria-label="Teknologi">
                    {w.tech.slice(0, 2).map((t) => (
                        <li key={t} className="rounded-full border border-hairline px-2.5 py-1 text-xs font-semibold text-muted">
                            {t}
                        </li>
                    ))}
                </ul>
            </div>
        </article>
    );
}

export default function Projects({ featured, all }: { featured: Work[]; all: Work[] }) {
    const [openId, setOpenId] = useState<string | null>(null);
    const [archive, setArchive] = useState(false);
    const [filter, setFilter] = useState<TechGroup | null>(null);
    const dialog = useRef<HTMLDialogElement>(null);
    const lastFocus = useRef<HTMLElement | null>(null);

    const open = all.find((w) => w.id === openId) ?? null;
    const indexOf = (w: Work) => all.indexOf(w);

    // mode "semua proyek": kartu ke-3 keluar -> panel daftar masuk menggantikannya (dan sebaliknya)
    const card3 = useRef<HTMLLIElement>(null);
    const panel = useRef<HTMLLIElement>(null);
    const entering = useRef<"panel" | "card" | null>(null);
    const busy = useRef(false);
    const archiveRef = useRef(archive);
    archiveRef.current = archive;

    const setArchiveAnim = (v: boolean) => {
        if (v === archiveRef.current || busy.current) return;
        if (isStaticMode()) {
            setArchive(v);
            return;
        }
        busy.current = true;
        const out = v ? card3.current : panel.current;
        gsap.to(out, {
            autoAlpha: 0,
            y: v ? 24 : 0,
            x: v ? 0 : 50,
            scale: v ? 0.94 : 1,
            duration: 0.32,
            ease: "power2.in",
            onComplete: () => {
                entering.current = v ? "panel" : "card";
                setArchive(v);
            },
        });
    };

    useLayoutEffect(() => {
        const which = entering.current;
        if (!which) return;
        entering.current = null;
        const done = () => {
            busy.current = false;
        };
        if (which === "panel" && panel.current) {
            gsap.set(card3.current, { clearProps: "transform" });
            gsap.fromTo(panel.current, { autoAlpha: 0, x: 70 }, { autoAlpha: 1, x: 0, duration: 0.8, ease: "expo.out", onComplete: done });
            gsap.fromTo(panel.current.querySelectorAll("li"), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: "power3.out", stagger: 0.03, delay: 0.15 });
        } else if (which === "card" && card3.current) {
            gsap.fromTo(card3.current, { autoAlpha: 0, y: 30, scale: 0.94 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.8, ease: "expo.out", onComplete: done });
        } else done();
    }, [archive]);

    // tautan dari seksi Teknologi: buka daftar, saring, gulir ke sana
    useEffect(() => {
        const on = (e: Event) => {
            setFilter((e as CustomEvent<TechGroup>).detail);
            setArchiveAnimRef.current(true);
            scrollToTarget("#proyek");
        };
        window.addEventListener(FILTER_EVENT, on);
        return () => window.removeEventListener(FILTER_EVENT, on);
    }, []);
    const setArchiveAnimRef = useRef(setArchiveAnim);
    setArchiveAnimRef.current = setArchiveAnim;

    useEffect(() => {
        const d = dialog.current;
        if (!d) return;
        if (open && !d.open) {
            lastFocus.current = document.activeElement as HTMLElement;
            d.showModal();
            lockScroll();
            document.documentElement.style.overflow = "hidden";
        } else if (!open && d.open) d.close();
    }, [open]);

    const close = () => {
        setOpenId(null);
        unlockScroll();
        document.documentElement.style.overflow = "";
        lastFocus.current?.focus();
    };

    const groups = useMemo(() => {
        const list = filter ? all.filter((w) => w.groups?.includes(filter)) : all;
        return KINDS.map((k) => ({ ...k, items: list.filter((w) => kindOf(w) === k.id) })).filter((g) => g.items.length);
    }, [all, filter]);
    const count = groups.reduce((n, g) => n + g.items.length, 0);

    return (
        <section id="proyek" aria-labelledby="proyek-title" className="relative mx-auto max-w-[1440px] px-5 py-20 md:px-10 md:py-28">
            <div className="relative w-fit">
                <h2 id="proyek-title" className="display h-section text-ivory">
                    <Split text="Proyek pilihan">
                        <Dot />
                    </Split>
                </h2>
                <Glint className="-right-8 -top-4" size={26} />
            </div>

            <ul className="mt-10 grid gap-x-5 gap-y-10 sm:grid-cols-2 md:mt-12 lg:grid-cols-3 lg:gap-x-7">
                {featured.map((w, i) => (
                    <li key={w.id} ref={i === 2 ? card3 : undefined} data-rv className={i === 2 && archive ? "hidden" : ""}>
                        <Card w={w} i={i} onOpen={() => setOpenId(w.id)} />
                    </li>
                ))}

                {/* panel semua proyek: menggantikan kartu ke-3, dikelompokkan per jenis */}
                <li ref={panel} className={`${archive ? "" : "hidden"} relative sm:col-span-2 lg:col-span-1 lg:col-start-3 lg:row-start-1`}>
                    <div
                        id="proyek-arsip"
                        className="flex max-h-[72svh] flex-col overflow-hidden rounded-[22px] border border-hairline bg-petrol-deep shadow-[0_30px_60px_-30px_rgb(0_0_0/0.7)] lg:absolute lg:inset-0 lg:max-h-none"
                    >
                        <div className="flex items-center justify-between gap-3 px-5 pt-4">
                            <p className="text-[1.05rem] font-extrabold text-ivory">
                                Semua proyek <span className="font-semibold text-muted">({count})</span>
                            </p>
                            <button
                                type="button"
                                onClick={() => setArchiveAnim(false)}
                                aria-label="Tutup daftar proyek"
                                className="grid h-9 w-9 place-items-center rounded-full bg-white/5 text-ivory transition-colors hover:bg-orange hover:text-ink"
                            >
                                <IconX />
                            </button>
                        </div>
                        <div role="group" aria-label="Saring menurut teknologi" className="no-scrollbar flex shrink-0 gap-1.5 overflow-x-auto px-5 pb-3 pt-3">
                            {[null, ...TECH.map((t) => t.id)].map((g) => (
                                <button
                                    key={g ?? "all"}
                                    type="button"
                                    onClick={() => setFilter(g)}
                                    aria-pressed={filter === g}
                                    className={`pill shrink-0 px-3 py-1.5 text-[0.78rem] ${filter === g ? "bg-pill-active text-ivory" : "bg-pill/60 text-ivory/80 hover:bg-pill"}`}
                                >
                                    {g ? GROUP_LABEL[g] : "Semua"}
                                </button>
                            ))}
                        </div>
                        <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-hairline px-2 pb-3">
                            {groups.map((g) => (
                                <div key={g.id} role="group" aria-label={g.label}>
                                    <p className="sticky top-0 z-10 flex items-center justify-between bg-petrol-deep px-3 pb-1.5 pt-3 text-[0.68rem] font-extrabold uppercase tracking-[0.18em] text-orange">
                                        {g.label}
                                        <span className="font-mono text-muted">{String(g.items.length).padStart(2, "0")}</span>
                                    </p>
                                    <ul>
                                        {g.items.map((w) => (
                                            <li key={w.id} className="group relative flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-white/[0.05]">
                                                <span className="w-6 shrink-0 font-mono text-[0.7rem] text-muted">{pad(indexOf(w))}</span>
                                                <span className="min-w-0 flex-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => setOpenId(w.id)}
                                                        aria-haspopup="dialog"
                                                        className="block truncate text-left text-[0.98rem] font-extrabold text-ivory after:absolute after:inset-0 after:content-['']"
                                                    >
                                                        {w.short}
                                                    </button>
                                                    <span className="block truncate text-[0.8rem] text-ivory/60">{w.tagline}</span>
                                                </span>
                                                <span aria-hidden className="text-orange transition-transform duration-500 ease-out-expo group-hover:translate-x-1">
                                                    <ArrowRight />
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    </div>
                </li>
            </ul>

            <div className="mt-10 flex justify-center md:justify-end">
                <button
                    type="button"
                    onClick={() => setArchiveAnim(!archive)}
                    aria-expanded={archive}
                    aria-controls="proyek-arsip"
                    className="group inline-flex items-center gap-2.5 rounded-full border border-hairline py-1.5 pl-5 pr-1.5 text-[clamp(0.95rem,1.1vw,1.05rem)] font-bold text-ivory transition-colors hover:border-orange/60 hover:text-white"
                >
                    {archive ? "Kembali ke 3 sorotan" : `Semua proyek (${all.length})`}
                    <span className={`grid h-8 w-8 place-items-center rounded-full bg-orange text-ink transition-transform duration-500 ease-spring ${archive ? "rotate-[225deg]" : "group-hover:rotate-45"}`}>
                        <ArrowNE className="h-3.5 w-3.5" />
                    </span>
                </button>
            </div>

            <dialog ref={dialog} className="sheet" data-lenis-prevent aria-labelledby="proyek-detail-title" onClose={close} onClick={(e) => e.target === e.currentTarget && close()}>
                {open && (
                    <div className="grid min-h-full place-items-center p-3 md:p-8" onClick={(e) => e.target === e.currentTarget && close()}>
                        <div className="sheet-panel relative grid w-full max-w-5xl overflow-hidden rounded-[26px] border border-hairline bg-petrol-hi shadow-[0_50px_100px_-30px_rgb(0_0_0/0.8)] md:grid-cols-[1.15fr_1fr]">
                            <div className={`relative aspect-[16/11] md:aspect-auto md:min-h-[26rem] ${themeOf(open)}`}>
                                <PreviewArt work={open} tilt={false} />
                            </div>
                            <div className="flex flex-col p-6 md:p-9">
                                <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-orange">
                                    Proyek {pad(indexOf(open))}
                                    {open.groups?.length ? ` · ${open.groups.map((g) => GROUP_LABEL[g]).join(" / ")}` : ""}
                                </p>
                                <h3 id="proyek-detail-title" className="mt-3 text-[clamp(1.5rem,2.3vw,2.2rem)] font-extrabold leading-[1.05] tracking-tight text-ivory">
                                    {open.title}
                                </h3>
                                <p className="mt-4 text-[0.98rem] leading-relaxed text-ivory/85">{open.description}</p>
                                <ul className="mt-6 flex flex-wrap gap-2" aria-label="Teknologi">
                                    {open.tech.map((t) => (
                                        <li key={t} className="rounded-full bg-petrol/70 px-3 py-1.5 text-sm font-semibold text-ivory/90">
                                            {t}
                                        </li>
                                    ))}
                                </ul>
                                <div className="mt-auto flex flex-wrap items-center gap-5 pt-9">
                                    <a href={open.link} target="_blank" rel="noopener noreferrer" className="pill pill-cta px-6 py-3 text-base">
                                        Buka repositori <ArrowNE />
                                    </a>
                                    <button type="button" onClick={close} className="font-bold text-ivory/80 hover:text-ivory">
                                        Tutup
                                    </button>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={close}
                                aria-label="Tutup detail proyek"
                                className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-black/30 text-white backdrop-blur-md transition-colors hover:bg-orange hover:text-ink"
                            >
                                <IconX />
                            </button>
                        </div>
                    </div>
                )}
            </dialog>
        </section>
    );
}
