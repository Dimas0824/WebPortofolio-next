"use client";
import gsap from "gsap";
import { useCallback, useEffect, useRef, useState } from "react";
import profile from "@/content/profile";
import { MOTION_EVENT, isMotionPaused, setMotionPaused } from "@/lib/mascot";
import { isStaticMode } from "@/lib/media";
import { scrollToTarget } from "@/lib/scroll";
import { THEME_EVENT, type Theme, currentTheme, themeTargetLabel, toggleTheme } from "@/lib/theme";
import { ArrowNE, ArrowUp, IconX } from "./ui";

const SECTIONS = [
    { id: "tentang", label: "Tentang" },
    { id: "proyek", label: "Proyek" },
    { id: "pengalaman", label: "Pengalaman" },
    { id: "teknologi", label: "Teknologi" },
    { id: "kontak", label: "Kontak" },
] as const;

const pad = (n: number) => String(n + 1).padStart(2, "0");
/** garis baca: seksi aktif = seksi terakhir yang judulnya sudah melewati 40% tinggi layar */
const LINE = 0.4;

/** ukuran kartu: ringkas di bawah 1024px supaya tidak menutupi konten */
const sizes = () => {
    const wide = innerWidth >= 1024;
    return {
        closed: wide ? { width: 112, height: 154 } : { width: 66, height: 92 },
        // Sisakan ruang untuk gantungan dan margin bawah, termasuk saat ponsel mendatar.
        open: {
            width: Math.min(wide ? 316 : 296, innerWidth - 24),
            height: Math.min(wide ? 464 : 444, innerHeight - (wide ? 84 : 44)),
        },
    };
};

/**
 * Navigasi setelah hero: ID badge yang menggantung di lanyard.
 * Satu indeks aktif mengendalikan nomor, nama bagian, tanda di menu, dan barcode.
 * Seluruh kartu adalah tombol menu; dibuka -> kartu dibalik & melebar dari gantungan.
 */
