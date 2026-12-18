"use client";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { TechGroup } from "@/content/types";
import { FILTER_EVENT, type FilterDetail, TECH, TECH_SELECT_EVENT, type Work, usesTech } from "@/lib/data";
import { getLenis, lockScroll, unlockScroll } from "@/lib/scroll";
import { PreviewArt, themeOf } from "./ProjectPreview";
import { ArrowNE, ArrowUp, Dot, IconX } from "./ui";
import { useMotionPrefs } from "./useMotionPrefs";

gsap.registerPlugin(Flip);

/**
 * Proyek = empat folder fisik berisi Polaroid. Satu-satunya cara menjelajah.
 * Keadaan: closed -> (peek) -> open(scope) -> inspecting(projectId) -> open -> closed.
 * DOM semantik memegang seluruh konten; GSAP (Flip/Timeline) hanya representasi transisi,
 * jadi akses ke konten tidak pernah menunggu callback animasi.
 */

type Scope = TechGroup | "all";
const GROUPS = TECH.map((t) => t.id);
const LABEL: Record<TechGroup, string> = Object.fromEntries(TECH.map((t) => [t.id, t.label])) as Record<TechGroup, string>;
const HASH = "#proyek";

/** rotasi deterministik per ID, maksimal ±2° */
const tilt = (id: string) => {
    let h = 0;
    for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0;
    return ((Math.abs(h) % 401) / 100 - 2).toFixed(2);
};
/** satu kalimat fungsi dari deskripsi */
const firstSentence = (s: string) => {
    const m = s.match(/^.*?[.!?](\s|$)/);
    return (m ? m[0] : s).trim();
};
const restOf = (s: string) => s.slice(firstSentence(s).length).trim();
const isPublicUrl = (u?: string) => !!u && /^https:\/\/[^\s]+$/.test(u);
const imagesOf = (w: Work) => (w.images?.length ? w.images : w.image ? [w.image] : []);
const idFromHash = () => {
    const m = location.hash.match(/^#proyek\/([a-z0-9-]+)$/);
    return m ? m[1] : null;
};

/* ───────── doodle ikon folder ───────── */
function Doodle({ c }: { c: Scope }) {
    const p = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
    return (
        <svg viewBox="0 0 64 48" aria-hidden className="h-auto w-full">
            {c === "web" && (
                <g {...p}>
                    <circle cx="36" cy="24" r="14" />
                    <path d="M22 24h28M36 10c-6 8-6 20 0 28M36 10c6 8 6 20 0 28M24 17h24M24 31h24" />
                    <path d="M2 18c4-3 8 3 12 0M0 24c4-3 8 3 12 0M2 30c4-3 8 3 12 0M52 30c3-2 6 2 10 0" />
                </g>
            )}
            {c === "db" && (
                <g {...p}>
                    <ellipse cx="30" cy="12" rx="13" ry="5" />
                    <path d="M17 12v24c0 3 6 5 13 5s13-2 13-5V12M17 20c0 3 6 5 13 5s13-2 13-5M17 28c0 3 6 5 13 5s13-2 13-5" />
                    <path d="M48 6l4-3M50 13h5M47 2l1-2" />
                </g>
            )}
            {c === "ai" && (
                <g {...p}>
                    <rect x="20" y="10" width="26" height="26" rx="3" />
                    <rect x="25" y="15" width="16" height="16" rx="1" />
                    <path d="M26 10V5M33 10V5M40 10V5M26 41v-5M33 41v-5M40 41v-5M15 17h5M15 23h5M15 29h5M46 17h5M46 23h5M46 29h5M50 6l4-3M54 11h5" />
                    <text x="33" y="27" textAnchor="middle" fontSize="9" fontWeight="800" fill="currentColor" stroke="none" fontFamily="sans-serif">
                        AI
                    </text>
                </g>
            )}
            {c === "iot" && (
                <g {...p}>
                    <path d="M32 20l-8 26M32 20l8 26M27 32h10M25 40h14" />
                    <circle cx="32" cy="17" r="2.5" />
                    <path d="M25 11a10 10 0 0 0 0 12M39 11a10 10 0 0 1 0 12M20 7a16 16 0 0 0 0 20M44 7a16 16 0 0 1 0 20" />
                </g>
            )}
            {c === "all" && (
                <g {...p}>
                    <rect x="14" y="8" width="36" height="30" rx="3" />
                    <path d="M14 18h36M24 8v30" />
                </g>
            )}
        </svg>
    );
}

/* ───────── sampul foto: screenshot asli -> pratinjau berkode -> sampul tipografis lokal ───────── */
function Cover({ w, src, eager = false }: { w: Work; src?: string; eager?: boolean }) {
    const [failed, setFailed] = useState(false);
    const img = src ?? imagesOf(w)[0];
    return (
        <div className={`on-dark absolute inset-0 ${themeOf(w)}`}>
            {img && !failed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={img} alt={`Tampilan ${w.short}`} loading={eager ? "eager" : "lazy"} onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-cover" />
            ) : w.preview && !img ? (
                <PreviewArt work={{ ...w, image: undefined }} tilt={false} />
            ) : (
                <div className="absolute inset-0 flex items-end p-[7%]">
                    <span aria-hidden className="display break-words text-[11cqw] leading-[0.9] text-ivory/90">
                        {w.short}
                    </span>
                </div>
            )}
        </div>
    );
}

