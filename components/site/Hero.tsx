"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { MEDIA, type Clip, canPlayMascot, isStaticMode } from "@/lib/media";
import AlphaVideo from "./AlphaVideo";
import Safe from "./Safe";
import ParticleName from "./ParticleName";
import { ArrowDown, Glint, Rays } from "./ui";

const CLIPS: Clip[] = ["idle", "reaction", "wave"];

export default function Hero() {
    const section = useRef<HTMLElement>(null);
    const vids = useRef<Record<Clip, HTMLVideoElement | null>>({ idle: null, reaction: null, wave: null });
    const current = useRef<Clip>("idle");
    const onScreen = useRef(true);
    const stillTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    // null = belum tahu (SSR) -> tampilkan still; "video" hanya bila browser merender alpha WebM
    const [mode, setMode] = useState<"video" | "still" | null>(null);
    const [shown, setShown] = useState<Clip>("idle");
    const [flipped, setFlipped] = useState(false);
    const [spins, setSpins] = useState(0);
    const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

    useEffect(() => {
        setMode(!isStaticMode() && canPlayMascot() ? "video" : "still");
    }, []);

    const play = useCallback(
        (c: Clip) => {
            current.current = c;
            if (mode !== "video") {
                // still: tukar pose sebentar, lalu kembali ke idle
                setShown(c);
                if (stillTimer.current) clearTimeout(stillTimer.current);
                if (c !== "idle") stillTimer.current = setTimeout(() => setShown("idle"), 2600);
                return;
            }
            for (const k of CLIPS) if (k !== c) vids.current[k]?.pause();
            const v = vids.current[c];
            if (!v) return;
            if (c !== "idle") v.currentTime = 0;
            if (onScreen.current) v.play().catch(() => setShown("idle"));
        },
        [mode],
    );

    // jeda saat keluar layar, lanjut saat terlihat lagi
    useEffect(() => {
        if (mode !== "video" || !section.current) return;
        const io = new IntersectionObserver(
            ([e]) => {
                onScreen.current = e.isIntersecting;
                const v = vids.current[current.current];
                if (!v) return;
                if (e.isIntersecting) v.play().catch(() => {});
                else v.pause();
            },
            { threshold: 0.12 },
        );
        io.observe(section.current);
        return () => io.disconnect();
    }, [mode]);

    // klip interaksi baru diunduh setelah idle siap (hemat kuota di awal)
    useEffect(() => {
        if (mode !== "video") return;
        const idle = vids.current.idle;
        if (!idle) return;
        let done = false;
        const warm = () => {
            if (done) return;
            done = true;
            for (const k of ["reaction", "wave"] as const) {
                const v = vids.current[k];
                if (v && v.preload !== "auto") {
                    v.preload = "auto";
                    v.load();
                }
            }
        };
        idle.addEventListener("canplaythrough", warm, { once: true });
        const t = setTimeout(warm, 4000);
        return () => {
            clearTimeout(t);
            idle.removeEventListener("canplaythrough", warm);
        };
    }, [mode]);

    useEffect(
        () => () => {
            if (stillTimer.current) clearTimeout(stillTimer.current);
        },
        [],
    );

    const flipName = () => {
        setFlipped((f) => !f);
        setSpins((s) => s + 1);
        play("reaction");
    };

    const name = flipped ? "DIMAS" : "SAMID";

    return (
        <section ref={section} id="top" aria-labelledby="hero-title" className="relative h-[100svh] min-h-[600px] overflow-hidden md:min-h-[660px]">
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

            <p
                aria-hidden
                className={`pointer-events-none absolute right-[7%] top-[15%] hidden rotate-[8deg] font-hand text-[1.5rem] text-orange/90 transition-opacity duration-700 lg:block ${spins ? "opacity-0" : ""}`}
            >
                psst… klik namanya
            </p>

            {/* maskot: idle / reaction / wave */}
            <div className="absolute bottom-[17%] left-1/2 z-10 aspect-[9/16] h-[58svh] -translate-x-[53%] md:bottom-[14%] md:h-[74svh]" style={{ maxHeight: 860 }}>
                <div data-hero="char" className="absolute inset-0">
                    <div aria-hidden className="absolute inset-x-[18%] bottom-[2.5%] h-[5%] rounded-[50%] bg-black/45 blur-xl" />
                    {mode === "video" ? (
                        <Safe
                            fallback={
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={MEDIA.idle.still} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-contain" />
                            }
                        >
                            {CLIPS.map((c) => (
                                <AlphaVideo
                                    key={c}
                                    videoRef={(el) => {
                                        vids.current[c] = el;
                                    }}
                                    src={MEDIA[c].video}
                                    poster={c === "idle" ? MEDIA.idle.still : undefined}
                                    autoPlay={c === "idle"}
                                    loop={c === "idle"}
                                    preload={c === "idle" ? "auto" : "none"}
                                    onPlaying={() => setShown(c)}
                                    onEnded={() => c !== "idle" && play("idle")}
                                    className={`absolute inset-0 ${shown === c ? "opacity-100" : "opacity-0"}`}
                                />
                            ))}
                        </Safe>
                    ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={MEDIA[shown].still}
                            alt=""
                            fetchPriority="high"
                            className={`pointer-events-none absolute inset-0 h-full w-full object-contain ${shown !== "idle" && mode ? "animate-[hop_.7s_var(--ease-spring)]" : ""}`}
                        />
                    )}
                    <button
                        type="button"
                        onClick={() => play("wave")}
                        aria-label="Sapa Samid"
                        className="absolute bottom-[4%] left-[27%] right-[22%] top-[6%] cursor-pointer rounded-[40%]"
                    />
                    <Rays className={`left-[60%] top-[3%] w-[13%] transition-transform duration-500 ${shown !== "idle" ? "scale-125 -rotate-6" : ""}`} />
                    <Glint className="left-[76%] top-[27%]" size={34} />
                    <Glint className="left-[9%] top-[50%]" size={22} delay={1.2} />
                </div>
            </div>

            <div data-hero="sub" className="absolute inset-x-0 bottom-[5.5%] z-20 flex flex-col items-center gap-3.5 px-6 text-center md:gap-4">
                <h1 id="hero-title" className="text-[clamp(1.05rem,1.7vw,1.55rem)] font-bold text-ivory">
                    Irsyad Dimas{" "}
                    <span className="mx-2 text-ivory/70" aria-hidden>
                        ·
                    </span>
                    <span className="sr-only">,</span> Full-stack Developer
                </h1>
                <a href="#proyek" className="pill pill-cta px-6 py-2.5 text-[clamp(0.95rem,1.2vw,1.1rem)] md:px-8 md:py-3">
                    Lihat proyek <ArrowDown />
                </a>
            </div>
        </section>
    );
}
