import { V2Maskot } from "../ui";
import { HeroWordmarkIrsyad } from "../HeroWordmark";
import { halo, CHAPTERS, TOTAL } from "@/content/story";
import { TiltLayer, TiltStage } from "./Tilt";
import WalikWordmark from "./WalikWordmark";
import Words from "./Words";

/**
 * Garis coral kusut di belakang maskot (awal benang merah). Deterministik (server), tergambar
 * sendiri lewat CSS — tetap tampil tanpa JS. Kurva Lissajous + harmonik → kesan "benang ruwet".
 */
function tanglePath() {
    const pts: string[] = [];
    const N = 420;
    for (let i = 0; i <= N; i++) {
        const t = (i / N) * Math.PI * 2 * 1.35;
        const x = 210 + 150 * Math.sin(3 * t + 0.4) + 34 * Math.sin(11 * t) + 12 * Math.cos(23 * t);
        const y = 260 + 205 * Math.sin(2 * t) + 30 * Math.cos(13 * t) + 10 * Math.sin(29 * t);
        pts.push(`${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    // ekor: keluar ke bawah, jadi awal benang yang menjahit seluruh halaman
    pts.push("C 230 560, 200 600, 210 640");
    return pts.join(" ");
}
const TANGLE = tanglePath();

function Tangle({ className = "" }: { className?: string }) {
    return (
        <svg viewBox="0 0 420 640" fill="none" aria-hidden="true" className={`v2-tangle pointer-events-none ${className}`}>
            <path d={TANGLE} pathLength={1} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

export default function SceneHalo() {
    const c = CHAPTERS[0];
    return (
        <section
            id="top"
            data-chapter="0"
            className="scene-halo relative flex min-h-[100svh] items-center justify-center pt-[92px] pb-6 md:pt-[104px] md:pb-8 lg:h-[100svh] lg:overflow-hidden"
        >
            <div className="relative mx-auto flex h-full w-full max-w-[1240px] flex-col items-center justify-between px-4 md:px-6">
                {/* badge salam */}
                <div data-halo-out className="z-20 mb-3 flex w-full shrink-0 items-center justify-center md:mb-2">
                    <div className="inline-flex items-center justify-center rounded-full border border-v2-hairline bg-v2-deep/80 px-5 py-1.5 text-center shadow-sm backdrop-blur-sm">
                        <p className="pl-[0.25em] font-v2-mono text-xs font-bold uppercase tracking-[0.25em] text-v2-sun">{halo.eyebrow.id}</p>
                    </div>
                </div>

                <h1 className="sr-only">Irsyad Dimas (Samid) — Full-Stack Developer, Web Systems, Data &amp; AIoT</h1>

                {/* DESKTOP (lg+): IRSYAD | maskot | DIMAS */}
                <TiltStage className="relative my-auto hidden w-full max-w-[800px] select-none items-center text-v2-ink lg:flex xl:max-w-[860px]">
                    <div data-halo-out className="z-10 flex flex-1 flex-col items-end" aria-hidden="true">
                        <TiltLayer kind="word" className="flex flex-col items-end">
                            <div className="h-[190px] xl:h-[220px]">
                                <HeroWordmarkIrsyad className="h-full w-auto text-v2-ink drop-shadow-[0_10px_20px_rgba(0,0,0,0.45)]" />
                            </div>
                            <p className="mt-3.5 pr-2 font-v2-mono text-xs font-bold uppercase tracking-[0.45em] text-v2-ink/85 xl:text-sm">{halo.roleLeft.id}</p>
                        </TiltLayer>
                    </div>

                    <div className="relative flex h-[190px] w-[190px] shrink-0 items-center justify-center xl:h-[220px] xl:w-[220px]">
                        <TiltLayer kind="maskot" className="absolute inset-0">
                            <div data-halo-out className="absolute left-1/2 top-[-150px] -z-0 h-[600px] w-[400px] -translate-x-[54%] text-v2-coral/80 xl:top-[-170px] xl:h-[660px] xl:w-[440px]">
                                <Tangle className="h-full w-full" />
                            </div>
                            <div data-maskot className="absolute inset-0 flex items-center justify-center">
                                {/* PENGATURAN AVATAR DESKTOP: tinggi h-[680px]/xl/2xl, naik-turun top-[-180px], geser -ml-6 */}
                                <V2Maskot
                                    priority
                                    data-maskot-img=""
                                    className="v2-float pointer-events-none absolute top-[-180px] z-[15] -ml-6 h-[680px] w-auto max-w-none select-none drop-shadow-[0_25px_45px_rgba(0,0,0,0.85)] xl:top-[-200px] xl:h-[750px] 2xl:top-[-210px] 2xl:h-[780px]"
                                />
                            </div>
                        </TiltLayer>
                    </div>

                    <div data-halo-out className="z-10 flex flex-1 flex-col items-start">
                        <TiltLayer kind="word" className="flex flex-col items-start">
                            <div className="h-[190px] drop-shadow-[0_10px_20px_rgba(0,0,0,0.45)] xl:h-[220px]" title="DIMAS ↔ SAMID">
                                <WalikWordmark />
                            </div>
                            <p className="ml-8 mt-3.5 pl-2 font-v2-mono text-xs font-bold uppercase tracking-[0.45em] text-v2-ink/85 xl:text-sm" aria-hidden="true">
                                {halo.roleRight.id}
                            </p>
                        </TiltLayer>
                    </div>
                </TiltStage>

                {/* TABLET & MOBILE (< lg): tumpuk */}
                <div className="my-auto flex w-full max-w-[340px] select-none flex-col items-center gap-3 text-v2-ink sm:max-w-[420px] lg:hidden">
                    <div data-halo-out className="h-[60px] w-auto sm:h-[92px]" aria-hidden="true">
                        <HeroWordmarkIrsyad className="h-full w-auto text-v2-ink" />
                    </div>
                    <div className="relative my-1">
                        <div data-halo-out className="absolute left-1/2 top-1/2 h-[118%] w-[150%] -translate-x-1/2 -translate-y-1/2 text-v2-coral/75" aria-hidden="true">
                            <Tangle className="h-full w-full" />
                        </div>
                        <div data-maskot className="relative">
                            <V2Maskot priority data-maskot-img="" className="v2-float h-[196px] w-auto drop-shadow-[0_15px_25px_rgba(0,0,0,0.6)] sm:h-[270px]" />
                        </div>
                    </div>
                    <div data-halo-out className="h-[60px] w-auto sm:h-[92px]">
                        <WalikWordmark />
                    </div>
                    <div data-halo-out className="mt-2 text-center">
                        <p className="font-v2-display text-[1.65rem] font-black uppercase leading-[.95] sm:text-3xl">
                            <Words text={halo.headline[0].id} className="block" />
                            <Words text={halo.headline[1].id} className="block text-v2-coral" />
                        </p>
                        <p className="mx-auto mt-2 max-w-[30ch] text-sm leading-snug text-v2-muted">{halo.body.id}</p>
                    </div>
                </div>

                {/* CTA — di atas sepatu maskot */}
                <div data-halo-out className="relative z-30 mt-4 flex w-full shrink-0 flex-row items-center justify-center gap-3 sm:w-auto sm:gap-4 lg:mt-[-70px] xl:mt-[-85px]">
                    <a
                        href="#kontak"
                        data-magnet=""
                        className="v2-notch inline-flex flex-1 items-center justify-center gap-2 bg-v2-coral px-5 py-3 font-v2-display text-base font-black uppercase text-v2-canvas shadow-xl shadow-v2-coral/30 transition-all hover:-translate-y-0.5 hover:brightness-110 sm:flex-none sm:px-8 sm:py-3.5 sm:text-lg"
                    >
                        {halo.ctaTalk.id} <span aria-hidden="true">↗</span>
                    </a>
                    <a
                        href="#cara"
                        data-magnet=""
                        className="v2-notch inline-flex flex-1 items-center justify-center gap-2 border border-v2-hairline bg-v2-canvas/80 px-5 py-3 font-v2-display text-base font-black uppercase text-v2-ink shadow-xl shadow-black/40 backdrop-blur-md transition-all hover:-translate-y-0.5 hover:bg-v2-ink hover:text-v2-canvas sm:flex-none sm:px-8 sm:py-3.5 sm:text-lg"
                    >
                        {halo.ctaHow.id} <span aria-hidden="true">↓</span>
                    </a>
                </div>
            </div>

            {/* DESKTOP: headline di sudut kiri bawah, hint di kanan bawah (komposisi poster) */}
            <div data-halo-out className="absolute bottom-8 left-6 z-20 hidden max-w-[250px] lg:block xl:left-10 xl:max-w-[330px]">
                <p className="font-v2-mono text-[10px] uppercase tracking-[.2em] text-v2-sun">
                    {c.n} / {TOTAL} — {c.hud}
                </p>
                <p className="mt-2 font-v2-display text-[1.7rem] font-black uppercase leading-[.92] text-v2-ink xl:text-[2.15rem]">
                    <Words text={halo.headline[0].id} className="block" />
                    <Words text={halo.headline[1].id} className="block text-v2-coral" />
                </p>
                <p className="mt-3 text-sm leading-relaxed text-v2-muted">{halo.body.id}</p>
            </div>
            <p data-halo-out className="absolute bottom-20 right-6 z-20 hidden items-center gap-3 font-v2-mono text-[10px] uppercase tracking-[.22em] text-v2-muted lg:flex xl:right-10">
                <span className="v2-scrollcue" aria-hidden="true" />
                {halo.hint.id}
            </p>
        </section>
    );
}
