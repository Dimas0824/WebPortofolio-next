import { Fragment } from "react";
import type React from "react";

/**
 * Teks dipecah per huruf (untuk animasi GSAP [data-split]). Pembaca layar mendapat teks utuh lewat sr-only;
 * huruf-hurufnya aria-hidden. Pemisahan di React (bukan mutasi DOM) supaya aman dari rekonsiliasi.
 */
export default function Split({ text, children }: { text: string; children?: React.ReactNode }) {
    const words = text.split(" ");
    return (
        <>
            <span className="sr-only">{text}</span>
            <span aria-hidden data-split>
                {words.map((w, wi) => (
                    <Fragment key={wi}>
                        {wi > 0 && " "}
                        <span className="inline-block whitespace-nowrap">
                            {[...w].map((ch, ci) => (
                                <span key={ci} className="split-char">
                                    {ch}
                                </span>
                            ))}
                            {wi === words.length - 1 && children}
                        </span>
                    </Fragment>
                ))}
            </span>
        </>
    );
}
