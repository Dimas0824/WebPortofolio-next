"use client";
import { useEffect, useRef, useState } from "react";
import profile from "@/content/profile";
import { MEDIA, canPlayMascot, isStaticMode } from "@/lib/media";
import AlphaVideo from "./AlphaVideo";
import Safe from "./Safe";
import Split from "./Split";
import { ArrowNE, ArrowUp, Dot, Glint } from "./ui";

type Clip = "wave" | "idle";

export default function Contact() {
    const email = profile.contacts.email;
    const section = useRef<HTMLElement>(null);
    const wave = useRef<HTMLVideoElement | null>(null);
    const idle = useRef<HTMLVideoElement | null>(null);
    const current = useRef<Clip>("wave");
    const waved = useRef(false);
    const [mode, setMode] = useState<"video" | "still" | null>(null);
    const [shown, setShown] = useState<Clip>("wave");
    const [copied, setCopied] = useState(false);
    const [waveOn, setWaveOn] = useState(false);
    const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        setMode(!isStaticMode() && canPlayMascot() ? "video" : "still");
    }, []);

    const play = (c: Clip) => {
        current.current = c;
        const v = c === "wave" ? wave.current : idle.current;
        (c === "wave" ? idle.current : wave.current)?.pause();
        if (!v) return;
        if (c === "wave") v.currentTime = 0;
        v.play().catch(() => {});
    };

    // lambai sekali saat pertama terlihat, lalu idle; jeda saat keluar layar
    useEffect(() => {
        if (mode !== "video" || !section.current) return;
        const io = new IntersectionObserver(
            ([e]) => {
                const v = current.current === "wave" ? wave.current : idle.current;
                if (e.isIntersecting) {
                    if (!waved.current) {
                        waved.current = true;
                        play("wave");
                    } else v?.play().catch(() => {});
                } else v?.pause();
            },
            { threshold: 0.4 },
        );
        io.observe(section.current);
        return () => io.disconnect();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mode]);

    useEffect(
        () => () => {
            if (copyTimer.current) clearTimeout(copyTimer.current);
        },
        [],
    );

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(email);
        } catch {
            window.prompt("Salin email:", email);
            return;
        }
        setCopied(true);
        if (copyTimer.current) clearTimeout(copyTimer.current);
        copyTimer.current = setTimeout(() => setCopied(false), 2200);
    };

    const waving = waveOn;

    return (
        <section ref={section} id="kontak" aria-labelledby="kontak-title" className="relative overflow-hidden pt-20 md:pt-24">
            <div className="mx-auto grid max-w-[1440px] items-end gap-4 px-5 md:grid-cols-[1.1fr_1fr] md:px-10">
                <div className="self-center pb-6 md:pb-20">
                    <h2 id="kontak-title" className="display text-[clamp(3.2rem,8vw,7.2rem)] leading-[0.86] text-ivory">
                        <span className="block">
                            <Split text="Yuk," />
                        </span>
                        <Split text="ngobrol">
                            <Dot />
                        </Split>
                    </h2>
                    <div data-rv className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
                        <a href={`mailto:${email}`} className="pill pill-cta px-6 py-3 text-[clamp(1rem,1.2vw,1.15rem)]">
                            Kirim email <ArrowNE />
                        </a>
                        <button type="button" onClick={copy} className="text-[clamp(1rem,1.2vw,1.15rem)] font-bold text-ivory transition-colors hover:text-white">
                            {copied ? (
                                <span className="inline-flex items-center gap-2 text-orange">
                                    Tersalin
                                    <svg
                                        aria-hidden
                                        viewBox="0 0 24 24"
                                        className="h-[0.9em] w-[0.9em]"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="3"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d="M4 12.5 9.5 18 20 6" />
                                    </svg>
                                </span>
                            ) : (
                                "Salin email"
                            )}
                        </button>
                        <span className="sr-only" aria-live="polite">
                            {copied ? "Email tersalin" : ""}
                        </span>
                    </div>
                    <p data-rv className="mt-6 break-all text-[clamp(1.1rem,1.8vw,1.75rem)] font-bold text-ivory">
                        <a href={`mailto:${email}`} className="hover:text-white">
                            {email}
                        </a>
                    </p>
                </div>

                {/* Samid melambai: setengah badan, terpotong garis footer */}
                <div className="relative mx-auto w-[min(84vw,29rem)] md:mx-0 md:justify-self-end">
                    <div aria-hidden className="absolute inset-x-[5%] bottom-0 top-[8%] rounded-full bg-[radial-gradient(closest-side,rgb(64_170_178/0.42),transparent)]" />
                    <div className="relative aspect-[720/790] overflow-hidden">
                        {mode === "video" ? (
                            <Safe
                                fallback={
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={MEDIA.wave.still} alt="" className="absolute inset-x-0 top-0 aspect-[9/16] w-full" />
                                }
                            >
                                <AlphaVideo
                                    videoRef={(el) => {
                                        wave.current = el;
                                    }}
                                    src={MEDIA.wave.video}
                                    poster={MEDIA.idle.still}
                                    preload="metadata"
                                    onPlaying={() => {
                                        setShown("wave");
                                        setWaveOn(true);
                                    }}
                                    onEnded={() => {
                                        setWaveOn(false);
                                        play("idle");
                                    }}
                                    className={`absolute inset-x-0 top-0 aspect-[9/16] w-full ${shown === "wave" ? "opacity-100" : "opacity-0"}`}
                                />
                                <AlphaVideo
                                    videoRef={(el) => {
                                        idle.current = el;
                                    }}
                                    src={MEDIA.idle.video}
                                    loop
                                    preload="metadata"
                                    onPlaying={() => setShown("idle")}
                                    className={`absolute inset-x-0 top-0 aspect-[9/16] w-full ${shown === "idle" ? "opacity-100" : "opacity-0"}`}
                                />
                            </Safe>
                        ) : (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={MEDIA.wave.still} alt="" loading="lazy" className="absolute inset-x-0 top-0 aspect-[9/16] w-full" />
                        )}
                        <button
                            type="button"
                            onClick={() => (mode === "video" ? play("wave") : undefined)}
                            aria-label="Lambaikan tangan Samid"
                            className="absolute inset-x-[15%] bottom-0 top-[8%] cursor-pointer"
                        />
                    </div>
                    {/* goresan aksi di dekat tangan */}
                    <svg
                        aria-hidden
                        viewBox="0 0 80 80"
                        className={`pointer-events-none absolute left-[2%] top-[11%] w-[15%] text-orange transition-all duration-500 ease-spring ${
                            waving || mode === "still" ? "scale-100 opacity-100" : "scale-50 opacity-0"
                        }`}
                    >
                        <g fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round">
                            <path d="M50 10 L60 28" />
                            <path d="M26 22 L46 36" />
                            <path d="M14 52 L38 52" />
                        </g>
                    </svg>
                    <Glint className="right-[6%] top-[22%]" size={34} delay={0.4} />
                </div>
            </div>

            <footer className="relative mx-auto max-w-[1440px] px-5 pb-8 md:px-10">
                <div className="grid grid-cols-1 items-center gap-4 border-t border-ivory/20 pt-4 text-[0.95rem] font-semibold text-ivory md:grid-cols-3">
                    <p>© Irsyad Dimas</p>
                    <div className="flex gap-10 md:justify-center">
                        <a href={profile.contacts.github} target="_blank" rel="noopener noreferrer" className="group inline-block py-2.5 hover:text-white">
                            GitHub <ArrowNE />
                        </a>
                        <a href={profile.contacts.linkedin} target="_blank" rel="noopener noreferrer" className="group inline-block py-2.5 hover:text-white">
                            LinkedIn <ArrowNE />
                        </a>
                    </div>
                    <a href="#top" className="group inline-flex items-center gap-2 py-2.5 hover:text-white md:justify-self-end">
                        Kembali ke atas <ArrowUp className="transition-transform duration-500 group-hover:-translate-y-1" />
                    </a>
                </div>
            </footer>
        </section>
    );
}
