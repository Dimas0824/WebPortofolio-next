import type { Lang, Hotspot as H } from "./chapters";

/**
 * Titik interaktif yang menempel pada objek di frame. Posisi (--hx/--hy, piksel) & visibilitas (data-on)
 * ditulis langsung oleh loop render CinematicSequence tiap frame — tanpa re-render React.
 */
export default function Hotspot({ spot, href, lang }: { spot: H; href?: string; lang: Lang }) {
  return (
    <a
      data-hotspot={spot.id}
      href={href ?? "#works"}
      target={href ? "_blank" : undefined}
      rel={href ? "noopener noreferrer" : undefined}
      tabIndex={-1}
      aria-label={`${spot.label[lang]} — ${spot.meta}`}
      className="cine-hotspot group"
    >
      <span className="cine-hotspot-dot" aria-hidden="true" />
      <span className="cine-hotspot-line" aria-hidden="true" />
      <span className="cine-hotspot-label">
        <span className="block font-v2-display text-[15px] font-bold uppercase leading-tight text-v2-ink">{spot.label[lang]}</span>
        <span className="cine-hotspot-meta block font-v2-mono text-[10px] uppercase tracking-[.12em] text-v2-muted">{spot.meta} ↗</span>
      </span>
    </a>
  );
}
