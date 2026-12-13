"use client";
import { LazyMotion, m, useInView } from "framer-motion";
import { loadFeatures } from "@/lib/v2/framer";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

/**
 * Reveal ringan per elemen (framer-motion). SSR = terlihat (aman tanpa JS). Setelah hydrate, elemen
 * yang masih di bawah layar disembunyikan instan (tak terlihat user → tanpa flash), lalu muncul saat masuk.
 */
export default function Reveal({ children, delay = 0, className = "", y = 18 }: { children: ReactNode; delay?: number; className?: string; y?: number }) {
    const ref = useRef<HTMLDivElement>(null);
    const [hidden, setHidden] = useState(false);
    const inView = useInView(ref, { once: true, margin: "0px 0px -12% 0px" });
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        if (el.getBoundingClientRect().top > window.innerHeight) setHidden(true);
    }, []);
    const show = !hidden || inView;
    return (
        <LazyMotion features={loadFeatures} strict>
            <m.div
                ref={ref}
                className={className}
                initial={false}
                animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y }}
                transition={show ? { duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] } : { duration: 0 }}
            >
                {children}
            </m.div>
        </LazyMotion>
    );
}