/* ───────── folder fisik (tombol native) ───────── */
function Folder({
    c,
    index,
    label,
    count,
    shots,
    peek,
    onPeek,
    onOpen,
}: {
    c: TechGroup;
    index: number;
    label: string;
    count: number;
    shots: Work[];
    peek: boolean;
    onPeek: (v: boolean) => void;
    onOpen: (el: HTMLElement) => void;
}) {
    const fan = [
        { fx: "0%", fr: "-10deg", fd: "0ms" },
        { fx: "88%", fr: "0deg", fd: "40ms" },
        { fx: "176%", fr: "10deg", fd: "80ms" },
    ];
    const cancel = useRef(false);
    return (
        <button
            type="button"
            data-c={c}
            data-peek={peek && count > 0}
            data-flip-id={`folder-${c}`}
            disabled={count === 0}
            aria-expanded={false}
            aria-controls="proyek-isi"
            aria-label={`Buka folder ${label}, ${count} proyek`}
            className="pf-folder"
            onPointerEnter={(e) => e.pointerType === "mouse" && onPeek(true)}
            onPointerLeave={() => onPeek(false)}
            onFocus={(e) => e.currentTarget.matches(":focus-visible") && onPeek(true)}
            onBlur={() => onPeek(false)}
            onPointerDown={() => (cancel.current = false)}
            onPointerCancel={() => (cancel.current = true)}
            onClick={(e) => !cancel.current && onOpen(e.currentTarget)}
        >
            <span aria-hidden className="pf-back pf-tex" />
            <span aria-hidden className="pf-tab pf-tex">
                {String(index + 1).padStart(2, "0")}
            </span>
            <span aria-hidden className="pf-papers" />
            <span aria-hidden className="pf-fan">
                {shots.slice(0, 3).map((w, i) => (
                    <span key={w.id} className="pf-shot paper" style={{ left: 0, ["--fx" as string]: fan[i].fx, ["--fr" as string]: fan[i].fr, ["--fd" as string]: fan[i].fd }}>
                        <div>
                            <Cover w={w} />
                        </div>
                    </span>
                ))}
            </span>
            <span aria-hidden className="pf-front pf-tex">
                <svg className="pf-clip" viewBox="0 0 20 45" fill="none" strokeLinecap="round">
                    <path d="M3 7C3 -1 17 -1 17 7V34C17 45 3 45 3 34V13C3 6 12 6 12 13V33" stroke="#39454a" strokeWidth="3.4" />
                    <path d="M3 7C3 -1 17 -1 17 7V34C17 45 3 45 3 34V13C3 6 12 6 12 13V33" stroke="#e1e4d9" strokeWidth="1.7" />
                </svg>
                <span className="pf-label">
                    <span className="font-display text-[clamp(1rem,1.7vw,1.45rem)] font-extrabold leading-none">{label}</span>
                    <span className="font-display text-[clamp(0.8rem,1.1vw,1rem)] font-bold leading-none text-[#c7401b]">{count} proyek</span>
                </span>
                <span className="pf-doodle">
                    <Doodle c={c} />
                </span>
            </span>
        </button>
    );
}

