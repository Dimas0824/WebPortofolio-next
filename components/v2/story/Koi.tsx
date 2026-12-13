"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Easter egg: seekor koi kecil berenang pelan melintasi section ORANGNYA. Klik → berbalik arah.
 * rAF hanya jalan saat section terlihat. Reduced-motion: diam di tempat (klik tetap membalik).
 */
export default function Koi({ label }: { label: string }) {
    const ref = useRef<HTMLButtonElement>(null);
    const [dir, setDir] = useState<1 | -1>(1);
    const dirRef = useRef<1 | -1>(1);
    useEffect(() => {
        dirRef.current = dir;
    }, [dir]);
    useEffect(() => {
        const el = ref.current;
        const host = el?.parentElement;
        if (!el || !host) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            el.style.transform = `translate3d(${host.clientWidth * 0.72}px, 0, 0)`;
            return;
        }
        let x = host.clientWidth * 0.1;
        let raf = 0;
        let last = 0;
        let visible = false;
        const tick = (t: number) => {
            const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
            last = t;
            const W = host.clientWidth;
            x += dirRef.current * 38 * dt;
            if (x > W + 60) x = -90;
            if (x < -90) x = W + 60;
            const y = Math.sin(t / 1400) * 14 + Math.sin(t / 520) * 3;
            el.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${Math.cos(t / 1400) * 4 * dirRef.current}deg)`;
            raf = requestAnimationFrame(tick);
        };
        const io = new IntersectionObserver(([e]) => {
            visible = e.isIntersecting;
            cancelAnimationFrame(raf);
            last = 0;
            if (visible) raf = requestAnimationFrame(tick);
        });
        io.observe(host);
        return () => {
            io.disconnect();
            cancelAnimationFrame(raf);
        };
    }, []);
    return (
        <button
            ref={ref}
            type="button"
            onClick={() => setDir((d) => (d === 1 ? -1 : 1))}
            aria-label={label}
            title={label}
            className="absolute left-0 top-0 z-20 cursor-pointer p-2 opacity-90 transition-opacity hover:opacity-100"
        >
            <svg viewBox="0 0 92 44" width="74" height="36" aria-hidden="true" className="transition-transform duration-500" style={{ transform: `scaleX(${dir})` }}>
                {/* ekor */}
                <path d="M14 22 C 6 12, 2 10, 0 8 C 4 16, 4 28, 0 36 C 2 34, 6 32, 14 22 Z" fill="#ff6036" opacity=".85" />
                {/* sirip */}
                <path d="M44 12 C 40 2, 34 0, 30 2 C 34 6, 36 10, 38 14 Z" fill="#ff6036" opacity=".7" />
                <path d="M46 32 C 44 40, 38 43, 34 42 C 38 38, 40 34, 40 31 Z" fill="#ff6036" opacity=".7" />
                {/* badan */}
                <path d="M12 22 C 24 8, 58 6, 80 16 C 90 20, 90 24, 80 28 C 58 38, 24 36, 12 22 Z" fill="#f3efe2" />
                {/* corak koi */}
                <path d="M40 12 C 50 10, 58 14, 56 22 C 50 26, 42 22, 40 12 Z" fill="#ff6036" />
                <path d="M62 26 C 70 24, 76 26, 74 30 C 68 32, 64 30, 62 26 Z" fill="#ff6036" />
                <path d="M24 18 C 28 16, 32 18, 30 22 C 26 24, 24 22, 24 18 Z" fill="#fbc02d" opacity=".8" />
                <circle cx="80" cy="20" r="2" fill="#14303b" />
            </svg>
        </button>
    );
}
