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
        open: wide ? { width: 290, height: 430 } : { width: Math.min(276, innerWidth - 24), height: 410 },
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
    const [progress, setProgress] = useState(0);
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
            setProgress((i + frac) / SECTIONS.length);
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
        if (open) t = setTimeout(() => firstItem.current?.focus({ preventScroll: true }), d * 600);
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
    const bare = cur.id === "pengalaman" && !open;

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
                    {/* tali lanyard dari tepi atas layar */}
                    {/* di seksi Pengalaman tali disembunyikan: lanyard fisik di seksi itu satu-satunya tali */}
                    <div aria-hidden className={`strap h-5 w-3 rounded-b-sm shadow-[2px_0_6px_rgb(0_0_0/0.25)] transition-opacity duration-500 lg:h-14 lg:w-4 ${bare ? "opacity-0" : ""}`} />
                    {/* klip baja */}
                    <div aria-hidden className={`relative -mt-1 h-5 w-6 transition-opacity duration-500 lg:h-6 lg:w-7 ${bare ? "opacity-0" : ""}`}>
                        <div className="absolute inset-x-1 top-0 h-3 rounded-t-md border-[3px] border-b-0 border-[#a7afb1]" />
                        <div className="absolute inset-x-[5px] top-2 h-4 rounded-[5px] bg-[linear-gradient(90deg,#7c8587,#e5e9e8_45%,#9aa3a5_60%,#6b7476)] shadow-[0_3px_6px_rgb(0_0_0/0.35)] lg:inset-x-[6px] lg:h-5" />
                    </div>
                    <div className="-mt-1 [perspective:1100px]">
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
                                className="navcard absolute inset-0 flex cursor-pointer flex-col items-center rounded-[11px] px-1.5 pb-1.5 pt-1 [backface-visibility:hidden] transition-[filter] hover:brightness-110 lg:rounded-[14px] lg:px-2.5 lg:pb-2.5 lg:pt-2"
                            >
                                <span aria-hidden className="h-1 w-5 rounded-full bg-black/40 shadow-[inset_0_1px_2px_rgb(0_0_0/0.6)] lg:h-1.5 lg:w-7" />
                                <span aria-hidden className="mt-1 flex w-full items-center justify-between text-[0.5rem] font-extrabold tracking-[0.1em] lg:mt-1.5 lg:text-[0.6rem] lg:tracking-[0.16em]">
                                    <span className="rounded-[3px] bg-ivory px-1 text-petrol">ID:</span>
                                    {/* petunjuk menu: terlihat tanpa hover */}
                                    <span className="flex items-center gap-1 text-ivory/80">
                                        <svg viewBox="0 0 12 10" className="h-2 w-2.5 lg:h-2.5 lg:w-3" fill="currentColor">
                                            <rect width="12" height="2" rx="1" />
                                            <rect y="4" width="12" height="2" rx="1" />
                                            <rect y="8" width="12" height="2" rx="1" />
                                        </svg>
                                        <span className="hidden lg:inline">MENU</span>
                                    </span>
                                </span>
                                <span aria-hidden className="relative mt-auto block h-[1.85rem] w-full overflow-hidden lg:h-[3rem]">
                                    <span ref={num} className="display display-wide absolute inset-x-0 bottom-0 block text-center text-[1.95rem] leading-[0.95] lg:text-[3.2rem]">
                                        {pad(active)}
                                    </span>
                                </span>
                                <span aria-hidden className="mt-0.5 block w-full truncate text-center text-[0.48rem] font-extrabold uppercase tracking-[0.06em] lg:text-[0.68rem] lg:tracking-[0.12em]">
                                    {cur.label}
                                </span>
                                <span aria-hidden className="relative mt-1 block h-2.5 w-full text-ivory/35 lg:mt-1.5 lg:h-5">
                                    <span className="barcode absolute inset-0" />
                                    <span className="barcode absolute inset-y-0 left-0 text-[#ff6035] transition-[width] duration-300" style={{ width: `${Math.max(4, progress * 100)}%` }} />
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
                                className="navcard absolute inset-0 flex flex-col rounded-[18px] p-4 [backface-visibility:hidden] [transform:rotateY(180deg)] lg:p-5"
                            >
                                <div className="flex items-center justify-between">
                                    <span className="rounded-[4px] bg-ivory px-1.5 py-0.5 text-[0.7rem] font-black tracking-wider text-petrol">ID: MENU</span>
                                    <button
                                        type="button"
                                        onClick={() => close()}
                                        aria-label="Tutup menu"
                                        className="grid h-10 w-10 place-items-center rounded-full bg-black/25 transition-colors hover:bg-cta hover:text-ink"
                                    >
                                        <IconX />
                                    </button>
                                </div>
                                <ul className="mt-3 flex-1">
                                    {SECTIONS.map((s, i) => (
                                        <li key={s.id}>
                                            <button
                                                ref={i === 0 ? firstItem : undefined}
                                                type="button"
                                                onClick={() => go(s.id)}
                                                aria-current={i === active ? "location" : undefined}
                                                className={`group flex min-h-11 w-full items-baseline gap-3 border-b border-ivory/12 py-1.5 text-left transition-colors ${
                                                    i === active ? "text-orange" : "text-ivory hover:text-orange"
                                                }`}
                                            >
                                                <span className="font-mono text-[0.7rem] text-ivory/60">{pad(i)}</span>
                                                <span className="display text-[1.55rem] leading-none lg:text-[1.7rem]">{s.label}</span>
                                                {i === active && (
                                                    <span className="ml-auto text-[0.62rem] font-bold uppercase tracking-[0.12em]">
                                                        di sini <span aria-hidden>●</span>
                                                    </span>
                                                )}
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                                <div className="mt-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                                    <button
                                        type="button"
                                        onClick={(e) => toggleTheme({ x: e.clientX, y: e.clientY })}
                                        className="pill min-h-9 bg-black/25 px-3 py-1.5 text-xs text-ivory hover:bg-black/40"
                                    >
                                        <ThemeIcon dark={theme === "dark"} /> {themeTargetLabel(theme)}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setMotionPaused(!paused)}
                                        aria-pressed={paused}
                                        className="min-h-9 text-xs font-bold text-ivory/80 hover:text-ivory"
                                    >
                                        {paused ? "Putar animasi" : "Jeda animasi"}
                                    </button>
                                    <button type="button" onClick={() => go("top")} className="inline-flex min-h-9 items-center gap-1 text-xs font-bold text-ivory/80 hover:text-ivory">
                                        Ke atas <ArrowUp />
                                    </button>
                                </div>
                                <a href={`mailto:${profile.contacts.email}`} className="pill pill-cta mt-3 justify-center px-3 py-2 text-sm">
                                    Kirim email <ArrowNE />
                                </a>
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
