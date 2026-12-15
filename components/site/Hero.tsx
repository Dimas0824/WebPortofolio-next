"use client";
import { useEffect, useRef, useState } from "react";
import { MEDIA, type Clip } from "@/lib/media";
import AlphaVideo from "./AlphaVideo";
import Safe from "./Safe";
import ParticleName from "./ParticleName";
import { useMascot } from "./useMascot";
import { ArrowDown, Glint, Rays } from "./ui";

const CLIPS: readonly Clip[] = ["idle", "reaction", "wave"];
const HINT_KEY = "samid-hint-name";

export default function Hero() {
    const avatar = useRef<HTMLDivElement>(null);
    const m = useMascot({ id: "hero", clips: CLIPS, root: avatar, nearMargin: "0px" });

    const [flipped, setFlipped] = useState(false);
    const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
    // petunjuk muncul sekali; hilang setelah nama berhasil dibalik (tersimpan)
    const [hint, setHint] = useState<null | "mouse" | "touch">(null);

    useEffect(() => {
        let done = false;
        try {
            done = localStorage.getItem(HINT_KEY) === "1";
        } catch {}
        if (!done) setHint(matchMedia("(hover: none)").matches ? "touch" : "mouse");
    }, []);

    const flipName = () => {
        setFlipped((f) => !f);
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
                    <div aria-hidden className="absolute inset-x-[22%] bottom-[2.5%] h-[4%] rounded-[50%] bg-[var(--floor)] blur-xl" />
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
                    <Rays className={`left-[60%] top-[3%] w-[13%] transition-transform duration-300 ${m.shown !== "idle" ? "scale-125 -rotate-6" : ""}`} />
                    <Glint className="left-[76%] top-[27%]" size={30} />
                    <Glint className="left-[9%] top-[50%]" size={20} delay={1.2} />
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
