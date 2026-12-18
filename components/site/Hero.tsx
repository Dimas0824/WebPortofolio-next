"use client";
import gsap from "gsap";
import { useEffect, useRef, useState } from "react";
import { MEDIA, type Clip, isStaticMode } from "@/lib/media";
import AlphaVideo from "./AlphaVideo";
import Safe from "./Safe";
import ParticleName from "./ParticleName";
import { useMascot } from "./useMascot";
import { ArrowDown, Rays } from "./ui";

const CLIPS: readonly Clip[] = ["idle", "reaction", "wave"];
const HINT_KEY = "samid-hint-name";

export default function Hero() {
    const avatar = useRef<HTMLDivElement>(null);
    const m = useMascot({ id: "hero", clips: CLIPS, root: avatar, nearMargin: "0px" });

    const [flipped, setFlipped] = useState(false);
    const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
    // petunjuk muncul sekali; hilang setelah nama berhasil dibalik (tersimpan)
    const [hint, setHint] = useState<null | "mouse" | "touch">(null);
    // setelah nama pertama kali dibalik: celetukan singkat di posisi petunjuk lama
    const [caught, setCaught] = useState(false);
    const flips = useRef(0);
    const caughtTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const shift = useRef<HTMLDivElement>(null);

    // tipografi bergeser maksimal 6px mengikuti pointer presisi (mouse), kembali halus saat keluar
    useEffect(() => {
        const el = shift.current;
        if (!el || isStaticMode() || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
        const qx = gsap.quickTo(el, "x", { duration: 0.9, ease: "power3.out" });
        const qy = gsap.quickTo(el, "y", { duration: 0.9, ease: "power3.out" });
        const move = (e: PointerEvent) => {
            if (e.pointerType !== "mouse" || document.documentElement.hasAttribute("data-paused")) return;
            qx(((e.clientX / innerWidth) * 2 - 1) * -6);
            qy(((e.clientY / innerHeight) * 2 - 1) * -4);
        };
        const leave = () => {
            qx(0);
            qy(0);
        };
        window.addEventListener("pointermove", move, { passive: true });
        document.documentElement.addEventListener("pointerleave", leave);
        return () => {
            window.removeEventListener("pointermove", move);
            document.documentElement.removeEventListener("pointerleave", leave);
            if (caughtTimer.current) clearTimeout(caughtTimer.current);
        };
    }, []);

    useEffect(() => {
        let done = false;
        try {
            done = localStorage.getItem(HINT_KEY) === "1";
        } catch {}
        if (!done) setHint(matchMedia("(hover: none)").matches ? "touch" : "mouse");
    }, []);

    const flipName = () => {
        setFlipped((f) => !f);
        if (++flips.current === 1) {
            setCaught(true);
            if (caughtTimer.current) clearTimeout(caughtTimer.current);
            caughtTimer.current = setTimeout(() => setCaught(false), 2600);
        }
        if (hint) {
            setHint(null);
            try {
                localStorage.setItem(HINT_KEY, "1");
            } catch {}
        }
        // nama berganti seketika; video reaksi menyusul tanpa ditunggu
        m.play("reaction", { user: true });
    };

    const name = flipped ? "DIMAS" : "SAMID";

    return (
        <section id="top" aria-labelledby="hero-title" className="hero relative h-[100svh] min-h-[600px] overflow-hidden md:min-h-[660px]">
            {/* SAMID <-> DIMAS: partikel abstrak yang menyusun ulang dirinya */}
            <div data-hero="word" className="absolute inset-0 z-0">
                <div ref={shift} className="absolute inset-0">
                <Safe>
                    <ParticleName word={name} onBox={setBox} />
                </Safe>
                {box && (
                    <button
                        type="button"
                        onClick={flipName}
                        aria-pressed={flipped}
                        aria-label={`Nama: ${name}. Klik untuk membalik menjadi ${flipped ? "SAMID" : "DIMAS"}`}
                        className="absolute cursor-pointer rounded-xl"
                        style={{ left: box.x, top: box.y, width: box.w, height: box.h }}
                    />
                )}
                </div>
            </div>

            {/* layar sempit: celetukan di bawah nama, tidak menutupi wajah */}
            {caught && !hint && (
                <p aria-hidden className="caught pointer-events-none absolute inset-x-0 top-[5.2rem] z-20 text-center font-hand text-[1.25rem] leading-none text-orange md:hidden">
                    nah, ketahuan kan?
                </p>
            )}

            {box && hint && (
                <p
                    aria-hidden
                    className="pointer-events-none absolute z-20 flex rotate-[-6deg] flex-col items-start font-hand text-[clamp(1.2rem,1.7vw,1.6rem)] leading-none text-orange"
                    style={{ left: Math.min(box.x + box.w * 0.7, (typeof window !== "undefined" ? innerWidth : 1440) - 210), top: Math.max(72, box.y - 64) }}
                >
                    {hint === "touch" ? "Coba ketuk namanya" : "psst… klik namanya"}
                    <svg viewBox="0 0 60 40" className="ml-6 mt-1 h-7 w-10" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M48 3 C 46 20, 34 30, 12 33" />
                        <path d="M20 26 L 11 33 L 20 38" />
                    </svg>
                </p>
            )}

            {/* avatar + identitas dalam satu kolom: jarak sepatu -> nama tetap ±26px di semua tinggi layar.
                Bingkai video menyisakan 4% ruang kosong di bawah sepatu, dikompensasi lewat margin. */}
            <div className="hero-stack pointer-events-none absolute inset-x-0 bottom-[5%] z-10 flex flex-col items-center px-6 text-center">
                <div
                    ref={avatar}
                    data-hero="char"
                    className="relative aspect-[9/16] h-[var(--av-h)] -translate-x-[3%]"
                    style={{ marginBottom: "calc(26px - 0.04 * var(--av-h))" }}
                >
                    {/* bayangan kontak: genangan cahaya lebar + bayangan pekat tepat di bawah sepatu */}
                    <div aria-hidden className="absolute inset-x-[6%] bottom-[0%] h-[12%] rounded-[50%] bg-[radial-gradient(closest-side,var(--avatar-glow),transparent)]" />
                    <div aria-hidden className="hero-shadow absolute inset-x-[24%] bottom-[2.6%] h-[4.5%] rounded-[50%]" />
                    {m.mode === "video" ? (
                        <Safe
                            fallback={
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={MEDIA.idle.still} alt="" className="absolute inset-0 h-full w-full object-contain" />
                            }
                        >
                            {CLIPS.map((c) => (
                                <AlphaVideo
                                    key={c}
                                    videoRef={m.videoRef(c)}
                                    src={MEDIA[c].video}
                                    poster={c === "idle" ? MEDIA.idle.still : undefined}
                                    loop={c === "idle"}
                                    preload="none"
                                    onPlaying={() => m.playing(c)}
                                    onEnded={() => m.ended(c)}
                                    onFail={m.fail}
                                    className={`absolute inset-0 ${m.shown === c ? "opacity-100" : "opacity-0"}`}
                                />
                            ))}
                        </Safe>
                    ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={MEDIA[m.shown].still}
                            alt=""
                            fetchPriority="high"
                            className={`absolute inset-0 h-full w-full object-contain ${m.shown !== "idle" && m.mode ? "animate-[hop_.7s_var(--ease-spring)]" : ""}`}
                        />
                    )}
                    {/* sasaran klik avatar = badan saja; huruf kiri-kanan tetap milik tombol nama */}
                    <button
                        type="button"
                        onClick={() => m.play("wave", { user: true })}
                        aria-label="Sapa Samid"
                        className="pointer-events-auto absolute bottom-[4%] left-[29%] right-[24%] top-[6%] cursor-pointer rounded-[40%]"
                    />
                    {/* coretan kaget di kiri kepala */}
                    <Rays className={`left-[13%] top-[6%] w-[13%] -scale-x-100 transition-transform duration-300 ${m.shown !== "idle" ? "-rotate-6 scale-y-125" : ""}`} />
                    {m.shown === "wave" && (
                        <span aria-hidden className="hero-hello pointer-events-none absolute right-[86%] top-[5%] -rotate-12 font-hand text-[clamp(1.35rem,3.6svh,2.25rem)] leading-none text-orange">
                            Hai!
                            <svg viewBox="0 0 50 8" className="w-full" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                                <path d="M3 5Q21 0 47 4M23 7Q36 5 42 6" />
                            </svg>
                        </span>
                    )}
                    {/* dua sparkle dengan goresan oranye kecil; ikut "terkejut" saat Samid bereaksi */}
                    <SparkBurst className="left-[5%] top-[62%] w-[16%]" angles={[188, 152, 122]} pop={m.shown !== "idle"} />
                    <SparkBurst className="left-[86%] top-[77%] w-[12%]" angles={[-62, -32, -4]} pop={m.shown !== "idle"} delay={1.2} />
                    {/* celetukan setelah nama pertama kali dibalik: panah menunjuk kepala (layar lebar) */}
                    {caught && !hint && (
                        <p aria-hidden className="caught pointer-events-none absolute left-[78%] top-[6%] z-20 hidden items-center gap-1.5 whitespace-nowrap font-hand text-[clamp(1.2rem,1.7vw,1.6rem)] leading-none text-orange md:flex">
                            <svg viewBox="0 0 60 30" className="h-6 w-12" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M58 12 C 40 4, 20 6, 6 18" />
                                <path d="M15 20 L 5 19 L 9 10" />
                            </svg>
                            <span className="-rotate-[4deg]">nah, ketahuan kan?</span>
                        </p>
                    )}
                </div>

                <div data-hero="sub" className="flex flex-col items-center gap-3.5 md:gap-4">
                    <h1 id="hero-title" className="pointer-events-auto text-[clamp(1.05rem,1.7vw,1.55rem)] font-bold text-ivory">
                        Irsyad Dimas{" "}
                        <span className="mx-2 text-ivory/70" aria-hidden>
                            ·
                        </span>
                        <span className="sr-only">,</span> Full-stack Developer
                    </h1>
                    <a href="#proyek" className="pill pill-cta pointer-events-auto px-6 py-2.5 text-[clamp(0.95rem,1.2vw,1.1rem)] md:px-8 md:py-3">
                        Lihat proyek <ArrowDown />
                    </a>
                </div>
            </div>
        </section>
    );
}

/**
 * Sparkle + tiga goresan oranye yang memancar keluar dari pusatnya (arah sesuai referensi).
 * Sudut dalam derajat, sumbu y ke bawah: 180 = kiri, 90 = bawah, -90 = atas.
 */
function SparkBurst({ className = "", angles, pop, delay = 0 }: { className?: string; angles: number[]; pop: boolean; delay?: number }) {
    const ray = (deg: number) => {
        const r = (deg * Math.PI) / 180;
        const [c, s] = [Math.cos(r), Math.sin(r)];
        return `M${(c * 31).toFixed(1)} ${(s * 31).toFixed(1)} L${(c * 45).toFixed(1)} ${(s * 45).toFixed(1)}`;
    };
    return (
        <svg aria-hidden viewBox="-50 -50 100 100" className={`hero-spark pointer-events-none absolute overflow-visible ${pop ? "is-pop" : ""} ${className}`}>
            <g className="glint" style={{ animationDelay: `${delay}s`, transformBox: "fill-box" }}>
                <path fill="var(--color-ivory)" d="M0 -21c1.1 11.2 9.8 19.9 21 21-11.2 1.1-19.9 9.8-21 21-1.1-11.2-9.8-19.9-21-21C-9.8-1.1-1.1-9.8 0-21Z" />
            </g>
            <g stroke="var(--color-orange)" strokeWidth="6" strokeLinecap="round">
                {angles.map((a) => (
                    <path key={a} d={ray(a)} />
                ))}
            </g>
        </svg>
    );
}
