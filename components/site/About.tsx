"use client";
import gsap from "gsap";
import Image from "next/image";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import profile from "@/content/profile";
import { MEDIA, type Clip, isStaticMode } from "@/lib/media";
import AlphaVideo from "./AlphaVideo";
import Safe from "./Safe";
import Split from "./Split";
import { useMascot } from "./useMascot";
import { ArrowFlip, ArrowNE, Glint, Rays } from "./ui";

const CLIPS: readonly Clip[] = ["idle", "reaction"];
const DWELL = 300; // ms kursor bertahan sebelum Reaction
const COOLDOWN = 10000; // ms jeda sebelum Reaction boleh lagi
const BASE_ROT = -5;

/**
 * Bingkai video di dalam foto: video 9:16 diperbesar & digeser supaya kepala-bahu mengisi foto
 * (bbox karakter x 26–80%, kepala mulai 6.6% dari atas).
 */
const CROP: CSSProperties = { width: "150%", left: "-29.5%", top: "-9%" };

export default function About() {
    const [flipped, setFlipped] = useState(false);
    const flippedRef = useRef(false);
    flippedRef.current = flipped;
    const photo = useRef<HTMLDivElement>(null);
    const scene = useRef<HTMLDivElement>(null);
    const sign = useRef<SVGPathElement>(null);
    const m = useMascot({ id: "polaroid", clips: CLIPS, root: photo, canIdle: () => !flippedRef.current });

    // klik/ketuk/Enter/Spasi: balik foto. Video sisi depan berhenti saat dibalik.
    const flip = () => {
        const next = !flipped;
        setFlipped(next);
        flippedRef.current = next;
        if (next) m.stop();
        else m.resume();
    };

    // hover: tahan ±300ms -> Reaction sekali; pemicu ulang setelah kursor keluar DAN 10 detik berlalu
    useEffect(() => {
        const el = scene.current;
        if (!el || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
        let t: ReturnType<typeof setTimeout> | undefined;
        let armed = true;
        let last = -COOLDOWN;
        const enter = () => {
            if (!armed || flippedRef.current || Date.now() - last < COOLDOWN) return;
            t = setTimeout(() => {
                if (flippedRef.current) return;
                if (m.play("reaction")) {
                    last = Date.now();
                    armed = false;
                }
            }, DWELL);
        };
        const leave = () => {
            clearTimeout(t);
            armed = true;
        };
        el.addEventListener("pointerenter", enter);
        el.addEventListener("pointerleave", leave);
        return () => {
            clearTimeout(t);
            el.removeEventListener("pointerenter", enter);
            el.removeEventListener("pointerleave", leave);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [m.play]);

    // bingkai miring 3–4° mengikuti kursor, berporos di selotip; pantulan & bayangan searah
    useEffect(() => {
        const el = scene.current;
        if (!el) return;
        gsap.set(el, { rotation: BASE_ROT, transformOrigin: "44% 0%" });
        if (isStaticMode() || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
        const rot = gsap.quickTo(el, "rotation", { duration: 0.6, ease: "power3.out" });
        const ry = gsap.quickTo(el, "rotationY", { duration: 0.6, ease: "power3.out" });
        const move = (e: PointerEvent) => {
            const r = el.getBoundingClientRect();
            const nx = gsap.utils.clamp(-1, 1, ((e.clientX - r.left) / r.width) * 2 - 1);
            rot(BASE_ROT + nx * 3.5);
            ry(nx * 4);
            el.style.setProperty("--pol-sx", `${(-nx * 10).toFixed(1)}px`);
            el.style.setProperty("--pol-ang", `${(115 + nx * 30).toFixed(0)}deg`);
        };
        const leave = () => {
            rot(BASE_ROT);
            ry(0);
            el.style.setProperty("--pol-sx", "0px");
            el.style.setProperty("--pol-ang", "115deg");
        };
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerleave", leave);
        return () => {
            el.removeEventListener("pointermove", move);
            el.removeEventListener("pointerleave", leave);
        };
    }, []);

    // tanda tangan tergambar sekali saat terlihat
    useEffect(() => {
        const p = sign.current;
        if (!p) return;
        const io = new IntersectionObserver(
            ([e]) => {
                if (!e.isIntersecting) return;
                p.classList.add("is-drawn");
                io.disconnect();
            },
            { threshold: 0.6 },
        );
        io.observe(p);
        return () => io.disconnect();
    }, []);

    return (
        <section id="tentang" aria-labelledby="tentang-title" className="wrap relative py-20 md:py-28" style={{ ["--maxw" as string]: "1280px" }}>
            <div className="grid items-center gap-14 md:grid-cols-[42fr_58fr] md:gap-12 lg:gap-20">
                {/* polaroid: depan = Samid (video idle), belakang = "Di balik Samid" */}
                <div data-rv="pop" className="relative mx-auto w-[min(78vw,21rem)] md:mx-0 md:ml-auto md:w-full md:max-w-[24rem]">
                    <Rays className="-right-4 -top-9 w-16 md:-right-7 md:-top-10 md:w-[4.5rem]" />
                    <div ref={scene} className="flip-scene relative">
                        <button
                            type="button"
                            onClick={flip}
                            aria-pressed={flipped}
                            aria-label={flipped ? "Lihat foto" : "Balik foto"}
                            className="block w-full cursor-pointer text-left"
                        >
                            <div className="flip-card relative grid" data-flipped={flipped}>
                                {/* depan */}
                                <div className="flip-face paper relative col-start-1 row-start-1 rounded-[6px] p-[5.5%] pb-[22%]">
                                    <div
                                        ref={photo}
                                        className="on-dark relative aspect-[96/105] overflow-hidden rounded-[2px] bg-[radial-gradient(120%_90%_at_50%_30%,#3d9099,#1f5f69_55%,#163f48)] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.15)]"
                                    >
                                        {m.mode === "video" ? (
                                            <Safe
                                                fallback={
                                                    <Image src="/media/samid-polaroid.webp" alt="" fill sizes="(min-width: 768px) 384px, 78vw" className="object-cover" />
                                                }
                                            >
                                                <div aria-hidden className="absolute aspect-[9/16]" style={CROP}>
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
                                                </div>
                                            </Safe>
                                        ) : (
                                            <Image src="/media/samid-polaroid.webp" alt="" fill sizes="(min-width: 768px) 384px, 78vw" className="object-cover" />
                                        )}
                                        <span className="sr-only">Samid, avatar 3D Irsyad Dimas: bertopi terbalik, berkacamata, dan berjaket denim</span>
                                        <div aria-hidden className="pol-sheen pointer-events-none absolute inset-0" />
                                    </div>
                                    <p aria-hidden className="absolute bottom-[5.5%] left-[12%] -rotate-[6deg] font-hand text-[clamp(2rem,3.6vw,2.7rem)] leading-none text-[#1c2a31]">
                                        Samid
                                        <svg viewBox="0 0 200 20" className="-mt-1 ml-[8%] block w-[92%] text-[#1c2a31]" fill="none">
                                            <path ref={sign} className="sign-path" d="M2 14 C 50 4, 120 2, 198 9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                                        </svg>
                                    </p>
                                </div>
                                {/* belakang */}
                                <div className="flip-face flip-back paper relative col-start-1 row-start-1 rounded-[6px] p-[5.5%] pb-[22%]">
                                    <div className="on-dark relative aspect-[96/105] overflow-hidden rounded-[2px] bg-petrol">
                                        <Image
                                            src="/media/samid-dibalik.webp"
                                            alt="Topi hitam terbalik berlogo D dan kacamata bulat melayang"
                                            fill
                                            sizes="(min-width: 768px) 384px, 78vw"
                                            className="object-cover"
                                            loading="lazy"
                                        />
                                    </div>
                                    <p className="absolute bottom-[6.5%] left-[9%] right-[6%] -rotate-[3deg] font-hand text-[clamp(1.35rem,2.4vw,1.8rem)] leading-none text-[#1c2a31]">
                                        Samid itu Dimas <span className="text-[#c2421f]">dibalik</span>.
                                    </p>
                                </div>
                            </div>
                        </button>
                        <span aria-hidden className="tape pointer-events-none absolute left-[26%] top-[-3.5%] h-[9%] w-[36%] -rotate-[4deg]" />
                    </div>
                    <Glint className="-bottom-6 right-[12%]" size={24} delay={0.6} />
                    <p className="mt-6 flex items-center justify-center gap-2 text-[0.85rem] font-semibold text-muted md:justify-start md:pl-4" aria-live="polite">
                        <ArrowFlip /> {flipped ? "Lihat foto" : "Balik foto"}
                    </p>
                </div>

                <div className="relative">
                    <h2 id="tentang-title" className="display h-section text-ivory">
                        <Split text="Panggil aja" />
                        <span className="relative block w-fit">
                            <Split text="Samid." />
                            <svg aria-hidden viewBox="0 0 440 30" preserveAspectRatio="none" className="absolute -bottom-[0.16em] left-0 h-[0.16em] w-[102%] text-orange">
                                <path
                                    d="M3 18 C 60 9, 160 8, 250 11 S 400 16, 437 10 L 436 19 C 380 23, 300 18, 230 19 S 70 25, 5 26 Z"
                                    fill="currentColor"
                                />
                            </svg>
                        </span>
                    </h2>
                    <div data-rv className="mt-9 max-w-[30rem] space-y-4 text-[clamp(1.02rem,1.25vw,1.2rem)] font-medium leading-[1.55] text-ivory/90">
                        <p>Saya Irsyad Dimas, mahasiswa Teknik Informatika di Politeknik Negeri Malang.</p>
                        <p>Saya suka bikin aplikasi web dan bereksperimen dengan data dan IoT.</p>
                    </div>
                    <div data-rv className="mt-8 flex gap-8 text-[clamp(1rem,1.15vw,1.1rem)]">
                        <a href={profile.contacts.github} target="_blank" rel="noopener noreferrer" className="link-u">
                            GitHub <ArrowNE />
                        </a>
                        <a href={profile.contacts.linkedin} target="_blank" rel="noopener noreferrer" className="link-u">
                            LinkedIn <ArrowNE />
                        </a>
                    </div>
                </div>
            </div>
        </section>
    );
}
