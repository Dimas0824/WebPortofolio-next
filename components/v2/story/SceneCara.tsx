import { cara } from "@/content/story";
import SectionHead from "./SectionHead";
import FlipCard from "./FlipCard";

/** 02 / 06 — DIBALIK. Mode dunia: section tinggi, panel sticky di atas badai fragmen 3D (timeline di-scrub). */
export default function SceneCara() {
    return (
        <section id="cara" data-chapter="1" data-tall="" className="scene-tall scene-cara relative">
            <div className="scene-sticky">
            <div className="cara-inner mx-auto w-full max-w-[1180px] px-4 md:px-6">
                <SectionHead chapter={1} headline={cara.headline} body={cara.body.id} className="cara-head" />
                <div className="cara-grid mt-10 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4" data-cara-grid>
                    {cara.cards.map((c, i) => (
                        <FlipCard key={i} i={i} q={c.q.id} a={c.a.id} ctx={c.ctx.id} frontLabel={cara.front.id} backLabel={cara.back.id} />
                    ))}
                </div>
                <p className="cara-hint mt-4 font-v2-mono text-[10px] uppercase tracking-[.2em] text-v2-muted" data-fade>
                    {cara.hint.id}
                </p>
            </div>
            </div>
        </section>
    );
}
