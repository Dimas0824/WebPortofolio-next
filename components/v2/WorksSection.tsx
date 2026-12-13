import type React from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import type { PortfolioItem } from "@/content/types";
import CineSection from "@/components/cinematic/CineSection";
import Words from "@/components/cinematic/Words";
import WorkCover from "./WorkCover";

/**
 * WORKS ringkas (±1 layar): 3 proyek unggulan sebagai kartu besar + sisanya di daftar yang bisa dibuka.
 * Daftar memakai <details> native: tanpa JS, bisa dibuka keyboard, dan isinya tetap ter-crawl mesin pencari.
 */
const pad = (n: number) => String(n).padStart(2, "0");

function FeaturedCard({ work, index }: { work: PortfolioItem; index: number }) {
  return (
    <a
      href={work.link}
      target="_blank"
      rel="noopener noreferrer"
      data-step="1"
      className="v2-feat group w-[76vw] max-w-[340px] shrink-0 snap-center md:w-auto md:max-w-none"
    >
      <div className="v2-feat-cover">
        <WorkCover work={work} index={index} />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="font-v2-mono text-[11px] uppercase tracking-[.1em]">
          <span className="text-v2-sun">{pad(index + 1)}</span> <span className="text-v2-muted">/ {work.category ?? "Web"}</span>
        </p>
        <h3 className="mt-3 pb-[2px] font-v2-display text-[26px] font-bold uppercase leading-[1.02] text-v2-ink [text-wrap:balance] md:text-[28px]">
          {work.title}
        </h3>
        <p className="v2-feat-desc mt-3 text-sm leading-relaxed text-v2-muted">{work.description}</p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div className="flex flex-wrap gap-1.5">
            {work.tech.slice(0, 3).map((t) => (
              <span key={t} className="rounded-full bg-v2-canvas/55 px-2.5 py-1 font-v2-mono text-[10px] uppercase text-v2-muted">
                {t}
              </span>
            ))}
          </div>
          <span
            aria-hidden="true"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-v2-canvas/60 text-v2-ink transition-colors group-hover:bg-v2-coral group-hover:text-v2-canvas"
          >
            <ArrowUpRight className="h-5 w-5" strokeWidth={2.25} />
          </span>
        </div>
      </div>
      <span className="sr-only"> (buka repositori GitHub di tab baru)</span>
    </a>
  );
}

function Row({ work, index, order }: { work: PortfolioItem; index: number; order: number }) {
  return (
    <li style={{ "--i": order } as React.CSSProperties}>
      <a
        href={work.link}
        target="_blank"
        rel="noopener noreferrer"
        className="v2-row grid grid-cols-[2.25rem_1fr_auto] items-center gap-4 rounded-lg py-3.5 pr-2 md:grid-cols-[2.5rem_5.5rem_1fr_16rem_auto] md:gap-6"
      >
        <span className="font-v2-mono text-xs tabular-nums text-v2-sun">{pad(index + 1)}</span>
        <span className="v2-row-thumb hidden md:block">
          <WorkCover work={work} index={index} />
        </span>
        <span className="min-w-0">
          <span className="block truncate font-v2-display text-xl font-bold uppercase leading-tight text-v2-ink md:text-2xl">{work.title}</span>
          <span className="mt-0.5 block truncate text-[13px] text-v2-muted md:hidden">{work.category}</span>
          <span className="mt-0.5 hidden truncate text-[13px] text-v2-muted md:block">{work.description}</span>
        </span>
        <span className="hidden truncate text-right font-v2-mono text-[11px] uppercase tracking-[.06em] text-v2-muted md:block">
          {work.tech.slice(0, 3).join(" · ")}
        </span>
        <ArrowUpRight aria-hidden="true" className="v2-row-arrow h-5 w-5 text-v2-muted" />
      </a>
    </li>
  );
}

export default function WorksSection({ featured, rest }: { featured: PortfolioItem[]; rest: PortfolioItem[] }) {
  return (
    <CineSection id="works" chapter={4} scene="archive" pin={1.3} className="flex min-h-screen flex-col justify-center pb-10 pt-24">
      <div className="mx-auto max-w-[1180px] px-4 md:px-6">
        <div className="mb-8">
          <p className="font-v2-mono text-[11px] uppercase tracking-[.28em] text-v2-sun">Chapter Five — Works</p>
          <h2 className="mt-3 font-v2-display font-black uppercase leading-[.92] text-v2-ink text-[clamp(2.6rem,5vw,4.5rem)]">
            <span className="block md:inline"><Words text="Yang pernah" /></span>{" "}
            <span className="block md:inline"><Words text="dibangun." accent /></span>
          </h2>
        </div>

        {/* HP: geser horizontal (tetap ±1 layar); md+: 3 kolom */}
        <div data-loop className="v2-reel -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 md:pb-0">
          {featured.map((w, i) => (
            <FeaturedCard key={w.title} work={w} index={i} />
          ))}
        </div>

        {rest.length > 0 && (
          <details data-step="2" className="v2-more mt-8">
            <summary className="v2-notch inline-flex items-center gap-3 border border-v2-hairline px-6 py-3.5 font-v2-display text-lg font-black uppercase text-v2-ink transition-colors hover:bg-v2-ink hover:text-v2-canvas">
              <span className="v2-more-label-closed">Lihat {rest.length} proyek lainnya</span>
              <span className="v2-more-label-open">Tutup daftar</span>
              <ChevronDown aria-hidden="true" className="v2-more-chev h-5 w-5" />
            </summary>
            <ul className="mt-6 divide-y divide-v2-hairline border-y border-v2-hairline">
              {rest.map((w, i) => (
                <Row key={w.title} work={w} index={featured.length + i} order={i} />
              ))}
            </ul>
          </details>
        )}
      </div>
    </CineSection>
  );
}