export default function LanyardNav() {
    const root = useRef<HTMLDivElement>(null);
    const swing = useRef<HTMLDivElement>(null);
    const card = useRef<HTMLDivElement>(null);
    const num = useRef<HTMLSpanElement>(null);
    const firstItem = useRef<HTMLButtonElement>(null);
    const frontBtn = useRef<HTMLButtonElement>(null);
    const menu = useRef<HTMLDivElement>(null);
    const [active, setActive] = useState(0);
    const progress = useRef<HTMLSpanElement>(null);
    const [open, setOpen] = useState(false);
    const [shown, setShown] = useState(false);
    const [theme, setTheme] = useState<Theme>("dark");
    const [paused, setPaused] = useState(false);
    const prevActive = useRef(0);

    useEffect(() => {
        setTheme(currentTheme());
        setPaused(isMotionPaused());
        const onTheme = (e: Event) => setTheme((e as CustomEvent<Theme>).detail);
        const onMotion = (e: Event) => setPaused((e as CustomEvent<boolean>).detail);
        window.addEventListener(THEME_EVENT, onTheme);
        window.addEventListener(MOTION_EVENT, onMotion);
        return () => {
            window.removeEventListener(THEME_EVENT, onTheme);
            window.removeEventListener(MOTION_EVENT, onMotion);
        };
    }, []);

    // tampil/sembunyi + indeks aktif + progres (satu perhitungan, dari posisi scroll)
    useEffect(() => {
        const el = root.current;
        if (!el) return;
        const still = isStaticMode();
        gsap.set(el, { yPercent: -140, autoAlpha: 0 });
        let visible = false;
        let raf = 0;
        let lastWidth = -1;

        const measure = () => {
            raf = 0;
            const y = window.scrollY;
            const hero = document.getElementById("top");
            const past = hero ? y > hero.offsetHeight * 0.78 : y > 400;
            if (past !== visible) {
                visible = past;
                setShown(past);
                if (past) gsap.to(el, { yPercent: 0, autoAlpha: 1, duration: still ? 0 : 1.2, ease: "elastic.out(1, 0.5)", overwrite: true });
                else {
                    setOpen(false);
                    gsap.to(el, { yPercent: -140, autoAlpha: 0, duration: still ? 0 : 0.4, ease: "power3.in", overwrite: true });
                }
            }
            const line = y + innerHeight * LINE;
            const tops = SECTIONS.map((s) => {
                const sec = document.getElementById(s.id);
                return sec ? sec.getBoundingClientRect().top + y : Infinity;
            });
            let i = 0;
            for (let k = 0; k < tops.length; k++) if (tops[k] <= line) i = k;
            // dasar halaman: Kontak pendek, tetap jadi aktif
            const atEnd = y + innerHeight >= document.documentElement.scrollHeight - 4;
            if (atEnd) i = SECTIONS.length - 1;
            const start = tops[i];
            const end = i + 1 < tops.length ? tops[i + 1] : document.documentElement.scrollHeight;
            const frac = atEnd ? 1 : Math.max(0, Math.min(1, (line - start) / Math.max(1, end - start)));
            setActive(i);
            // Barcode tidak perlu merender ulang seluruh menu untuk tiap piksel scroll.
            const width = Math.max(4, Math.round(((i + frac) / SECTIONS.length) * 100));
            if (progress.current && width !== lastWidth) {
                progress.current.style.clipPath = `inset(0 ${100 - width}% 0 0)`;
                lastWidth = width;
            }
        };
        const onScroll = () => {
            if (!raf) raf = requestAnimationFrame(measure);
        };
        measure();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        window.addEventListener("hashchange", onScroll);
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
            window.removeEventListener("hashchange", onScroll);
        };
    }, []);

    // berganti bagian: nomor bergulir singkat, tali berayun kecil lalu diam
    useEffect(() => {
        if (prevActive.current === active) return;
        const dir = active > prevActive.current ? 1 : -1;
        prevActive.current = active;
        if (isStaticMode() || !num.current) return;
        gsap.fromTo(num.current, { yPercent: 70 * dir, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.4, ease: "back.out(1.8)" });
        if (swing.current && !open) gsap.fromTo(swing.current, { rotation: -3 * dir }, { rotation: 0, duration: 1.1, ease: "elastic.out(1, 0.35)", overwrite: true });
    }, [active, open]);

    // ukuran kartu tertutup mengikuti lebar layar
    useEffect(() => {
        const fit = () => {
            if (!card.current) return;
            const s = sizes();
            gsap.set(card.current, openRef.current ? s.open : s.closed);
        };
        fit();
        window.addEventListener("resize", fit);
        return () => window.removeEventListener("resize", fit);
    }, []);
    const openRef = useRef(false);
    openRef.current = open;

    // buka/tutup: kartu dibalik & melebar dari titik gantungan
    useEffect(() => {
        const c = card.current;
        if (!c) return;
        const s = sizes();
        const d = isStaticMode() ? 0 : 0.6;
        if (swing.current) gsap.set(swing.current, { rotation: 0 });
        gsap.to(c, { ...(open ? s.open : s.closed), rotateY: open ? 180 : 0, duration: d, ease: "expo.inOut", overwrite: true });
        let t: ReturnType<typeof setTimeout> | undefined;
        if (open) {
            menu.current?.firstElementChild?.scrollTo(0, 0);
            t = setTimeout(() => firstItem.current?.focus({ preventScroll: true }), d * 600);
        }
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setOpen(false);
                frontBtn.current?.focus({ preventScroll: true });
            }
        };
        if (open) window.addEventListener("keydown", onKey);
        return () => {
            clearTimeout(t);
            window.removeEventListener("keydown", onKey);
        };
    }, [open]);

    const close = useCallback((refocus = true) => {
        setOpen(false);
        if (refocus) frontBtn.current?.focus({ preventScroll: true });
    }, []);

    const go = useCallback((id: string) => {
        setOpen(false);
        scrollToTarget(`#${id}`);
        // fokus pindah ke judul tujuan (keyboard & pembaca layar)
        const h = document.querySelector<HTMLElement>(`#${id} h2, #${id} h1`);
        if (h) {
            h.setAttribute("tabindex", "-1");
            setTimeout(() => h.focus({ preventScroll: true }), 50);
        }
    }, []);

    const cur = SECTIONS[active] ?? SECTIONS[0];

    return (
        <>
            {open && <div className="fixed inset-0 z-[59]" onClick={() => close(false)} aria-hidden />}
            <div
                ref={root}
                className="invisible fixed right-[max(12px,2.6vw)] top-0 z-[60]"
                aria-hidden={!shown}
                inert={!shown}
            >
                <div ref={swing} className="flex flex-col items-center" style={{ transformOrigin: "50% 0%" }}>
                    {/* tali lanyard dari tepi atas layar: selalu tampil, tanpa tali kartu terlihat melayang */}
                    <div aria-hidden className="pointer-events-none relative z-10 flex h-8 flex-col items-center lg:h-[72px]">
                        <span className="strap flex w-3 flex-1 items-center overflow-hidden rounded-b-sm lg:w-5">
                            <span className="display hidden rotate-180 whitespace-nowrap text-[0.65rem] text-[#41180c] [writing-mode:vertical-rl] lg:block">ID: Samid</span>
                        </span>
                        <svg viewBox="0 0 32 36" className="-mb-[9px] -mt-1 w-5 drop-shadow-sm lg:-mb-3 lg:w-8">
                            <defs>
                                <linearGradient id="nav-steel">
                                    <stop stopColor="#526064" />
                                    <stop offset=".25" stopColor="#eef4ed" />
                                    <stop offset=".54" stopColor="#849194" />
                                    <stop offset=".8" stopColor="#e1e4df" />
                                    <stop offset="1" stopColor="#4d585b" />
                                </linearGradient>
                            </defs>
                            <path d="M5 2h22c3 0 3 13-11 13S2 2 5 2Z" fill="none" stroke="url(#nav-steel)" strokeWidth="3" />
                            <path d="M13 14h6v6h-6z" fill="url(#nav-steel)" />
                            <rect x="10" y="18" width="12" height="17" rx="3" fill="url(#nav-steel)" stroke="#526064" strokeWidth=".7" />
                            <circle cx="16" cy="23" r="1.5" fill="#47565a" />
                        </svg>
                    </div>
                    <div className="[perspective:1100px]">
                        <div ref={card} className="relative [transform-style:preserve-3d]" style={{ width: 112, height: 154 }}>
                            {/* depan: seluruh kartu = tombol menu */}
                            <button
                                ref={frontBtn}
                                type="button"
                                onClick={() => setOpen(true)}
                                aria-expanded={open}
                                aria-controls="lanyard-menu"
                                aria-label={`Buka menu navigasi. Sekarang di ${pad(active)} ${cur.label}`}
                                tabIndex={open ? -1 : 0}
                                className="navcard group absolute inset-0 flex flex-col items-center overflow-hidden rounded-[9px] px-1.5 pb-1.5 pt-3 [backface-visibility:hidden] lg:rounded-[14px] lg:px-3 lg:pb-3 lg:pt-5"
                            >
                                <span aria-hidden className="flex w-full items-center justify-between">
                                    <span className="nav-id display display-wide text-[0.6rem] lg:text-[0.85rem]">ID:</span>
                                    {/* petunjuk menu: terlihat tanpa hover */}
                                    <span className="flex items-center gap-1 text-[0.6rem] font-extrabold tracking-wider transition-colors group-hover:text-orange group-focus-visible:text-orange">
                                        <svg viewBox="0 0 12 10" className="h-2 w-2.5 lg:h-2.5 lg:w-3" fill="currentColor">
                                            <rect width="12" height="2" rx="1" />
                                            <rect y="4" width="12" height="2" rx="1" />
                                            <rect y="8" width="12" height="2" rx="1" />
                                        </svg>
                                        <span className="hidden lg:inline">MENU</span>
                                    </span>
                                </span>
                                <span aria-hidden className="relative mt-auto block h-[1.85rem] w-full overflow-hidden lg:h-[3.25rem]">
                                    <span ref={num} className="display display-wide absolute inset-x-0 bottom-0 block text-center text-[1.95rem] lg:text-[3.4rem]">
                                        {pad(active)}
                                        <span className="ml-[0.04em] inline-block size-[0.16em] rounded-full bg-cta" />
                                    </span>
                                </span>
                                <span aria-hidden className="mt-0.5 block w-full text-center text-[0.55rem] font-extrabold uppercase tracking-[0.03em] max-lg:font-display max-lg:[font-variation-settings:'wdth'_72] lg:text-[0.64rem] lg:tracking-[0.08em]">
                                    {cur.label}
                                </span>
                                <span aria-hidden className="relative mt-1 block h-2.5 w-full text-ivory/55 lg:mt-2 lg:h-4">
                                    <span className="barcode absolute inset-0" />
                                    <span ref={progress} className="barcode absolute inset-0 text-cta" />
                                </span>
                            </button>
                            {/* belakang = menu */}
                            <div
                                ref={menu}
                                id="lanyard-menu"
                                role="dialog"
                                aria-label="Menu navigasi"
                                inert={!open}
                                onBlur={(e) => {
                                    // Tab keluar dari menu -> tutup tanpa merebut fokus
                                    if (open && !menu.current?.contains(e.relatedTarget as Node)) close(false);
                                }}
                                className="navcard absolute inset-0 overflow-hidden rounded-[18px] pb-1 pt-4 [backface-visibility:hidden] [transform:rotateY(180deg)] lg:pt-5"
                            >
                                <div data-lenis-prevent className="flex h-full flex-col overflow-y-auto overscroll-contain px-5 pb-4 pt-1 lg:px-6 lg:pb-5">
                                    <div className="flex items-center justify-between">
                                        <span className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em]">
                                            <span className="nav-id display display-wide text-lg">ID:</span> Menu
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => close()}
                                            aria-label="Tutup menu"
                                            className="grid size-10 place-items-center rounded-full border border-ivory/20 transition-colors hover:bg-ivory hover:text-petrol"
                                        >
                                            <IconX className="size-5" />
                                        </button>
                                    </div>
                                    <ul className="mt-2 grid min-h-[220px] flex-1 auto-rows-fr">
                                        {SECTIONS.map((s, i) => (
                                            <li key={s.id}>
                                                <button
                                                    ref={i === 0 ? firstItem : undefined}
                                                    type="button"
                                                    onClick={() => go(s.id)}
                                                    aria-current={i === active ? "location" : undefined}
                                                    className={`flex size-full items-center gap-3 border-b border-hairline text-left transition-colors ${
                                                        i === active ? "text-orange" : "text-ivory hover:text-orange"
                                                    }`}
                                                >
                                                    <span className={`font-mono text-xs font-bold ${i === active ? "" : "text-muted"}`}>{pad(i)}</span>
                                                    <span className="display text-[1.65rem] lg:text-[1.85rem]">{s.label}</span>
                                                    {i === active && (
                                                        <svg aria-hidden viewBox="0 0 40 24" className="ml-auto w-8 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                                                            <path d="M37 5Q30 18 5 13M14 5L3 13L14 21" />
                                                        </svg>
                                                    )}
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                    <div className="my-2 flex min-h-11 items-center justify-between text-xs font-bold">
                                        <button
                                            type="button"
                                            onClick={(e) => toggleTheme({ x: e.clientX, y: e.clientY })}
                                            className="inline-flex min-h-11 items-center gap-1.5 transition-colors hover:text-orange"
                                        >
                                            <ThemeIcon dark={theme === "dark"} className="size-4" /> {themeTargetLabel(theme)}
                                        </button>
                                        <span aria-hidden className="h-4 w-px bg-ivory/20" />
                                        <button
                                            type="button"
                                            onClick={() => setMotionPaused(!paused)}
                                            aria-pressed={paused}
                                            className="inline-flex min-h-11 items-center gap-1.5 transition-colors hover:text-orange"
                                        >
                                            <svg aria-hidden className="size-4" viewBox="0 0 16 16" fill="currentColor">
                                                <path d={paused ? "M3 2L14 8L3 14Z" : "M3 2H6V14H3ZM10 2H13V14H10Z"} />
                                            </svg>
                                            {paused ? "Putar animasi" : "Jeda animasi"}
                                        </button>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <a href={`mailto:${profile.contacts.email}`} className="pill pill-cta min-h-11 flex-1 justify-center px-3 py-2 text-sm">
                                            Kirim email <ArrowNE />
                                        </a>
                                        <button type="button" onClick={() => go("top")} aria-label="Ke atas" title="Ke atas" className="grid size-11 place-items-center rounded-full border border-ivory/25 text-xl transition-colors hover:bg-ivory hover:text-petrol">
                                            <ArrowUp />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

export function ThemeIcon({ dark, className = "h-[1em] w-[1em]" }: { dark: boolean; className?: string }) {
    return dark ? (
        <svg aria-hidden viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <circle cx="12" cy="12" r="4.5" />
            <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
        </svg>
    ) : (
        <svg aria-hidden viewBox="0 0 24 24" className={className} fill="currentColor">
            <path d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1Z" />
        </svg>
    );
}
