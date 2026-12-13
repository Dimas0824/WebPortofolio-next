import type { Headline } from "@/content/types";
import { CHAPTERS, TOTAL } from "@/content/story";
import Words from "./Words";

/** label HUD "0X / 07 — NAMA" + h2 dua baris (baris 2 coral). data-words = target reveal GSAP. */
export default function SectionHead({
    chapter,
    headline,
    body,
    className = "",
    align = "left",
    reveal = true,
}: {
    chapter: number;
    headline: Headline;
    body?: string;
    className?: string;
    align?: "left" | "center";
    reveal?: boolean;
}) {
    const c = CHAPTERS[chapter];
    return (
        <header className={`${align === "center" ? "text-center" : ""} ${className}`}>
            <p className="font-v2-mono text-xs uppercase tracking-[.2em] text-v2-sun" data-thread-anchor>
                {c.n} / {TOTAL} — {c.hud}
            </p>
            <h2
                {...(reveal ? { "data-words": "" } : {})}
                className="mt-3 font-v2-display text-[clamp(2.4rem,5.6vw,4.6rem)] font-black uppercase leading-[.92] text-v2-ink"
            >
                <Words text={headline[0].id} className="block" />
                <Words text={headline[1].id} className="block text-v2-coral" />
            </h2>
            {body && (
                <p className={`mt-5 max-w-xl leading-relaxed text-v2-muted ${align === "center" ? "mx-auto" : ""}`} data-fade>
                    {body}
                </p>
            )}
        </header>
    );
}
