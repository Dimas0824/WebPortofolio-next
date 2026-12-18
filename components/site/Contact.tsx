"use client";
import { useEffect, useRef, useState } from "react";
import profile from "@/content/profile";
import { MOTION_EVENT, isMotionPaused, setMotionPaused } from "@/lib/mascot";
import { MEDIA, type Clip, isStaticMode } from "@/lib/media";
import AlphaVideo from "./AlphaVideo";
import Safe from "./Safe";
import Split from "./Split";
import { useMascot } from "./useMascot";
import { ArrowNE, ArrowUp, Dot } from "./ui";

const CLIPS: readonly Clip[] = ["idle", "wave", "reaction"];

type CopyState = "idle" | "ok" | "fail";

export default function Contact() {
    const email = profile.contacts.email;
    const section = useRef<HTMLElement>(null);
    const avatar = useRef<HTMLDivElement>(null);
    const address = useRef<HTMLSpanElement>(null);
    const m = useMascot({ id: "contact", clips: CLIPS, root: avatar });
    const [copy, setCopy] = useState<CopyState>("idle");
    const [paused, setPaused] = useState(false);
    const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const waved = useRef(false);
    const plane = useRef<SVGGElement>(null);
    const flight = useRef<SVGPathElement>(null);
    const [aim, setAim] = useState(false);

    // pesawat diletakkan di ujung jalur, menghadap arah jalur
    const placeAt = (path: SVGPathElement, g: SVGGElement, t: number) => {
        const L = path.getTotalLength();
        const p = path.getPointAtLength(L * t);
        const q = path.getPointAtLength(Math.min(L, L * t + 1));
        const o = path.getPointAtLength(Math.max(0, L * t - 1));
        const ang = (Math.atan2(q.y - o.y, q.x - o.x) * 180) / Math.PI;
        g.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${ang.toFixed(1)})`);
    };
    const flyRaf = useRef(0);
    useEffect(() => {
        if (plane.current && flight.current) placeAt(flight.current, plane.current, 1);
        return () => cancelAnimationFrame(flyRaf.current);
    }, []);

    // klik "Kirim email": pesawat terbang mengikuti jalur. Tidak menahan mailto (tanpa preventDefault).
    const fly = () => {
        const g = plane.current;
        const path = flight.current;
        if (!g || !path || isStaticMode() || isMotionPaused()) return;
        cancelAnimationFrame(flyRaf.current);
        const t0 = performance.now();
        const D = 1100;
        const step = (now: number) => {
            const k = Math.min(1, (now - t0) / D);
            const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
            placeAt(path, g, e);
            g.style.opacity = String(Math.min(1, k * 8));
            if (k < 1) flyRaf.current = requestAnimationFrame(step);
        };
        flyRaf.current = requestAnimationFrame(step);
    };

    // lambai sekali saat Kontak pertama terlihat; sesudahnya idle
    useEffect(() => {
        if (!m.mode || !section.current) return;
        const io = new IntersectionObserver(
            ([e]) => {
                if (!e.isIntersecting || waved.current) return;
                waved.current = true;
                m.play("wave", { user: true });
                io.disconnect();
            },
            { threshold: 0.4 },
        );
        io.observe(section.current);
        return () => io.disconnect();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [m.mode]);

    useEffect(() => {
        setPaused(isMotionPaused());
        const on = (e: Event) => setPaused((e as CustomEvent<boolean>).detail);
        window.addEventListener(MOTION_EVENT, on);
        return () => {
            window.removeEventListener(MOTION_EVENT, on);
            if (copyTimer.current) clearTimeout(copyTimer.current);
        };
    }, []);

    const doCopy = async () => {
        if (copyTimer.current) clearTimeout(copyTimer.current);
        try {
            await navigator.clipboard.writeText(email);
            setCopy("ok");
            // reaksi avatar atas salinan yang berhasil
            m.play("reaction", { user: true });
            copyTimer.current = setTimeout(() => setCopy("idle"), 2000);
        } catch {
            // gagal: alamat diseleksi supaya bisa disalin manual
            const el = address.current;
            if (el) {
                const r = document.createRange();
                r.selectNodeContents(el);
                const sel = getSelection();
                sel?.removeAllRanges();
                sel?.addRange(r);
            }
            setCopy("fail");
            copyTimer.current = setTimeout(() => setCopy("idle"), 6000);
        }
    };

    const waving = m.shown === "wave" || m.mode === "still";

    return (
        <section ref={section} id="kontak" aria-labelledby="kontak-title" className="relative overflow-hidden pt-20 md:pt-24">
            <div className="wrap grid items-end gap-4 md:grid-cols-[1.15fr_1fr] md:gap-8" style={{ ["--maxw" as string]: "1240px" }}>
                <div className="self-center pb-6 md:pb-20">
                    <h2 id="kontak-title" className="display text-[clamp(3.2rem,8vw,7.2rem)] leading-[0.86] text-ivory">
                        <span className="block">
                            <Split text="Yuk," />
                        </span>
                        <Split text="ngobrol">
                            <Dot />
                        </Split>
                    </h2>
                    <div data-rv className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-3 sm:gap-x-8">
                        <a
                            href={`mailto:${email}`}
                            onClick={fly}
                            onPointerEnter={() => setAim(true)}
                            onPointerLeave={() => setAim(false)}
                            onFocus={() => setAim(true)}
                            onBlur={() => setAim(false)}
                            className="pill pill-cta px-6 py-3 text-[clamp(1rem,1.2vw,1.15rem)]"
                        >
                            Kirim email <ArrowNE />
                        </a>
                        <button type="button" onClick={doCopy} className="copy-email inline-flex min-h-11 min-w-[6.8em] items-center gap-2 text-[clamp(1rem,1.2vw,1.15rem)] font-bold text-ivory transition-colors hover:text-orange">
                            {copy === "ok" ? (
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
                                        <path className="copy-tick" pathLength="1" d="M4 12.5 9.5 18 20 6" />
                                    </svg>
                                </span>
                            ) : (
                                <>
                                    Salin email
                                    <svg aria-hidden viewBox="0 0 24 24" className="size-[1em] overflow-visible" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                                        <path d="M5 16H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v1" />
                                        <rect x="8" y="8" width="13" height="13" rx="2" />
                                    </svg>
                                </>
                            )}
                        </button>
                        {/* pesawat kertas di ruang antara CTA dan avatar (layar lebar saja) */}
                        <svg aria-hidden viewBox="0 0 220 110" className={`paper-flight hidden h-[6.5rem] min-w-[10rem] flex-1 self-end overflow-visible lg:block ${aim ? "is-aim" : ""}`}>
                            <path
                                ref={flight}
                                d="M2 96 C 40 100, 70 92, 86 74 C 100 58, 82 44, 74 56 C 66 70, 96 78, 120 66 C 150 52, 176 34, 206 16"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeDasharray="6 7"
                                strokeLinecap="round"
                                className="text-ivory/45"
                            />
                            <g ref={plane} transform="translate(206 16) rotate(-31)">
                                <g className="paper-plane">
                                    {/* hidung pesawat di titik jalur, menghadap +x */}
                                    <path d="M6 0 L-26 -12 L-14 0 L-26 12 Z" fill="#f2efda" />
                                    <path d="M6 0 L-14 0 L-26 12 Z" fill="#c9c4ad" />
                                    <path d="M-14 0 L-20 4 L-17 0 Z" fill="#ff6035" />
                                </g>
                            </g>
                        </svg>
                    </div>
                    <p data-rv className="mt-6 text-[clamp(1.1rem,1.8vw,1.75rem)] font-bold text-ivory">
                        {/* klik alamat = salin; teks tetap bisa diseleksi manual */}
                        <button type="button" onClick={doCopy} className="break-all text-left transition-colors hover:text-orange" aria-label={`Salin alamat email ${email}`}>
                            <span ref={address} className="select-all">
                                {email}
                            </span>
                        </button>
                    </p>
                    <p role="status" className="mt-2 min-h-[1.5em] text-[0.95rem] font-semibold text-muted">
                        {copy === "ok" ? "Alamat email tersalin." : copy === "fail" ? "Gagal menyalin otomatis. Alamat sudah diseleksi, tekan Ctrl+C (atau tahan lalu Salin)." : ""}
                    </p>
                </div>

                {/* Samid melambai: setengah badan, terpotong garis footer */}
                <div className="relative mx-auto w-[min(88vw,32rem)] md:mx-0 md:justify-self-start">
                    <div aria-hidden className="absolute inset-x-[5%] bottom-0 top-[8%] rounded-full bg-[radial-gradient(closest-side,var(--avatar-glow),transparent)]" />
                    <div ref={avatar} className="relative aspect-[720/790] overflow-hidden">
                        {m.mode === "video" ? (
                            <Safe
                                fallback={
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={MEDIA.wave.still} alt="" className="absolute inset-x-0 top-0 aspect-[9/16] w-full" />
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
                                        className={`absolute inset-x-0 top-0 aspect-[9/16] w-full ${m.shown === c ? "opacity-100" : "opacity-0"}`}
                                    />
                                ))}
                            </Safe>
                        ) : (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={MEDIA[m.shown].still} alt="" loading="lazy" className="absolute inset-x-0 top-0 aspect-[9/16] w-full" />
                        )}
                        <button
                            type="button"
                            onClick={() => m.play("wave", { user: true })}
                            aria-label="Lambaikan tangan Samid"
                            className="absolute inset-x-[22%] bottom-0 top-[8%] cursor-pointer"
                        />
                    </div>
                    {/* goresan aksi di dekat tangan */}
                    <svg
                        aria-hidden
                        viewBox="0 0 80 80"
                        className={`pointer-events-none absolute left-[2%] top-[11%] w-[15%] text-orange transition-all duration-300 ease-spring ${waving ? "scale-100 opacity-100" : "scale-50 opacity-0"}`}
                    >
                        <g fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round">
                            <path d="M50 10 L60 28" />
                            <path d="M26 22 L46 36" />
                            <path d="M14 52 L38 52" />
                        </g>
                    </svg>
                </div>
            </div>

            <footer className="wrap relative pb-8" style={{ ["--maxw" as string]: "1240px" }}>
                <div className="grid grid-cols-1 items-center gap-x-4 gap-y-1 border-t border-ivory/20 pt-4 text-[0.95rem] font-semibold text-ivory md:grid-cols-[1fr_auto_1fr]">
                    <p>© Irsyad Dimas</p>
                    <div className="flex flex-wrap gap-x-8 md:justify-center">
                        <a href={profile.contacts.github} target="_blank" rel="noopener noreferrer" className="group inline-block py-2.5 hover:text-strong">
                            GitHub <ArrowNE />
                        </a>
                        <a href={profile.contacts.linkedin} target="_blank" rel="noopener noreferrer" className="group inline-block py-2.5 hover:text-strong">
                            LinkedIn <ArrowNE />
                        </a>
                        <button type="button" onClick={() => setMotionPaused(!paused)} aria-pressed={paused} className="py-2.5 text-ivory/80 hover:text-strong">
                            {paused ? "Putar animasi" : "Jeda animasi"}
                        </button>
                    </div>
                    <a href="#top" className="group inline-flex items-center gap-2 py-2.5 hover:text-strong md:justify-self-end">
                        Kembali ke atas <ArrowUp className="transition-transform duration-300 group-hover:-translate-y-1" />
                    </a>
                </div>
            </footer>
        </section>
    );
}
