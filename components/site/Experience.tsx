"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { type BadgeSide, EXPERIENCE } from "@/content/experience";
import { THEME_EVENT, type Theme, currentTheme } from "@/lib/theme";
import BadgeCard2D from "./BadgeCard2D";
import { shiftX, viewHeight } from "./lanyardLayout";
import type { BadgeArt } from "./lanyardTextures";
import Safe from "./Safe";
import Split from "./Split";
import { Dot } from "./ui";
import { useMotionPrefs } from "./useMotionPrefs";

// WebGL + physics hanya di klien, dimuat saat seksi mendekati viewport
const LanyardScene = dynamic(() => import("./LanyardScene"), { ssr: false });

const HINT_KEY = "samid-hint-lanyard";

type Mode = "2d" | "loading" | "3d";

function canUseWebGL() {
    try {
        const c = document.createElement("canvas");
        return !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
        return false;
    }
}

function saveData() {
    const n = navigator as Navigator & { connection?: { saveData?: boolean } };
    return !!n.connection?.saveData;
}

/**
 * Pengalaman: lanyard fisik di kiri, judul + dua entri di kanan (desktop); satu kolom di mobile.
 * Satu state `side` mengendalikan sisi kartu (3D/2D), tombol entri, dan penanda aktif.
 */
