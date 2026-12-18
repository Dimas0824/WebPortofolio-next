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
import { ArrowFlip, ArrowNE, Dot, Glint, Rays } from "./ui";

const CLIPS: readonly Clip[] = ["idle", "reaction"];
const DWELL = 300; // ms kursor bertahan sebelum Reaction
const COOLDOWN = 10000; // ms jeda sebelum Reaction boleh lagi
const BASE_ROT = -5;

/** goresan pena: kurva Bezier dengan ketebalan meruncing di kedua ujung (deterministik, aman SSR) */
type Pt = readonly [number, number];
function brush(p: readonly [Pt, Pt, Pt, Pt], w: number, n = 18) {
    const at = (u: number): Pt => {
        const k = [(1 - u) ** 3, 3 * u * (1 - u) ** 2, 3 * u * u * (1 - u), u ** 3];
        return [k.reduce((a, c, i) => a + c * p[i][0], 0), k.reduce((a, c, i) => a + c * p[i][1], 0)];
    };
    const top: string[] = [];
    const bot: string[] = [];
    for (let i = 0; i <= n; i++) {
        const u = i / n;
        const [x, y] = at(u);
        const [x1, y1] = at(Math.max(0, u - 0.001));
        const [x2, y2] = at(Math.min(1, u + 0.001));
        const len = Math.hypot(x2 - x1, y2 - y1) || 1;
        const [nx, ny] = [-(y2 - y1) / len, (x2 - x1) / len];
        const t = w * Math.sin(Math.PI * u) ** 0.22 * (0.8 + 0.2 * (1 - u)) + 0.9;
        top.push(`${(x + nx * t).toFixed(1)} ${(y + ny * t).toFixed(1)}`);
        bot.unshift(`${(x - nx * t).toFixed(1)} ${(y - ny * t).toFixed(1)}`);
    }
    return `M${[...top, ...bot].join(" L")}Z`;
}
const UNDERLINE = [
    brush([[6, 33], [90, 20], [240, 11], [380, 15]], 4.4),
    brush([[104, 44], [175, 37], [262, 23], [384, 17]], 3.9),
];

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
    const underline = useRef<SVGSVGElement>(null);
    const [steam, setSteam] = useState(0);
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

    // tanda tangan & garis bawah judul tergambar sekali saat terlihat
    useEffect(() => {
        // garis bawah diamati lewat induknya: elemen yang tersembunyi clip-path tidak selalu dilaporkan IO
        const pairs = new Map<Element, Element>();
        if (sign.current) pairs.set(sign.current, sign.current);
        if (underline.current?.parentElement) pairs.set(underline.current.parentElement, underline.current);
        const io = new IntersectionObserver(
            (entries) => {
                for (const e of entries) {
                    if (!e.isIntersecting) continue;
                    pairs.get(e.target)?.classList.add("is-drawn");
                    io.unobserve(e.target);
                }
            },
            { threshold: 0.6 },
        );
        pairs.forEach((_, k) => io.observe(k));
        return () => io.disconnect();
    }, []);

    // doodle kopi: uap singkat saat disentuh/dihover (sekali per sentuhan, tidak berulang)
    const puff = () => {
        if (isStaticMode() || document.documentElement.hasAttribute("data-paused")) return;
        setSteam((n) => n + 1);
    };

    return (
        <section id="tentang" aria-labelledby="tentang-title" className="wrap relative py-20 md:py-28" style={{ ["--maxw" as string]: "1280px" }}>
            {/* judul seksi, sama seperti seksi lain */}
            <h2 id="tentang-title" className="display h-section relative z-10 mb-12 text-ivory md:mb-16">
                <Split text="Tentang">
                    <Dot />
                </Split>
            </h2>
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
                                    <span aria-hidden className="pol-curl" />
                                    <svg
                                        aria-hidden
                                        viewBox="0 0 64 48"
                                        className="pol-star pointer-events-none absolute bottom-[5%] right-[15%] w-[14%] -rotate-12 text-[#b84220]"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.6"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path pathLength="1" d="M8 32Q19 15 29 6L32 40Q23 25 5 15Q26 14 45 18Q29 23 8 34" />
                                        <path d="M48 10L52 4M53 16L61 14M51 24L56 27" />
                                    </svg>
                                    <p aria-hidden className="absolute bottom-[5.5%] left-[12%] w-[42%] -rotate-[6deg] font-hand text-[clamp(2rem,3.6vw,2.7rem)] leading-none text-[#1c2a31]">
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
                    <h3 className="display text-[clamp(2.3rem,5.2vw,4.6rem)] text-ivory">
                        <Split text="Panggil aja" />
                        <span className="relative block w-fit">
                            <Split text="Samid">
                                <Dot />
                            </Split>
                            {/* dua goresan pena oranye yang meruncing, tergambar sekali dari kiri */}
                            <svg
                                ref={underline}
                                aria-hidden
                                viewBox="0 0 390 48"
                                preserveAspectRatio="none"
                                className="draw-once absolute -bottom-[0.19em] -left-[0.12em] h-[0.24em] w-[98%] text-orange"
                            >
                                <path d={UNDERLINE[0]} fill="currentColor" />
                                <path d={UNDERLINE[1]} fill="currentColor" />
                            </svg>
                        </span>
                    </h3>
                    <div data-rv className="mt-9 max-w-[30rem] space-y-4 text-[clamp(1.02rem,1.25vw,1.2rem)] font-medium leading-[1.55] text-ivory/90">
                        <p>Saya Irsyad Dimas, mahasiswa Teknik Informatika di Politeknik Negeri Malang.</p>
                        <p>Saya suka bikin aplikasi web dan bereksperimen dengan data dan IoT.</p>
                    </div>
                    <div data-rv className="mt-8 flex items-end gap-8 text-[clamp(1rem,1.15vw,1.1rem)]">
                        <a href={profile.contacts.github} target="_blank" rel="noopener noreferrer" className="link-u">
                            GitHub <ArrowNE />
                        </a>
                        <a href={profile.contacts.linkedin} target="_blank" rel="noopener noreferrer" className="link-u">
                            LinkedIn <ArrowNE />
                        </a>
                        {/* doodle kopi (dekoratif; disembunyikan di layar sempit) */}
                        <span aria-hidden className="coffee ml-4 hidden w-[4.25rem] text-ivory sm:block" onPointerEnter={puff} onPointerDown={puff}>
                            <svg viewBox="0 0 70 70" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="w-full overflow-visible">
                                <g key={steam} className={steam ? "coffee-steam is-on" : "coffee-steam"} stroke="#ff6035" strokeWidth="2.6">
                                    <path d="M24 20 c -5 -5 5 -8 0 -14" />
                                    <path d="M34 18 c -5 -5 5 -8 0 -14" />
                                </g>
                                <path d="M12 30 h34 v14 a15 15 0 0 1 -15 15 h-4 a15 15 0 0 1 -15 -15 Z" />
                                <path d="M46 34 h4 a7 7 0 0 1 0 14 h-5" />
                                <path d="M54 20 l6 -5 M57 27 l8 -1" stroke="#ff6035" strokeWidth="2.6" />
                            </svg>
                        </span>
                    </div>
                </div>
            </div>
        </section>
    );
}
