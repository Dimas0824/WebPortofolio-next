"use client";
import gsap from "gsap";
import { useCallback, useEffect, useRef, useState } from "react";
import profile from "@/content/profile";
import { isStaticMode } from "@/lib/media";
import { scrollToTarget } from "@/lib/scroll";
import { THEME_EVENT, type Theme, currentTheme, toggleTheme } from "@/lib/theme";
import { ArrowNE, IconX } from "./ui";

const SECTIONS = [
    { id: "tentang", label: "Tentang" },
    { id: "proyek", label: "Proyek" },
    { id: "pengalaman", label: "Pengalaman" },
    { id: "teknologi", label: "Teknologi" },
    { id: "kontak", label: "Kontak" },
] as const;

const pad = (n: number) => String(n + 1).padStart(2, "0");

/**
 * Navigasi setelah hero: ID badge yang menggantung di lanyard.
 * Jatuh dari atas saat hero terlewati, berayun mengikuti kecepatan scroll,
 * barcode = progres halaman. Klik -> badge dibalik & membesar jadi menu.
 */
export default function LanyardNav() {
    const root = useRef<HTMLDivElement>(null);
    const swing = useRef<HTMLDivElement>(null);
    const card = useRef<HTMLDivElement>(null);
    const num = useRef<HTMLSpanElement>(null);
    const firstItem = useRef<HTMLButtonElement>(null);
    const frontBtn = useRef<HTMLButtonElement>(null);
    const [active, setActive] = useState(0);
    const [progress, setProgress] = useState(0);
    const [open, setOpen] = useState(false);
    const [shown, setShown] = useState(false);
    const [theme, setTheme] = useState<Theme>("teal");
    const prevActive = useRef(0);
    const openRef = useRef(false);
    openRef.current = open;

    useEffect(() => {
        setTheme(currentTheme());
        const on = (e: Event) => setTheme((e as CustomEvent<Theme>).detail);
        window.addEventListener(THEME_EVENT, on);
        return () => window.removeEventListener(THEME_EVENT, on);
    }, []);

    // tampil/sembunyi, progres, seksi aktif, ayunan
    useEffect(() => {
        const el = root.current;
        const sw = swing.current;
        if (!el || !sw) return;
        const still = isStaticMode();
        gsap.set(el, { yPercent: -140, autoAlpha: 0 });
        const rot = gsap.quickTo(sw, "rotation", { duration: 1.1, ease: "elastic.out(1, 0.32)" });
        let lastY = window.scrollY;
        let visible = false;
        let idle: ReturnType<typeof setTimeout>;
        // yo-yo: badge naik bersembunyi saat menggulir ke bawah, turun lagi saat berhenti/naik
        let tucked = false;
        let tuckT: ReturnType<typeof setTimeout>;
        const tuck = (t: boolean) => {
            if (tucked === t || !visible) return;
            tucked = t;
            gsap.to(
                el,
                t
                    ? { yPercent: -125, autoAlpha: 1, duration: 0.45, ease: "power3.in", overwrite: true }
                    : { yPercent: 0, autoAlpha: 1, duration: 1.3, ease: "elastic.out(1, 0.45)", overwrite: true },
            );
        };

        const onScroll = () => {
            const y = window.scrollY;
            const hero = document.getElementById("top");
            const past = hero ? y > hero.offsetHeight * 0.78 : y > 400;
            if (past !== visible) {
                visible = past;
                tucked = false;
                setShown(past);
                if (past) gsap.to(el, { yPercent: 0, autoAlpha: 1, duration: still ? 0 : 1.5, ease: "elastic.out(1, 0.45)", overwrite: true });
                else {
                    setOpen(false);
                    gsap.to(el, { yPercent: -140, autoAlpha: 0, duration: still ? 0 : 0.5, ease: "power3.in", overwrite: true });
                }
            }
            const max = document.documentElement.scrollHeight - innerHeight;
            setProgress(max > 0 ? Math.min(1, y / max) : 0);
            if (!still) {
                const v = y - lastY;
                rot(gsap.utils.clamp(-20, 20, -v * 0.55));
                clearTimeout(idle);
                idle = setTimeout(() => rot(0), 90);
                if (visible && !openRef.current) {
                    if (v > 5) tuck(true);
                    else if (v < -5) tuck(false);
                    clearTimeout(tuckT);
                    tuckT = setTimeout(() => tuck(false), 650);
                }
            }
            lastY = y;
        };
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });

        const secs = SECTIONS.map((s) => document.getElementById(s.id)).filter((x): x is HTMLElement => !!x);
        const io = new IntersectionObserver(
            (entries) => {
                for (const e of entries) if (e.isIntersecting) setActive(SECTIONS.findIndex((s) => s.id === e.target.id));
            },
            { rootMargin: "-45% 0px -50% 0px" },
        );
        secs.forEach((s) => io.observe(s));
        return () => {
            window.removeEventListener("scroll", onScroll);
            clearTimeout(idle);
            clearTimeout(tuckT);
            io.disconnect();
        };
    }, []);

    // nomor seksi berputar seperti slot saat berganti
    useEffect(() => {
        if (!num.current || prevActive.current === active || isStaticMode()) {
            prevActive.current = active;
            return;
        }
        const dir = active > prevActive.current ? 1 : -1;
        prevActive.current = active;
        gsap.fromTo(num.current, { yPercent: 90 * dir, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.55, ease: "back.out(2)" });
        if (swing.current) gsap.fromTo(swing.current, { rotation: -10 * dir }, { rotation: 0, duration: 1.2, ease: "elastic.out(1, 0.3)" });
    }, [active]);

    // buka/tutup: badge dibalik & membesar
    useEffect(() => {
        const c = card.current;
        if (!c) return;
        const mobile = innerWidth < 768;
        const closed = mobile ? { width: 76, height: 108 } : { width: 112, height: 154 };
        const big = mobile ? { width: Math.min(270, innerWidth - 24), height: 372 } : { width: 290, height: 398 };
        const d = isStaticMode() ? 0 : 0.8;
        gsap.to(c, { ...(open ? big : closed), rotateY: open ? 180 : 0, duration: d, ease: "expo.inOut", overwrite: true });
        if (open) setTimeout(() => firstItem.current?.focus(), d * 700);
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setOpen(false);
                frontBtn.current?.focus();
            }
        };
        if (open) window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open]);

    const go = useCallback((id: string) => {
        setOpen(false);
        scrollToTarget(`#${id}`);
    }, []);

    const cur = SECTIONS[active] ?? SECTIONS[0];

    return (
        <>
            {open && <div className="fixed inset-0 z-[59]" onClick={() => setOpen(false)} aria-hidden />}
            <div
                ref={root}
                className="invisible fixed right-[max(12px,2.6vw)] top-0 z-[60] flex flex-col items-center"
                aria-hidden={!shown}
                inert={!shown}
            >
                {/* tali lanyard dari tepi atas layar */}
                <div aria-hidden className="strap h-8 w-3.5 rounded-b-sm shadow-[2px_0_6px_rgb(0_0_0/0.25)] md:h-14 md:w-4" />
                <div ref={swing} className="flex flex-col items-center" style={{ transformOrigin: "50% -48px" }}>
                    {/* klip baja */}
                    <div aria-hidden className="relative -mt-1 h-6 w-7">
                        <div className="absolute inset-x-1 top-0 h-3 rounded-t-md border-[3px] border-b-0 border-[#a7afb1]" />
                        <div className="absolute inset-x-[6px] top-2 h-5 rounded-[5px] bg-[linear-gradient(90deg,#7c8587,#e5e9e8_45%,#9aa3a5_60%,#6b7476)] shadow-[0_3px_6px_rgb(0_0_0/0.35)]" />
                    </div>
                    <div className="-mt-1 [perspective:1100px]">
                        <div ref={card} className="relative w-[76px] [transform-style:preserve-3d] md:w-[112px]" style={{ height: 108 }}>
                            {/* depan */}
                            <button
                                ref={frontBtn}
                                type="button"
                                onClick={() => setOpen(true)}
                                aria-expanded={open}
                                aria-controls="lanyard-menu"
                                aria-label={`Navigasi. Sekarang: ${pad(active)} ${cur.label}. Buka menu`}
                                tabIndex={open ? -1 : 0}
                                className="navcard absolute inset-0 flex cursor-pointer flex-col items-center rounded-[12px] px-2 pb-2 pt-1.5 md:rounded-[14px] md:px-2.5 md:pb-2.5 md:pt-2 text-ivory [backface-visibility:hidden] transition-[filter] hover:brightness-110"
                            >
                                <span aria-hidden className="h-1.5 w-7 rounded-full bg-black/40 shadow-[inset_0_1px_2px_rgb(0_0_0/0.6)]" />
                                <span className="mt-1 flex w-full items-center justify-between text-[0.5rem] font-extrabold tracking-[0.12em] text-ivory/70 md:mt-1.5 md:text-[0.6rem] md:tracking-[0.18em]">
                                    <span className="rounded-[3px] bg-ivory px-1 text-ink">ID:</span>
                                    <span>{pad(active)}/05</span>
                                </span>
                                <span className="relative mt-auto block h-[2rem] w-full overflow-hidden md:h-[3rem]">
                                    <span ref={num} className="display display-wide absolute inset-x-0 bottom-0 block text-center text-[2.15rem] leading-[0.95] md:text-[3.2rem]">
                                        {pad(active)}
                                    </span>
                                </span>
                                <span className="mt-0.5 block w-full truncate text-center text-[0.52rem] font-extrabold uppercase tracking-[0.08em] md:text-[0.68rem] md:tracking-[0.12em]">
                                    {cur.label}
                                </span>
                                <span aria-hidden className="relative mt-1 block h-3 w-full text-ivory/35 md:mt-1.5 md:h-5">
                                    <span className="barcode absolute inset-0" />
                                    <span className="barcode absolute inset-y-0 left-0 text-orange" style={{ width: `${Math.max(6, progress * 100)}%` }} />
                                </span>
                            </button>
                            {/* belakang = menu */}
                            <div
                                id="lanyard-menu"
                                role="dialog"
                                aria-label="Menu navigasi"
                                inert={!open}
                                className="navcard absolute inset-0 flex flex-col rounded-[18px] p-4 text-ivory [backface-visibility:hidden] [transform:rotateY(180deg)] md:p-5"
                            >
                                <div className="flex items-center justify-between">
                                    <span className="rounded-[4px] bg-ivory px-1.5 py-0.5 text-[0.7rem] font-black tracking-wider text-ink">ID: MENU</span>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setOpen(false);
                                            frontBtn.current?.focus();
                                        }}
                                        aria-label="Tutup menu"
                                        className="grid h-8 w-8 place-items-center rounded-full bg-black/25 transition-colors hover:bg-orange hover:text-ink"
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
                                                aria-current={i === active ? "true" : undefined}
                                                className={`group flex w-full items-baseline gap-3 border-b border-ivory/12 py-2 text-left transition-colors ${
                                                    i === active ? "text-orange" : "text-ivory hover:text-orange"
                                                }`}
                                            >
                                                <span className="font-mono text-[0.7rem] text-ivory/50">{pad(i)}</span>
                                                <span className="display text-[1.55rem] leading-none md:text-[1.7rem]">{s.label}</span>
                                                {i === active && <span className="ml-auto text-xs">●</span>}
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                                <div className="mt-3 flex items-center justify-between gap-2">
                                    <button
                                        type="button"
                                        onClick={(e) => toggleTheme({ x: e.clientX, y: e.clientY })}
                                        className="pill bg-black/25 px-3 py-1.5 text-xs text-ivory hover:bg-black/40"
                                        aria-label={theme === "dark" ? "Ganti ke mode teal" : "Ganti ke mode gelap"}
                                    >
                                        <ThemeIcon dark={theme === "dark"} /> {theme === "dark" ? "Teal" : "Gelap"}
                                    </button>
                                    <button type="button" onClick={() => go("top")} className="text-xs font-bold text-ivory/70 hover:text-ivory">
                                        Ke atas ↑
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