export default function Experience() {
    const section = useRef<HTMLElement>(null);
    const visual = useRef<HTMLDivElement>(null);
    const { still, paused } = useMotionPrefs();
    const [side, setSide] = useState<BadgeSide>("magang");
    const [mode, setMode] = useState<Mode>("2d");
    const [ready, setReady] = useState(false);
    const [art, setArt] = useState<BadgeArt | null>(null);
    const [near, setNear] = useState(false);
    const [inView, setInView] = useState(false);
    const [tabVisible, setTabVisible] = useState(true);
    const [compact, setCompact] = useState(false);
    const [theme, setTheme] = useState<Theme>("dark");
    const [aspect, setAspect] = useState(0.56);
    const [hint, setHint] = useState<null | "drag" | "swipe" | "tap">(null);
    const failed = useRef(false);

    const flip = useCallback(() => setSide((s) => (s === "magang" ? "pendidikan" : "magang")), []);

    const dismissHint = useCallback(() => {
        setHint((h) => {
            if (h) {
                try {
                    localStorage.setItem(HINT_KEY, "1");
                } catch {}
            }
            return null;
        });
    }, []);

    // ukuran, tema, visibilitas tab
    useEffect(() => {
        const mq = matchMedia("(max-width: 1023px)");
        const fit = () => setCompact(mq.matches);
        fit();
        mq.addEventListener("change", fit);
        setTheme(currentTheme());
        const onTheme = (e: Event) => setTheme((e as CustomEvent<Theme>).detail);
        const onVis = () => setTabVisible(!document.hidden);
        window.addEventListener(THEME_EVENT, onTheme);
        document.addEventListener("visibilitychange", onVis);
        return () => {
            mq.removeEventListener("change", fit);
            window.removeEventListener(THEME_EVENT, onTheme);
            document.removeEventListener("visibilitychange", onVis);
        };
    }, []);

    // dekat viewport -> siapkan WebGL; terlihat -> jalankan render & physics
    useEffect(() => {
        const el = visual.current;
        if (!el) return;
        const ro = new ResizeObserver(([e]) => {
            const r = e.contentRect;
            if (r.height > 0) setAspect(r.width / r.height);
        });
        ro.observe(el);
        const ioNear = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "700px 0px" });
        const ioIn = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "80px 0px" });
        ioNear.observe(el);
        ioIn.observe(el);
        return () => {
            ro.disconnect();
            ioNear.disconnect();
            ioIn.disconnect();
        };
    }, []);

    // pilih jalur: 3D bila mampu; mode statis / hemat data / tanpa WebGL -> kartu 2D
    useEffect(() => {
        if (!near || still || failed.current || mode !== "2d") return;
        if (!canUseWebGL() || saveData()) return;
        setMode("loading");
        let alive = true;
        import("./lanyardTextures")
            .then((m) => m.buildBadgeArt())
            .then((a) => {
                if (!alive) return;
                setArt(a);
                setMode("3d");
            })
            .catch(() => {
                failed.current = true;
                if (alive) setMode("2d");
            });
        return () => {
            alive = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [near, still]);

    // petunjuk sesuai kemampuan aktual; hilang selamanya setelah interaksi pertama
    useEffect(() => {
        let done = false;
        try {
            done = localStorage.getItem(HINT_KEY) === "1";
        } catch {}
        if (done) return setHint(null);
        if (mode === "3d" && ready && !paused) setHint(matchMedia("(pointer: fine)").matches ? "drag" : "swipe");
        else if (mode === "2d" || paused) setHint("tap");
    }, [mode, ready, paused]);

    const fail = useCallback(() => {
        failed.current = true;
        setReady(false);
        setMode("2d");
    }, []);

    const pick = (s: BadgeSide) => {
        setSide(s);
        dismissHint();
    };

    const show3d = mode === "3d" && art && ready;

    return (
        <section ref={section} id="pengalaman" aria-labelledby="pengalaman-title" className="relative py-16 md:py-20 lg:py-0">
            <div className="wrap grid lg:grid-cols-[40fr_60fr] lg:grid-rows-[auto_1fr] lg:gap-x-12 xl:gap-x-16">
                <h2 id="pengalaman-title" className="display h-section relative z-10 text-ivory lg:col-start-2 lg:row-start-1 lg:pt-[clamp(5rem,13svh,8rem)]">
                    <Split text="Pengalaman">
                        <Dot />
                    </Split>
                </h2>

                {/* objek: pita masuk dari tepi atas area visual */}
                <div
                    ref={visual}
                    className="relative -mx-5 mt-4 h-[clamp(250px,38svh,380px)] overflow-hidden md:-mx-10 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:-ml-10 lg:-mr-12 lg:mt-0 xl:-mr-16 lg:h-[min(96svh,880px)] lg:min-h-[620px]"
                >
                    <BadgeCard2D side={side} hv={viewHeight(aspect, compact)} shift={shiftX(compact)} onFlip={() => (flip(), dismissHint())} hidden={!!show3d} />
                    {mode === "3d" && art && (
                        <Safe>
                            <div className={`absolute inset-0 transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`}>
                                <LanyardScene
                                    art={art}
                                    side={side}
                                    active={inView && tabVisible}
                                    calm={paused}
                                    compact={compact}
                                    paper={theme === "paper"}
                                    onFlip={flip}
                                    onInteract={dismissHint}
                                    onReady={() => setReady(true)}
                                    onFail={fail}
                                />
                            </div>
                        </Safe>
                    )}
                    {hint && (
                        <p
                            aria-hidden
                            className="pointer-events-none absolute left-[6%] top-[60%] z-10 flex -rotate-[8deg] flex-col items-start font-hand text-[clamp(1.25rem,1.8vw,1.7rem)] leading-none text-orange lg:left-[2%] lg:top-[64%]"
                        >
                            {hint === "drag" ? "tarik aku" : hint === "swipe" ? "geser aku" : "ketuk aku"}
                            <svg viewBox="0 0 70 40" className="ml-8 mt-1 h-8 w-14" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M4 4 C 10 22, 30 32, 62 30" />
                                <path d="M52 22 L 63 30 L 52 37" />
                            </svg>
                        </p>
                    )}
                </div>

                <div className="lg:col-start-2 lg:row-start-2 lg:pb-16">
                    <button
                        type="button"
                        onClick={() => (flip(), dismissHint())}
                        className="link-u mx-auto mt-2 block text-[0.95rem] text-ivory lg:sr-only lg:focus:not-sr-only"
                    >
                        Balik kartu
                        <span className="sr-only"> (sekarang sisi {side === "magang" ? "magang" : "pendidikan"})</span>
                    </button>
                    <ol className="mt-6 lg:mt-10">
                        {EXPERIENCE.map((t, i) => {
                            const on = t.side === side;
                            return (
                                <li key={t.side} data-rv className={`border-b border-hairline pb-7 md:pb-9 ${i ? "pt-6 md:pt-8" : ""}`}>
                                    <button
                                        type="button"
                                        aria-pressed={on}
                                        onClick={() => pick(t.side)}
                                        className="group -ml-1 flex min-h-11 items-center gap-3 rounded-md pl-1 pr-3 text-left"
                                    >
                                        <span aria-hidden className={`h-5 w-1.5 rounded-[2px] transition-colors duration-300 ${on ? "bg-orange" : "bg-ivory/25 group-hover:bg-orange/60"}`} />
                                        <span className={`text-[0.82rem] font-extrabold uppercase tracking-[0.2em] transition-colors ${on ? "text-orange" : "text-muted group-hover:text-orange"}`}>
                                            {t.kicker}
                                        </span>
                                        <span className="sr-only">: tampilkan di kartu ID</span>
                                    </button>
                                    <h3 className="mt-1 text-[clamp(1.7rem,3vw,3rem)] font-extrabold leading-[1.05] tracking-tight text-ivory">{t.title}</h3>
                                    <p className="mt-1.5 text-[clamp(1rem,1.3vw,1.25rem)] font-bold text-ivory/90">{t.sub}</p>
                                    <p className="mt-3 max-w-[34rem] text-[clamp(1rem,1.15vw,1.12rem)] leading-relaxed text-ivory/80">{t.text}</p>
                                </li>
                            );
                        })}
                    </ol>
                </div>
            </div>
        </section>
    );
}
