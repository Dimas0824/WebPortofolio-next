"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { TechGroup } from "@/content/types";
import { FILTER_EVENT, type FilterDetail, TECH, TECH_SELECT_EVENT, type Work, usesTech } from "@/lib/data";
import { isStaticMode } from "@/lib/media";
import { getLenis, lockScroll, scrollToTarget, unlockScroll } from "@/lib/scroll";
import { PreviewArt, themeOf } from "./ProjectPreview";
import Split from "./Split";
import { ArrowNE, ArrowRight, ArrowUp, Dot, IconX } from "./ui";

const GROUP_LABEL: Record<TechGroup, string> = Object.fromEntries(TECH.map((t) => [t.id, t.label])) as Record<TechGroup, string>;
const groupsText = (w: Work) => (w.groups?.length ? w.groups.map((g) => GROUP_LABEL[g]).join(" · ") : "Lainnya");

function Card({ w, onOpen }: { w: Work; onOpen: () => void }) {
    return (
        <article className="group relative">
            <div
                className={`on-dark relative aspect-[16/11] overflow-hidden rounded-[16px] ${themeOf(w)} shadow-[0_24px_50px_-30px_var(--shade)] transition-transform duration-300 ease-out-expo group-hover:-translate-y-1`}
            >
                <PreviewArt work={w} />
                <div aria-hidden className="absolute inset-0 rounded-[16px] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12),inset_0_1px_0_rgb(255_255_255/0.25)]" />
                <span
                    aria-hidden
                    className="absolute bottom-3.5 right-3.5 grid h-10 w-10 place-items-center rounded-full bg-cta text-ink shadow-lg transition-transform duration-300 ease-spring group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                >
                    <ArrowNE className="h-4 w-4" />
                </span>
            </div>
            <div className="mt-4 px-1">
                <h3 className="text-[clamp(1.3rem,1.6vw,1.6rem)] font-extrabold leading-tight tracking-tight text-ivory">
                    <button type="button" onClick={onOpen} aria-haspopup="dialog" className="inline-flex items-center gap-2 text-left after:absolute after:inset-0 after:content-['']">
                        {w.short} <ArrowNE className="text-orange" />
                    </button>
                </h3>
                <p className="mt-0.5 text-[clamp(0.95rem,1.05vw,1.05rem)] font-medium text-ivory/80">{w.tagline}</p>
            </div>
        </article>
    );
}

