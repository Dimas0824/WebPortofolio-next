"use client";
import gsap from "gsap";
import { useEffect, useRef, useState } from "react";
import { isStaticMode } from "@/lib/media";
import { THEME_EVENT, type Theme, currentTheme, themeTargetLabel, toggleTheme } from "@/lib/theme";

const NAV = [
    { id: "tentang", label: "Tentang" },
    { id: "proyek", label: "Proyek" },
    { id: "pengalaman", label: "Pengalaman" },
    { id: "teknologi", label: "Teknologi" },
] as const;

/** Header hero. Setelah hero terlewati, pil & Kontak menyingkir; navigasi pindah ke LanyardNav. */
export default function Navbar() {
    const header = useRef<HTMLElement>(null);
    const [past, setPast] = useState(false);
    const [theme, setTheme] = useState<Theme>("dark");
    const [pressed, setPressed] = useState(false);

    useEffect(() => {
        setTheme(currentTheme());
        const onTheme = (e: Event) => setTheme((e as CustomEvent<Theme>).detail);
        const onScroll = () => {
            const hero = document.getElementById("top");
            setPast(hero ? window.scrollY > hero.offsetHeight * 0.78 : window.scrollY > 400);
        };
        onScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener(THEME_EVENT, onTheme);
        return () => {
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener(THEME_EVENT, onTheme);
        };
    }, []);

    // tombol "magnetik": sedikit tertarik ke kursor
    useEffect(() => {
        if (isStaticMode() || !matchMedia("(pointer: fine)").matches) return;
        const els = Array.from(header.current?.querySelectorAll<HTMLElement>("[data-magnet]") ?? []);
        const offs = els.map((el) => {
            const k = parseFloat(el.dataset.magnet || "0.3");
            const qx = gsap.quickTo(el, "x", { duration: 0.6, ease: "elastic.out(1, 0.45)" });
            const qy = gsap.quickTo(el, "y", { duration: 0.6, ease: "elastic.out(1, 0.45)" });
            const move = (e: PointerEvent) => {
                const r = el.getBoundingClientRect();
                qx((e.clientX - (r.left + r.width / 2)) * k);
                qy((e.clientY - (r.top + r.height / 2)) * k);
            };
            const leave = () => {
                qx(0);
                qy(0);
            };
            el.addEventListener("pointermove", move);
            el.addEventListener("pointerleave", leave);
            return () => {
                el.removeEventListener("pointermove", move);
                el.removeEventListener("pointerleave", leave);
            };
        });
        return () => offs.forEach((f) => f());
    }, []);

    // logo fixed menyingkir saat akan menabrak judul seksi (scroll manual maupun anchor)
    const logo = useRef<HTMLAnchorElement>(null);
    const [clash, setClash] = useState(false);
    useEffect(() => {
        let raf = 0;
        const check = () => {
            raf = 0;
            const el = logo.current;
            if (!el) return;
            const r = el.getBoundingClientRect();
            const pad = 16;
            const hit = Array.from(document.querySelectorAll<HTMLElement>("main section h2")).some((h) => {
                const b = h.getBoundingClientRect();
                return b.bottom > r.top - pad && b.top < r.bottom + pad && b.left < r.right + pad && b.right > r.left - pad;
            });
            setClash(hit);
        };
        const on = () => {
            if (!raf) raf = requestAnimationFrame(check);
        };
        check();
        window.addEventListener("scroll", on, { passive: true });
        window.addEventListener("resize", on);
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener("scroll", on);
            window.removeEventListener("resize", on);
        };
    }, []);

    const hide = `transition-[opacity,transform] duration-500 ease-out-expo ${past ? "pointer-events-none -translate-y-6 opacity-0" : ""}`;
    const dark = theme === "dark";

    return (
        <header ref={header} className="pointer-events-none fixed inset-x-0 top-0 z-50">
            {/* grid 3 kolom: pil selalu di tengah walau tag ID memanjang jadi "ID: SAMID" */}
            <nav aria-label="Navigasi utama" className="mx-auto grid h-16 max-w-[1600px] grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 md:h-[4.5rem] md:px-8">
                {/* tag ID: memanjang jadi "ID: SAMID" saat hover */}
                <a
                    ref={logo}
                    href="#top"
                    aria-label="Ke atas: Irsyad Dimas"
                    className={`group w-fit justify-self-start transition-[opacity,translate] duration-300 ease-out-expo ${clash ? "pointer-events-none -translate-y-3 opacity-0 focus-visible:pointer-events-auto focus-visible:translate-y-0 focus-visible:opacity-100" : "pointer-events-auto"}`}
                    data-magnet="0.2"
                >
                    <span className="idtag display display-wide inline-flex h-9 items-center bg-ivory px-3 text-[1.3rem] text-petrol shadow-[0_6px_18px_-8px_rgb(0_0_0/0.6)] md:h-10 md:text-[1.5rem]">
                        ID:
                        <span className="inline-block max-w-0 overflow-hidden whitespace-nowrap pr-[0.05em] text-[var(--idtag-accent)] transition-[max-width,margin] duration-500 ease-out-expo group-hover:ml-1.5 group-hover:max-w-[4.2em] group-focus-visible:ml-1.5 group-focus-visible:max-w-[4.2em]">
                            Samid
                        </span>
                    </span>
                </a>

                <ul className={`col-start-2 hidden items-center gap-1.5 rounded-full border border-hairline bg-petrol-deep/40 p-1.5 backdrop-blur-md md:flex ${hide}`} aria-hidden={past}>
                    {NAV.map((n, i) => (
                        <li key={n.id}>
                            <a
                                href={`#${n.id}`}
                                tabIndex={past ? -1 : 0}
                                data-magnet="0.25"
                                className="navpill group pointer-events-auto relative inline-flex items-center gap-1.5 overflow-hidden rounded-full px-3.5 py-1.5 text-[0.85rem] font-bold text-ivory/90"
                            >
                                <span aria-hidden className="font-mono text-[0.62rem] text-orange transition-colors group-hover:text-petrol">
                                    {String(i + 1).padStart(2, "0")}
                                </span>
                                <span className="roll relative block overflow-hidden">
                                    <span className="block transition-transform duration-300 ease-out-expo group-hover:-translate-y-full">{n.label}</span>
                                    <span
                                        aria-hidden
                                        className="absolute inset-0 block translate-y-full text-petrol transition-transform duration-300 ease-out-expo group-hover:translate-y-0"
                                    >
                                        {n.label}
                                    </span>
                                </span>
                            </a>
                        </li>
                    ))}
                </ul>

                <div className={`col-start-3 flex items-center justify-self-end gap-2.5 md:gap-3 ${hide}`}>
                    {/* tombol tema: keycap mini, ditekan & ikon berputar */}
                    <span data-magnet="0.3" className="pointer-events-auto inline-block">
                        <button
                            type="button"
                            onClick={(e) => {
                                setPressed(true);
                                setTimeout(() => setPressed(false), 180);
                                toggleTheme({ x: e.clientX, y: e.clientY });
                            }}
                            tabIndex={past ? -1 : 0}
                            aria-label={`Ganti ke ${themeTargetLabel(theme).toLowerCase()}`}
                            title={themeTargetLabel(theme)}
                            className={`keycap-mini pointer-events-auto relative grid h-10 w-10 place-items-center md:h-11 md:w-11 ${pressed ? "is-pressed" : ""}`}
                        >
                            <span className="relative z-10 grid h-5 w-5 place-items-center text-ink [html[data-theme=paper]_&]:text-[#f2efda]">
                                <svg
                                    aria-hidden
                                    viewBox="0 0 24 24"
                                    className={`absolute h-5 w-5 transition-all duration-500 ease-spring ${dark ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"}`}
                                    fill="currentColor"
                                >
                                    <path d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1Z" />
                                </svg>
                                <svg
                                    aria-hidden
                                    viewBox="0 0 24 24"
                                    className={`absolute h-5 w-5 text-orange transition-all duration-500 ease-spring ${dark ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"}`}
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.4"
                                    strokeLinecap="round"
                                >
                                    <circle cx="12" cy="12" r="4.2" fill="currentColor" />
                                    <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
                                </svg>
                            </span>
                        </button>
                    </span>

                    {/* kontak: CTA utama, badge panah berputar */}
                    <span data-magnet="0.25" className="pointer-events-auto inline-block">
                        <a
                            href="#kontak"
                            tabIndex={past ? -1 : 0}
                            className="group pill pill-cta pointer-events-auto gap-2.5 py-1.5 pl-4 pr-1.5 text-[0.9rem] md:pl-5 md:text-[0.95rem]"
                        >
                            Kontak
                            <span className="grid h-7 w-7 place-items-center rounded-full bg-ink text-[#f2efda] transition-transform duration-300 ease-spring group-hover:rotate-45 md:h-8 md:w-8">
                                <svg
                                    aria-hidden
                                    viewBox="0 0 24 24"
                                    className="h-3.5 w-3.5"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="3"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M7 17 17 7M8 7h9v9" />
                                </svg>
                            </span>
                        </a>
                    </span>
                </div>
            </nav>
        </header>
    );
}