/* ───────── Polaroid ───────── */
function Polaroid({ w, onOpen }: { w: Work; onOpen: (el: HTMLElement) => void }) {
    return (
        <li data-card={w.id} data-group={w.groups?.[0] ?? "all"}>
            <button type="button" aria-haspopup="dialog" onClick={(e) => onOpen(e.currentTarget)} className="pf-card paper" style={{ ["--r" as string]: `${tilt(w.id)}deg` }}>
                <span data-flip-id={`photo-${w.id}`} className="pf-photo block">
                    <Cover w={w} />
                </span>
                <span className="pf-cap block">
                    <span className="display block text-[clamp(1.35rem,2.1vw,2rem)] leading-[0.95] text-[#13232b]">{w.short}</span>
                    <span className="mt-1 block text-[clamp(0.85rem,1vw,1rem)] font-medium leading-snug text-[#2c3d42]">{w.tagline}</span>
                </span>
            </button>
        </li>
    );
}

export default function Projects({ all }: { all: Work[] }) {
    const { calm } = useMotionPrefs();
    const [scope, setScope] = useState<Scope | null>(null);
    const [tech, setTech] = useState<string | null>(null);
    const [from, setFrom] = useState<TechGroup | null>(null);
    const [peek, setPeek] = useState<TechGroup | null>(null);
    const [openId, setOpenId] = useState<string | null>(null);
    const [shot, setShot] = useState(0);
    const [hinted, setHinted] = useState(false);
    const [announce, setAnnounce] = useState("");

    const section = useRef<HTMLElement>(null);
    const heading = useRef<HTMLHeadingElement>(null);
    const dialog = useRef<HTMLDialogElement>(null);
    const closeBtn = useRef<HTMLButtonElement>(null);
    const trigger = useRef<HTMLElement | null>(null);
    const cardTrigger = useRef<HTMLElement | null>(null);
    const tl = useRef<gsap.core.Timeline | gsap.core.Tween | null>(null);
    const pushed = useRef(false);
    const openIdRef = useRef<string | null>(null);
    openIdRef.current = openId;

    const byGroup = useMemo(() => Object.fromEntries(GROUPS.map((g) => [g, all.filter((w) => w.groups?.includes(g))])) as Record<TechGroup, Work[]>, [all]);
    const list = useMemo(() => {
        if (!scope) return [];
        const base = scope === "all" ? all : byGroup[scope];
        return tech ? base.filter((w) => usesTech(w, tech)) : base;
    }, [scope, tech, all, byGroup]);
    const open = all.find((w) => w.id === openId) ?? null;
    const scopeLabel = scope === "all" ? "Semua proyek" : scope ? LABEL[scope] : "Proyek";

    const killTween = () => {
        tl.current?.progress(1).kill();
        tl.current = null;
    };
    const small = () => typeof window !== "undefined" && window.innerWidth < 768;

    // tinggi section berubah -> pemicu reveal section di bawahnya dihitung ulang
    useLayoutEffect(() => {
        ScrollTrigger.refresh();
    }, [scope, list.length]);

    /* ── animasi masuk: foto terangkat dari mulut folder ke posisi akhir ── */
    const flyIn = useCallback(
        (src: DOMRect | null) => {
            const root = section.current;
            if (!root || calm) return;
            const cards = Array.from(root.querySelectorAll<HTMLElement>("#proyek-isi [data-card]"));
            if (!cards.length) return;
            const mobile = small();
            const movers = cards.slice(0, mobile ? 2 : 3);
            const rest = cards.slice(movers.length);
            const t = gsap.timeline({ onComplete: () => gsap.set(cards, { clearProps: "transform,opacity" }) });
            movers.forEach((el, i) => {
                const r = el.getBoundingClientRect();
                const sx = src ? src.left + src.width * 0.45 - (r.left + r.width / 2) : 0;
                const sy = src ? src.top + src.height * 0.25 - (r.top + r.height / 2) : 24;
                t.fromTo(
                    el,
                    { x: sx, y: sy, scale: 0.32, rotation: (i - 1) * 10, opacity: 0 },
                    { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, duration: mobile ? 0.28 : 0.44, ease: "power3.out" },
                    0.08 + i * 0.045,
                );
            });
            if (rest.length) t.fromTo(rest, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: mobile ? 0.22 : 0.3, ease: "power2.out" }, mobile ? 0.12 : 0.24);
            tl.current = t;
        },
        [calm],
    );

    /* ── buka folder / koleksi ── */
    const openScope = (s: Scope, el: HTMLElement | null, opts: { tech?: string | null; from?: TechGroup | null } = {}) => {
        killTween();
        if (!scope) trigger.current = el;
        const src = el?.getBoundingClientRect() ?? null;
        const state = !calm && !scope ? Flip.getState(section.current!.querySelectorAll(`[data-flip-id="folder-${s}"]`)) : null;
        flushSync(() => {
            setScope(s);
            setTech(opts.tech ?? null);
            setFrom(opts.from ?? null);
            setPeek(null);
            setHinted(true);
        });
        const n = s === "all" ? all.length : byGroup[s].length;
        setAnnounce(`${s === "all" ? "Semua proyek" : `Folder ${LABEL[s]}`} terbuka, ${n} proyek`);
        if (state) {
            const icon = section.current!.querySelector(`[data-head-icon][data-flip-id="folder-${s}"]`);
            if (icon) Flip.from(state, { targets: icon, duration: 0.3, ease: "power3.inOut", scale: true, absolute: true });
            gsap.from(section.current!.querySelectorAll("[data-head-anim]"), { opacity: 0, y: -10, duration: 0.28, stagger: 0.04, delay: 0.1, clearProps: "all" });
        }
        flyIn(src);
    };

    /* ── pindah kategori dari header (tanpa menutup) ── */
    const switchScope = (s: Scope) => {
        if (s === scope && !tech) return;
        killTween();
        flushSync(() => {
            setScope(s);
            setTech(null);
        });
        const n = s === "all" ? all.length : byGroup[s].length;
        setAnnounce(`${s === "all" ? "Semua proyek" : LABEL[s]}: ${n} proyek`);
        if (!calm) {
            const cards = section.current!.querySelectorAll("#proyek-isi [data-card]");
            tl.current = gsap.fromTo(cards, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.24, stagger: 0.015, ease: "power2.out", clearProps: "transform,opacity" });
        }
    };

    /* ── tutup folder ── */
    const finishClose = useCallback(() => {
        const root = section.current;
        const prevTop = root?.getBoundingClientRect().top ?? 0;
        const s = scope;
        const icon = root?.querySelector(`[data-head-icon]`);
        const state = !calm && icon ? Flip.getState(icon) : null;
        flushSync(() => {
            setScope(null);
            setTech(null);
            setFrom(null);
        });
        setAnnounce("Folder ditutup");
        if (state && s && s !== "all") {
            const target = root?.querySelector(`.pf-folder[data-flip-id="folder-${s}"]`);
            if (target) Flip.from(state, { targets: target, duration: 0.42, ease: "power3.inOut", scale: true, absolute: true });
        }
        // konteks scroll: bila judul sudah terlewati, tahan section di dekat atas tanpa melompat ke awal halaman
        if (root && prevTop < 0) {
            const lenis = getLenis();
            if (lenis) lenis.scrollTo(root, { offset: -24, immediate: true });
            else window.scrollTo({ top: root.getBoundingClientRect().top + window.scrollY - 24 });
        }
        const back = trigger.current && document.contains(trigger.current) ? trigger.current : root?.querySelector<HTMLElement>(s && s !== "all" ? `.pf-folder[data-c="${s}"]` : "[data-see-all]");
        back?.focus({ preventScroll: true });
        trigger.current = null;
    }, [calm, scope]);

    const closeFolder = useCallback(() => {
        if (!scope) return;
        killTween();
        const root = section.current!;
        if (calm) return finishClose();
        const cards = Array.from(root.querySelectorAll<HTMLElement>("#proyek-isi [data-card]"));
        const vis = cards.filter((c) => {
            const r = c.getBoundingClientRect();
            return r.bottom > 0 && r.top < innerHeight;
        });
        const head = root.querySelector<HTMLElement>("[data-head-icon]")?.getBoundingClientRect();
        const t = gsap.timeline({ onComplete: finishClose });
        vis.forEach((el, i) => {
            const r = el.getBoundingClientRect();
            // semua proyek: kembali ke pintasan kategori asal bila ada
            const g = el.dataset.group;
            const dest = (scope === "all" && g !== "all" ? root.querySelector<HTMLElement>(`[data-chip="${g}"]`)?.getBoundingClientRect() : null) ?? head;
            const dx = dest ? dest.left + dest.width / 2 - (r.left + r.width / 2) : 0;
            const dy = dest ? Math.max(dest.top + dest.height / 2, -40) - (r.top + r.height / 2) : -40;
            t.to(el, { x: dx, y: dy, scale: 0.25, rotation: (i % 3) * 6 - 6, opacity: 0, duration: 0.26, ease: "power2.in" }, Math.min(i * 0.02, 0.1));
        });
        tl.current = t;
    }, [scope, calm, finishClose]);

    /* ── detail ── */
    const showDialog = () => {
        const d = dialog.current;
        if (d && !d.open) {
            d.showModal();
            lockScroll();
            document.documentElement.style.overflow = "hidden";
            closeBtn.current?.focus();
        }
    };

    const openDetail = (id: string, el: HTMLElement | null, viaHistory = false) => {
        killTween();
        cardTrigger.current = el;
        const photo = el?.querySelector("[data-flip-id^='photo-']");
        const state = !calm && photo ? Flip.getState(photo) : null;
        flushSync(() => {
            setOpenId(id);
            setShot(0);
        });
        if (!viaHistory) {
            history.pushState({ proyek: id }, "", `${HASH}/${id}`);
            pushed.current = true;
        }
        showDialog();
        if (state) {
            const target = dialog.current?.querySelector(`[data-flip-id="photo-${id}"]`);
            if (target) Flip.from(state, { targets: target, duration: 0.32, ease: "power3.out", scale: true });
            gsap.from(dialog.current!.querySelectorAll("[data-detail-anim]"), { opacity: 0, x: 16, duration: 0.3, stagger: 0.03, delay: 0.08, clearProps: "all" });
        }
    };

    const closeDetail = useCallback(
        (viaHistory = false) => {
            const id = openIdRef.current;
            if (!id) return;
            const d = dialog.current;
            const big = d?.querySelector(`[data-flip-id="photo-${id}"]`);
            const state = !calm && big ? Flip.getState(big) : null;
            if (d?.open) d.close();
            unlockScroll();
            document.documentElement.style.overflow = "";
            flushSync(() => setOpenId(null));
            const card = section.current?.querySelector<HTMLElement>(`[data-card="${id}"] button`);
            if (state && card) {
                const ph = card.querySelector(`[data-flip-id="photo-${id}"]`);
                if (ph) Flip.from(state, { targets: ph, duration: 0.28, ease: "power3.inOut", scale: true, zIndex: 60 });
            }
            const back = cardTrigger.current && document.contains(cardTrigger.current) ? cardTrigger.current : card;
            if (back) back.focus({ preventScroll: true });
            else heading.current?.focus({ preventScroll: true });
            cardTrigger.current = null;
            if (!viaHistory) {
                if (pushed.current && history.state?.proyek === id) history.back();
                else history.replaceState(null, "", `${location.pathname}${location.search}${HASH}`);
            }
            pushed.current = false;
        },
        [calm],
    );

    /* ── deep link + Back ── */
    useEffect(() => {
        const sync = () => {
            const id = idFromHash();
            const w = id ? all.find((x) => x.id === id) : null;
            if (w) {
                if (openIdRef.current === w.id) return;
                // URL langsung: pulihkan kategori proyek (atau koleksi semua) agar ada konteks untuk kembali
                setScope((s) => s ?? w.groups?.[0] ?? "all");
                requestAnimationFrame(() => openDetail(w.id, null, true));
            } else if (openIdRef.current) closeDetail(true);
        };
        sync();
        if (idFromHash()) requestAnimationFrame(() => section.current?.scrollIntoView({ block: "start" }));
        window.addEventListener("popstate", sync);
        return () => window.removeEventListener("popstate", sync);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [all, closeDetail]);

    /* ── dari Teknologi: kategori -> folder, teknologi -> semua proyek tersaring ── */
    useEffect(() => {
        const on = (e: Event) => {
            const d = (e as CustomEvent<FilterDetail>).detail ?? {};
            const s: Scope = d.tech ? "all" : (d.group ?? "all");
            if (scope) {
                flushSync(() => {
                    setScope(s);
                    setTech(d.tech ?? null);
                    setFrom(d.from ?? null);
                });
            } else openScope(s, null, { tech: d.tech ?? null, from: d.from ?? null });
            const root = section.current;
            if (!root) return;
            const lenis = getLenis();
            const focus = () => heading.current?.focus({ preventScroll: true });
            if (lenis && !calm) lenis.scrollTo(root, { offset: -24, duration: 1.1, onComplete: focus });
            else {
                root.scrollIntoView({ block: "start" });
                focus();
            }
        };
        window.addEventListener(FILTER_EVENT, on);
        return () => window.removeEventListener(FILTER_EVENT, on);
    });

    const backToTech = () => {
        if (from) window.dispatchEvent(new CustomEvent(TECH_SELECT_EVENT, { detail: from }));
        const t = document.getElementById("teknologi");
        const lenis = getLenis();
        if (t) lenis ? lenis.scrollTo(t, { duration: 1.1 }) : t.scrollIntoView({ block: "start" });
        setTimeout(() => document.getElementById(`tab-${from ?? "web"}`)?.focus({ preventScroll: true }), 80);
    };

    // Escape dua tahap: dialog menutup detail lebih dulu; Escape berikutnya di section menutup folder
    const onSectionKey = (e: React.KeyboardEvent) => {
        if (e.key !== "Escape" || openIdRef.current || e.defaultPrevented || !scope) return;
        if ((e.target as HTMLElement).closest("dialog")) return;
        e.preventDefault();
        closeFolder();
    };

    // batalkan tween saat unmount / perubahan tema / pause
    useEffect(() => () => killTween(), []);
    useEffect(() => {
        if (calm) killTween();
    }, [calm]);

    const imgs = open ? imagesOf(open) : [];
    const totalText = (n: number) => `${n} proyek`;

    return (
        <section id="proyek" ref={section} aria-labelledby="proyek-title" onKeyDown={onSectionKey} className={`wrap relative py-20 md:py-28 ${calm ? "pf-calm" : ""}`}>
            <p className="sr-only" aria-live="polite">
                {announce}
            </p>

            {!scope ? (
                /* ───────── tampilan awal: empat folder ───────── */
                <div>
                    <div className="flex flex-wrap items-end gap-x-8 gap-y-2">
                        <h2 id="proyek-title" ref={heading} tabIndex={-1} className="display h-section text-ivory outline-none">
                            Proyek
                            <Dot />
                        </h2>
                        <p className="mb-[0.6em] text-[clamp(1.25rem,2vw,1.9rem)] font-extrabold text-ivory">{totalText(all.length)}</p>
                    </div>

                    <div className="relative mt-4 md:mt-6">
                        {!hinted && (
                            <p aria-hidden className="pointer-events-none absolute left-[11%] -top-3 hidden -rotate-6 font-hand text-[1.5rem] text-ivory/85 lg:block">
                                buka folder
                                <svg viewBox="0 0 30 30" className="ml-1 inline-block h-6 w-6 translate-y-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                                    <path d="M22 3c-6 4-10 12-10 22M12 25l-5-6M12 25l5-5" />
                                </svg>
                            </p>
                        )}
                        <ul className="grid grid-cols-2 gap-x-[4%] gap-y-6 pt-[9%] sm:gap-y-10 lg:grid-cols-4 lg:gap-x-[2.6%] lg:pt-[5.5%]">
                            {TECH.map((t, i) => (
                                <li key={t.id} className="pt-2">
                                    <Folder
                                        c={t.id}
                                        index={i}
                                        label={t.label}
                                        count={byGroup[t.id].length}
                                        shots={byGroup[t.id]}
                                        peek={peek === t.id}
                                        onPeek={(v) => setPeek((p) => (v ? t.id : p === t.id ? null : p))}
                                        onOpen={(el) => openScope(t.id, el)}
                                    />
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="mt-10 flex min-h-12 flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-ivory/25 pt-5">
                        {/* petunjuk noninteraktif: nama foto yang sedang mengintip */}
                        <p aria-hidden className="flex min-h-7 flex-wrap gap-x-8 gap-y-1 font-display text-[1.1rem] font-extrabold text-ivory">
                            {peek && !calm ? byGroup[peek].slice(0, 3).map((w) => <span key={w.id}>{w.short}</span>) : null}
                        </p>
                        <button
                            type="button"
                            data-see-all
                            aria-expanded={false}
                            aria-controls="proyek-isi"
                            onClick={(e) => openScope("all", e.currentTarget)}
                            className="inline-flex min-h-11 items-center gap-2 border-b-2 border-orange text-[clamp(1.05rem,1.3vw,1.25rem)] font-extrabold text-orange"
                        >
                            Lihat semua proyek <ArrowNE />
                        </button>
                    </div>
                </div>
            ) : (
                /* ───────── folder terbuka ───────── */
                <div>
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
                        <div className="flex items-center gap-4">
                            <span aria-hidden data-head-icon data-flip-id={`folder-${scope}`} className="pf-folder block !w-[clamp(4.5rem,8vw,7rem)] shrink-0" data-c={scope}>
                                <span className="pf-back pf-tex" />
                                <span className="pf-tab pf-tex" />
                                <span className="pf-papers" />
                                <span className="pf-front pf-tex" />
                            </span>
                            <h2 id="proyek-title" ref={heading} tabIndex={-1} className="display text-[clamp(2.6rem,6vw,5rem)] leading-[0.9] text-ivory outline-none">
                                <span className="sr-only">Proyek: </span>
                                {scopeLabel}
                                <Dot />
                            </h2>
                            <p className="text-[clamp(1.1rem,1.7vw,1.6rem)] font-extrabold text-ivory">
                                {tech || list.length !== (scope === "all" ? all.length : byGroup[scope].length)
                                    ? `${list.length} dari ${scope === "all" ? all.length : byGroup[scope].length} proyek`
                                    : totalText(list.length)}
                            </p>
                        </div>
                        <div role="group" aria-label="Pindah kategori" className="flex flex-wrap items-center gap-x-3 gap-y-4 pt-2">
                            {TECH.filter((t) => t.id !== scope).map((t) => (
                                <button
                                    key={t.id}
                                    type="button"
                                    data-head-anim
                                    data-chip={t.id}
                                    data-c={t.id}
                                    disabled={byGroup[t.id].length === 0}
                                    onClick={() => switchScope(t.id)}
                                    aria-label={`${t.label}, ${byGroup[t.id].length} proyek`}
                                    className="pf-chip"
                                >
                                    {t.label}
                                </button>
                            ))}
                            <span aria-hidden data-head-anim className="mx-1 hidden h-8 w-px bg-ivory/30 sm:block" />
                            <button
                                type="button"
                                data-head-anim
                                onClick={closeFolder}
                                aria-expanded
                                aria-controls="proyek-isi"
                                className="inline-flex min-h-11 items-center gap-2 border-b-2 border-orange font-display text-[clamp(1.05rem,1.3vw,1.25rem)] font-extrabold text-orange"
                            >
                                Tutup folder <IconX className="h-4 w-4" />
                            </button>
                        </div>
                    </div>

                    {(tech || from) && (
                        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
                            {tech && (
                                <p className="inline-flex flex-wrap items-center gap-3 text-[0.95rem] font-semibold text-ivory">
                                    <span>
                                        Filter teknologi: <strong>{tech}</strong>
                                    </span>
                                    <button type="button" onClick={() => setTech(null)} className="link-u inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap font-bold text-orange">
                                        Hapus filter <IconX className="h-3.5 w-3.5" />
                                    </button>
                                </p>
                            )}
                            {from && (
                                <button type="button" onClick={backToTech} className="link-u min-h-11 text-[0.95rem] text-ivory">
                                    <ArrowUp className="mr-1" /> Kembali ke Teknologi · {LABEL[from]}
                                </button>
                            )}
                        </div>
                    )}

                    <div id="proyek-isi" className="mt-10 md:mt-12">
                        {list.length ? (
                            <ul className="grid grid-cols-1 gap-x-[clamp(1rem,3vw,3rem)] gap-y-[clamp(1.5rem,3vw,3rem)] min-[360px]:grid-cols-2 lg:mx-auto lg:max-w-[min(100%,72rem)] lg:grid-cols-3 lg:px-[4%]">
                                {list.map((w) => (
                                    <Polaroid key={w.id} w={w} onOpen={(el) => openDetail(w.id, el)} />
                                ))}
                            </ul>
                        ) : (
                            <div className="border-y border-hairline py-8">
                                <p className="font-semibold text-ivory">Belum ada proyek publik {tech ? `dengan ${tech}` : "di kategori ini"}.</p>
                                <button type="button" onClick={() => (tech ? setTech(null) : switchScope("all"))} className="link-u mt-2 min-h-11 text-ivory">
                                    Kembali ke semua proyek
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ───────── detail (dialog native: fokus terkurung, latar inert) ───────── */}
            <dialog
                ref={dialog}
                className="sheet pf-sheet"
                data-lenis-prevent
                aria-labelledby="proyek-detail-title"
                onCancel={(e) => {
                    e.preventDefault();
                    closeDetail();
                }}
                onClick={(e) => e.target === e.currentTarget && closeDetail()}
            >
                {open && (
                    <div className="grid min-h-full place-items-center p-0 md:p-8" onClick={(e) => e.target === e.currentTarget && closeDetail()}>
                        <div className="sheet-panel relative grid min-h-[100dvh] w-full max-w-6xl content-start gap-8 border-hairline bg-petrol-hi px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(4.5rem,calc(env(safe-area-inset-top)+3.5rem))] shadow-[0_40px_90px_-30px_var(--shade)] md:min-h-0 md:grid-cols-[1.15fr_1fr] md:items-center md:gap-12 md:rounded-[18px] md:border md:border-[#2a6b70]/70 md:p-12">
                            <div>
                                <div className="paper -rotate-2 rounded-[4px] p-[3.5%] pb-[9%]">
                                    <div data-flip-id={`photo-${open.id}`} className="pf-photo">
                                        <Cover key={`${open.id}-${shot}`} w={open} src={imgs[shot]} eager />
                                    </div>
                                    <p aria-hidden className="display mt-3 px-1 text-[clamp(1.4rem,2.4vw,2.2rem)] leading-none text-[#13232b]">
                                        {open.short}
                                    </p>
                                </div>
                                {imgs.length > 1 && (
                                    <div role="group" aria-label="Pilih gambar" className="mt-6 flex flex-wrap justify-center gap-4">
                                        {imgs.map((src, i) => (
                                            <button
                                                key={src}
                                                type="button"
                                                onClick={() => setShot(i)}
                                                aria-pressed={i === shot}
                                                aria-label={`Gambar ${i + 1} dari ${imgs.length}`}
                                                className={`relative h-16 w-24 overflow-hidden rounded-[6px] border-2 ${i === shot ? "border-orange" : "border-ivory/70"}`}
                                            >
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <div className="flex flex-col">
                                <h3 id="proyek-detail-title" data-detail-anim className="display break-words text-[clamp(2.4rem,5vw,4.6rem)] uppercase leading-[0.9] text-ivory">
                                    {open.short}
                                    <Dot />
                                </h3>
                                <p data-detail-anim className="mt-4 text-[clamp(1.05rem,1.4vw,1.3rem)] font-semibold leading-snug text-ivory">
                                    {firstSentence(open.description)}
                                </p>
                                {restOf(open.description) && (
                                    <p data-detail-anim className="mt-3 text-[0.95rem] leading-relaxed text-ivory/75">
                                        {restOf(open.description)}
                                    </p>
                                )}
                                <dl data-detail-anim className="mt-6 text-[clamp(0.98rem,1.2vw,1.15rem)]">
                                    {open.role && (
                                        <div className="grid grid-cols-[7.5rem_1fr] gap-4 border-b border-ivory/25 py-3">
                                            <dt className="font-extrabold text-ivory">Peran</dt>
                                            <dd className="text-ivory/90">{open.role}</dd>
                                        </div>
                                    )}
                                    {open.tech.length > 0 && (
                                        <div className="grid grid-cols-[7.5rem_1fr] gap-4 border-b border-ivory/25 py-3">
                                            <dt className="font-extrabold text-ivory">Teknologi</dt>
                                            <dd className="text-ivory/90">{open.tech.join(" · ")}</dd>
                                        </div>
                                    )}
                                    {open.groups?.length ? (
                                        <div className="grid grid-cols-[7.5rem_1fr] gap-4 border-b border-ivory/25 py-3">
                                            <dt className="font-extrabold text-ivory">Kategori</dt>
                                            <dd className="text-ivory/90">{open.groups.map((g) => LABEL[g]).join(" · ")}</dd>
                                        </div>
                                    ) : null}
                                </dl>
                                {(isPublicUrl(open.demo) || isPublicUrl(open.link)) && (
                                    <div data-detail-anim className="mt-8 flex flex-wrap gap-4">
                                        {isPublicUrl(open.demo) && (
                                            <a href={open.demo} target="_blank" rel="noopener noreferrer" className="pill pill-cta min-h-12 px-7 text-[1.1rem]">
                                                Demo <ArrowNE />
                                            </a>
                                        )}
                                        {isPublicUrl(open.link) && (
                                            <a
                                                href={open.link}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className={`pill min-h-12 px-7 text-[1.1rem] ${isPublicUrl(open.demo) ? "bg-[#f4ecd7] text-[#13232b]" : "pill-cta"}`}
                                            >
                                                GitHub <ArrowNE />
                                            </a>
                                        )}
                                    </div>
                                )}
                            </div>
                            <button
                                ref={closeBtn}
                                type="button"
                                onClick={() => closeDetail()}
                                aria-label="Tutup detail proyek"
                                className="absolute right-4 top-[max(0.75rem,env(safe-area-inset-top))] inline-flex min-h-11 items-center gap-2 px-2 font-display text-[1.1rem] font-extrabold text-ivory hover:text-orange md:right-6 md:top-5"
                            >
                                Tutup <IconX className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                )}
            </dialog>
        </section>
    );
}
