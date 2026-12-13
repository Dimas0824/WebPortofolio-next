import profile from "@/content/profile";
import { orang } from "@/content/story";
import SectionHead from "./SectionHead";
import Reveal from "./Reveal";
import Koi from "./Koi";

/** baris spesifikasi kartu ID */
function Spec({ k, v, accent = false }: { k: string; v: string; accent?: boolean }) {
    return (
        <div className="flex items-baseline justify-between gap-3 border-b border-v2-hairline/40 pb-1.5">
            <span className="text-[10px] uppercase tracking-wider text-v2-muted">{k}</span>
            <span className={`text-right font-semibold tracking-wide ${accent ? "text-v2-sun" : "text-v2-ink"}`}>{v}</span>
        </div>
    );
}

/** 05 / 06 — ORANGNYA. Kartu ID ASCII (+ ALIAS & STATUS) di atas kolam koi 3D. Klik kolam → koi balik arah. */
export default function SceneOrang() {
    const c = orang.card;
    return (
        <section id="about" data-chapter="4" data-cursor-world="klik kolam" className="relative overflow-hidden py-28 md:py-40">
            {/* koi DOM hanya di mode tanpa 3D; di mode dunia koinya ada di kolam 3D */}
            <div className="flow-only pointer-events-none absolute inset-x-0 top-10 h-[120px] [&>button]:pointer-events-auto">
                <Koi label={orang.koi.id} />
            </div>
            <div className="relative mx-auto max-w-[1180px] px-4 md:px-6">
                <SectionHead chapter={4} headline={orang.headline} className="mb-10" />
                <div className="v2-glass grid gap-8 rounded-[24px] p-6 md:grid-cols-[40%_1fr] md:p-10">
                    {/* Kartu ID (dipertahankan, + ALIAS & STATUS) */}
                    <div className="relative">
                        <span aria-hidden="true" className="absolute -left-0.5 -top-3 z-10 pr-1 font-v2-mono text-[10px] uppercase tracking-[.2em] text-v2-sun">
                            ID.SYS
                        </span>
                        <div className="relative flex aspect-[4/5] w-full flex-col justify-between overflow-hidden rounded-[16px] border border-v2-hairline bg-v2-canvas/75 p-6 shadow-lg backdrop-blur-md md:p-7">
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 opacity-[0.09]"
                                style={{
                                    backgroundImage: "radial-gradient(circle at 50% 30%, #2a5c6d 0%, transparent 70%), radial-gradient(circle, #ecefdc 1px, transparent 1px)",
                                    backgroundSize: "100% 100%, 14px 14px",
                                }}
                            />
                            {[
                                ["top-2.5 left-2.5", "┌──"],
                                ["top-2.5 right-2.5", "──┐"],
                                ["bottom-2.5 left-2.5", "└──"],
                                ["bottom-2.5 right-2.5", "──┘"],
                            ].map(([pos, ch]) => (
                                <div key={pos} aria-hidden="true" className={`pointer-events-none absolute ${pos} select-none font-v2-mono text-[9px] text-v2-sun/50`}>
                                    {ch}
                                </div>
                            ))}
                            <div className="relative z-10 flex items-center justify-between border-b border-v2-hairline/80 pb-3.5">
                                <div className="flex items-center gap-2.5">
                                    <div className="relative h-6 w-8 rounded-[3px] border border-v2-sun/50 bg-gradient-to-br from-v2-sun/25 via-v2-sun/10 to-transparent p-0.5" aria-hidden="true">
                                        <div className="relative flex h-full w-full items-center justify-center rounded-[2px] border border-v2-sun/30">
                                            <div className="absolute inset-x-0 h-[1px] bg-v2-sun/40" />
                                            <div className="absolute inset-y-0 w-[1px] bg-v2-sun/40" />
                                            <div className="h-2 w-2 rounded-[1px] border border-v2-sun/70 bg-v2-canvas/90" />
                                        </div>
                                    </div>
                                    <div>
                                        <span className="block font-v2-mono text-[10px] font-bold uppercase leading-none tracking-[0.2em] text-v2-sun">DEV // ID-01</span>
                                        <span className="mt-1 block font-v2-mono text-[8px] uppercase tracking-[0.25em] text-v2-muted">BIO-KEY: 0824</span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5">
                                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                                    <span className="font-v2-mono text-[8.5px] font-semibold uppercase tracking-[0.18em] text-emerald-300">SYS: ONLINE</span>
                                </div>
                            </div>
                            <div className="relative z-10 my-auto py-1">
                                <p className="mb-1 font-v2-mono text-[8.5px] uppercase tracking-[0.28em] text-v2-muted/80">OPERATOR IDENTITY</p>
                                <h3 className="font-v2-display text-4xl font-bold uppercase tracking-tight text-v2-ink sm:text-5xl">SAMID</h3>
                                <p className="mt-0.5 font-v2-mono text-[11px] font-bold uppercase tracking-[0.2em] text-v2-coral">{profile.name}</p>
                                <div className="mt-4 space-y-2 font-v2-mono text-[11px]">
                                    <Spec k="ALIAS" v={c.alias} accent />
                                    <Spec k="STATUS" v={c.status} accent />
                                    <Spec k="ROLE" v={c.role} />
                                    <Spec k="FOCUS" v={c.focus} />
                                    <Spec k="BASE" v={c.base} />
                                </div>
                            </div>
                            <div className="relative z-10 flex items-center justify-between border-t border-v2-hairline/80 pt-3">
                                <div className="space-y-0.5 font-v2-mono">
                                    <span className="block text-[7.5px] uppercase tracking-[0.25em] text-v2-muted/70">PROTOCOL</span>
                                    <span className="text-[9px] font-bold uppercase tracking-wider text-v2-sun">PROBLEM → CODE</span>
                                </div>
                                <div aria-hidden="true" className="flex h-5 select-none items-end gap-[2px] opacity-70">
                                    {["1px h-full sun", "2px h-3 ink", "1px h-full ink", "3px h-4 sun", "1px h-full ink", "2px h-2 ink", "1px h-full sun", "3px h-full ink", "1px h-3.5 ink", "2px h-full sun"].map((b, i) => {
                                        const [w, h, col] = b.split(" ");
                                        return <span key={i} className={`${h} ${col === "sun" ? "bg-v2-sun" : "bg-v2-ink"}`} style={{ width: w }} />;
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col justify-center">
                        <Reveal>
                            <p className="max-w-xl leading-relaxed text-v2-ink/90">{orang.body.id}</p>
                        </Reveal>
                        <Reveal delay={0.08}>
                            <p className="mt-4 max-w-xl leading-relaxed text-v2-muted">{orang.hobby.id}</p>
                        </Reveal>
                        <p className="world-only mt-6 inline-flex items-center gap-2 font-v2-mono text-[10px] uppercase tracking-[.2em] text-v2-sun">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-v2-sun" aria-hidden /> {orang.pondHint.id}
                        </p>
                        {profile.philosophy && (
                            <blockquote className="mt-8 font-v2-display text-2xl font-bold uppercase leading-tight text-v2-ink md:text-3xl">&ldquo;{profile.philosophy}&rdquo;</blockquote>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}
