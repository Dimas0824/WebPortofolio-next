import type { CSSProperties } from "react";

/**
 * Teks dipecah per kata (.w > .wi — di-reveal GSAP: yPercent 100→0, blur 12→0) dan per huruf (.ch —
 * dipakai easter egg walikan "samid"). Dirender di server: tanpa JS teksnya tetap utuh & terbaca,
 * dan aria-label menjaga pembaca layar membaca kalimat utuh, bukan huruf per huruf.
 */
export default function Words({ text, className = "" }: { text: string; className?: string }) {
    let ci = 0;
    const words = text.split(/\s+/).filter(Boolean);
    return (
        <span className={className}>
            {words.map((w, wi) => (
                <span key={wi}>
                    <span className="w" aria-hidden>
                        <span className="wi">
                            {Array.from(w).map((c, k) => (
                                <span key={k} className="ch" style={{ "--ci": ci++ } as CSSProperties}>
                                    {c}
                                </span>
                            ))}
                        </span>
                    </span>
                    {wi < words.length - 1 ? " " : null}
                </span>
            ))}
            <span className="sr-only">{text}</span>
        </span>
    );
}