export default function Projects({ featured, all }: { featured: Work[]; all: Work[] }) {
    const [openId, setOpenId] = useState<string | null>(null);
    const [archive, setArchive] = useState(false);
    const [filter, setFilter] = useState<TechGroup | null>(null);
    const [tech, setTech] = useState<string | null>(null);
    const [from, setFrom] = useState<TechGroup | null>(null);
    const dialog = useRef<HTMLDialogElement>(null);
    const lastFocus = useRef<HTMLElement | null>(null);
    const title = useRef<HTMLDivElement>(null);
    const toggleBtn = useRef<HTMLButtonElement>(null);
    const body = useRef<HTMLDivElement>(null);
    const entering = useRef(false);

    const open = all.find((w) => w.id === openId) ?? null;

    /** pastikan judul galeri terlihat (tanpa menggeser bila sudah tampak) */
    const toTitle = (done?: () => void) => {
        const t = title.current;
        if (!t) return done?.();
        const r = t.getBoundingClientRect();
        if (r.top >= 56 && r.top < innerHeight * 0.5) return done?.();
        const lenis = getLenis();
        if (lenis && !isStaticMode()) lenis.scrollTo(t, { offset: -96, duration: 0.7, onComplete: () => done?.() });
        else {
            window.scrollTo({ top: r.top + window.scrollY - 96 });
            done?.();
        }
    };

    const showArchive = (v: boolean) => {
        if (v === archive) return;
        if (v) {
            entering.current = true;
            setArchive(true);
            toTitle();
        } else {
            // gulir ke judul DULU, baru daftar menyusut -> tidak ada lompatan mendadak
            toTitle(() => {
                setArchive(false);
                setFrom(null);
                requestAnimationFrame(() => toggleBtn.current?.focus({ preventScroll: true }));
            });
        }
    };

    useLayoutEffect(() => {
        // tinggi halaman berubah -> posisi pemicu reveal seksi di bawahnya dihitung ulang
        ScrollTrigger.refresh();
        if (!entering.current || !body.current || isStaticMode()) return;
        entering.current = false;
        gsap.fromTo(body.current, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: "power3.out", clearProps: "transform,opacity,visibility" });
    }, [archive]);

    // dari seksi Teknologi: buka daftar dengan kategori / teknologi yang sesuai
    useEffect(() => {
        const on = (e: Event) => {
            const d = (e as CustomEvent<FilterDetail>).detail ?? {};
            setFilter(d.group ?? null);
            setTech(d.tech ?? null);
            setFrom(d.from ?? null);
            entering.current = true;
            setArchive(true);
            scrollToTarget("#proyek");
        };
        window.addEventListener(FILTER_EVENT, on);
        return () => window.removeEventListener(FILTER_EVENT, on);
    }, []);

    const backToTech = () => {
        if (from) window.dispatchEvent(new CustomEvent(TECH_SELECT_EVENT, { detail: from }));
        scrollToTarget("#teknologi");
        setTimeout(() => document.getElementById(`tab-${from ?? "web"}`)?.focus({ preventScroll: true }), 80);
    };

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
        lastFocus.current?.focus({ preventScroll: true });
    };

    const list = useMemo(() => all.filter((w) => (!filter || w.groups?.includes(filter)) && (!tech || usesTech(w, tech))), [all, filter, tech]);

    const resetFilters = () => {
        setFilter(null);
        setTech(null);
    };

    return (
        <section id="proyek" aria-labelledby="proyek-title" className="wrap relative py-20 md:py-28">
            <div ref={title} className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
                <h2 id="proyek-title" className="display h-section text-ivory">
                    <Split text="Proyek pilihan">
                        <Dot />
                    </Split>
                </h2>
                {/* satu tombol pengubah: posisinya tetap di dekat judul pada kedua keadaan */}
                <button
                    ref={toggleBtn}
                    type="button"
                    onClick={() => showArchive(!archive)}
                    aria-expanded={archive}
                    aria-controls="proyek-isi"
                    className="group mb-1 inline-flex min-h-11 items-center gap-2.5 rounded-full border border-hairline py-1.5 pl-5 pr-1.5 text-[clamp(0.95rem,1.1vw,1.05rem)] font-bold text-ivory transition-colors hover:border-orange/60 hover:text-strong"
                >
                    {archive ? "Kembali ke pilihan" : `Semua proyek (${all.length})`}
                    <span className={`grid h-8 w-8 place-items-center rounded-full bg-cta text-ink transition-transform duration-300 ease-spring ${archive ? "rotate-[225deg]" : "group-hover:rotate-45"}`}>
                        <ArrowNE className="h-3.5 w-3.5" />
                    </span>
                </button>
            </div>

            <div id="proyek-isi" ref={body} className="mt-10 md:mt-12">
                {/* pilihan tetap terpasang (status reveal GSAP terjaga), hanya disembunyikan */}
                <ul hidden={archive} className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-7">
                        {featured.map((w, i) => (
                            <li key={w.id} data-rv className={i === 2 ? "sm:col-span-2 sm:mx-auto sm:w-[calc(50%_-_0.625rem)] lg:col-span-1 lg:mx-0 lg:w-auto" : ""}>
                                <Card w={w} onOpen={() => setOpenId(w.id)} />
                            </li>
                        ))}
                </ul>
                {archive && (
                    <div aria-labelledby="arsip-title" role="region">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3">
                            <h3 id="arsip-title" className="text-[clamp(1.25rem,1.8vw,1.6rem)] font-extrabold text-ivory">
                                Semua proyek <span className="font-semibold text-muted">({all.length})</span>
                            </h3>
                            {from && (
                                <button type="button" onClick={backToTech} className="link-u text-[0.95rem] text-ivory">
                                    <ArrowUp className="mr-1" /> Kembali ke Teknologi · {GROUP_LABEL[from]}
                                </button>
                            )}
                        </div>

                        <div role="group" aria-label="Saring menurut kategori" className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1">
                            {[null, ...TECH.map((t) => t.id)].map((g) => {
                                const on = filter === g && !tech;
                                return (
                                    <button
                                        key={g ?? "all"}
                                        type="button"
                                        onClick={() => {
                                            setFilter(g);
                                            setTech(null);
                                        }}
                                        aria-pressed={on}
                                        className={`min-h-11 border-b-2 py-2 text-[1rem] font-bold transition-colors ${
                                            on ? "border-orange text-ivory" : "border-transparent text-muted hover:border-hairline hover:text-ivory"
                                        }`}
                                    >
                                        {g ? GROUP_LABEL[g] : "Semua"}
                                    </button>
                                );
                            })}
                            {tech && (
                                <button
                                    type="button"
                                    onClick={() => setTech(null)}
                                    className="inline-flex min-h-9 items-center gap-2 rounded-full border border-hairline px-3 text-[0.9rem] font-bold text-ivory hover:border-orange/60"
                                    aria-label={`Hapus saringan teknologi ${tech}`}
                                >
                                    Teknologi: {tech} <IconX className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </div>

                        <p className="mt-3 text-[0.9rem] text-muted" aria-live="polite">
                            {list.length === all.length ? `Menampilkan semua ${all.length} proyek` : `Menampilkan ${list.length} dari ${all.length} proyek`}
                            {tech ? ` dengan ${tech}` : ""}
                            {filter ? ` · ${GROUP_LABEL[filter]}` : ""}
                        </p>

                        {list.length ? (
                            <ul className="mt-4 border-t border-hairline">
                                {list.map((w) => (
                                    <li key={w.id} className="group relative grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-0.5 border-b border-hairline py-4 md:grid-cols-[minmax(11rem,16rem)_1fr_minmax(8rem,12rem)_auto]">
                                        <h4 className="text-[1.08rem] font-extrabold text-ivory">
                                            <button
                                                type="button"
                                                onClick={() => setOpenId(w.id)}
                                                aria-haspopup="dialog"
                                                className="text-left after:absolute after:inset-0 after:content-[''] group-hover:text-orange"
                                            >
                                                {w.short}
                                            </button>
                                        </h4>
                                        <p className="col-start-1 row-start-2 text-[0.95rem] text-ivory/80 md:col-start-2 md:row-start-1">{w.tagline}</p>
                                        <p className="hidden text-[0.85rem] font-semibold text-muted md:block">{groupsText(w)}</p>
                                        <span aria-hidden className="col-start-2 row-span-2 row-start-1 inline-flex items-center gap-1.5 text-[0.9rem] font-bold text-orange md:col-start-4 md:row-span-1">
                                            <span className="hidden sm:inline">Detail</span>
                                            <ArrowRight className="transition-transform duration-200 group-hover:translate-x-1" />
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <div className="mt-6 border-y border-hairline py-8">
                                <p className="font-semibold text-ivory">Belum ada proyek yang cocok dengan saringan ini.</p>
                                <button type="button" onClick={resetFilters} className="link-u mt-2 text-ivory">
                                    Tampilkan semua proyek
                                </button>
                            </div>
                        )}

                        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
                            <button type="button" onClick={() => showArchive(false)} className="link-u text-[1rem] text-ivory">
                                <ArrowUp className="mr-1" /> Kembali ke pilihan
                            </button>
                            {from && (
                                <button type="button" onClick={backToTech} className="link-u text-[1rem] text-ivory">
                                    Kembali ke Teknologi · {GROUP_LABEL[from]}
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </div>

            <dialog ref={dialog} className="sheet" data-lenis-prevent aria-labelledby="proyek-detail-title" onClose={close} onClick={(e) => e.target === e.currentTarget && close()}>
                {open && (
                    <div className="grid min-h-full place-items-center p-3 md:p-8" onClick={(e) => e.target === e.currentTarget && close()}>
                        <div className="sheet-panel relative grid w-full max-w-5xl overflow-hidden rounded-[20px] border border-hairline bg-petrol-hi shadow-[0_40px_90px_-30px_var(--shade)] md:grid-cols-[1.15fr_1fr]">
                            <div className={`on-dark relative aspect-[16/11] md:aspect-auto md:min-h-[26rem] ${themeOf(open)}`}>
                                <PreviewArt work={open} tilt={false} />
                            </div>
                            <div className="flex flex-col p-6 md:p-9">
                                {open.groups?.length ? (
                                    <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-orange">{open.groups.map((g) => GROUP_LABEL[g]).join(" / ")}</p>
                                ) : null}
                                <h3 id="proyek-detail-title" className="mt-3 text-[clamp(1.5rem,2.3vw,2.2rem)] font-extrabold leading-[1.05] tracking-tight text-ivory">
                                    {open.title}
                                </h3>
                                <p className="mt-4 text-[0.98rem] leading-relaxed text-ivory/90">{open.description}</p>
                                <h4 className="mt-6 text-[0.78rem] font-extrabold uppercase tracking-[0.16em] text-muted">Teknologi</h4>
                                <ul className="mt-2 flex flex-wrap gap-2">
                                    {open.tech.map((t) => (
                                        <li key={t} className="rounded-full border border-hairline px-3 py-1.5 text-sm font-semibold text-ivory/90">
                                            {t}
                                        </li>
                                    ))}
                                </ul>
                                <div className="mt-auto flex flex-wrap items-center gap-5 pt-9">
                                    <a href={open.link} target="_blank" rel="noopener noreferrer" className="pill pill-cta px-6 py-3 text-base">
                                        Buka repositori <ArrowNE />
                                    </a>
                                    <button type="button" onClick={close} className="min-h-11 font-bold text-ivory/80 hover:text-ivory">
                                        Tutup
                                    </button>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={close}
                                aria-label="Tutup detail proyek"
                                className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-black/30 text-white backdrop-blur-md transition-colors hover:bg-cta hover:text-ink"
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
