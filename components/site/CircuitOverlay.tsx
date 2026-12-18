"use client";
import { type RefObject, useEffect, useImperativeHandle, useRef, useState } from "react";

/**
 * Jalur PCB tipis dari tab kategori aktif ke pad macropad. Titik akhir diukur dari DOM (ikut resize,
 * ganti kategori, dan transform 3D macropad), jadi jalur selalu menempel ke pad yang terlihat.
 *  - wide: satu jalur per pad, belok 45° seperti trace PCB
 *  - narrow (mobile): satu jalur vertikal pendek ke port di tepi atas macropad
 * Pulsa = titik cahaya yang berjalan di sepanjang jalur (CSS offset-path), dibatalkan bila ada pulsa baru.
 */
export type CircuitHandle = { pulse: (only?: number) => void };

type Props = {
    root: RefObject<HTMLElement | null>;
    start: RefObject<HTMLElement | null>;
    pads: RefObject<(HTMLElement | null)[]>;
    port: RefObject<HTMLElement | null>;
    /** indeks pad yang menyala (null = tidak ada) */
    lit: number | null;
    /** semua jalur menyala (easter egg) */
    all: boolean;
    label: string;
    calm: boolean;
    /** berubah -> ukur ulang */
    measureKey: string;
    handle: RefObject<CircuitHandle | null>;
};

type Geo = { w: number; h: number; d: string[]; narrow: boolean; sx: number; sy: number };

export default function CircuitOverlay({ root, start, pads, port, lit, all, label, calm, measureKey, handle }: Props) {
    const [geo, setGeo] = useState<Geo | null>(null);
    const dots = useRef<(HTMLSpanElement | null)[]>([]);
    const anims = useRef<Animation[]>([]);

    useEffect(() => {
        const r = root.current;
        if (!r) return;
        let raf = 0;
        const measure = () => {
            raf = 0;
            const s = start.current;
            if (!s) return;
            const rb = r.getBoundingClientRect();
            const sb = s.getBoundingClientRect();
            const narrow = innerWidth < 1024;
            const rel = (x: number, y: number) => [Math.round(x - rb.left), Math.round(y - rb.top)] as const;
            let d: string[] = [];
            let sx: number;
            let sy: number;
            if (!narrow) {
                [sx, sy] = rel(sb.right + 40, sb.top + sb.height / 2);
                d = (pads.current ?? []).map((p, i) => {
                    if (!p) return "";
                    const pb = p.getBoundingClientRect();
                    const [ex, ey] = rel(pb.left + pb.width / 2, pb.top + pb.height / 2);
                    const span = ex - sx;
                    const x1 = sx + Math.max(30, span * (0.22 + i * 0.09));
                    const dy = ey - sy;
                    const x2 = Math.min(ex - 24, x1 + Math.abs(dy));
                    return `M${sx} ${sy} H${x1} L${x2} ${ey} H${ex}`;
                });
            } else {
                const pt = port.current?.getBoundingClientRect();
                // mulai di bawah daftar tab (tidak melintasi label tab lain), sejajar tab aktif
                const list = s.closest("[role=tablist]")?.getBoundingClientRect() ?? sb;
                [sx, sy] = rel(sb.left + sb.width / 2, list.bottom + 2);
                if (pt) {
                    const [ex, ey] = rel(pt.left + pt.width / 2, pt.top + pt.height / 2);
                    const mid = sy + Math.max(10, (ey - sy) * 0.45);
                    d = [`M${sx} ${sy} V${mid} H${ex} V${ey}`];
                }
            }
            setGeo({ w: Math.round(rb.width), h: Math.round(rb.height), d, narrow, sx, sy });
        };
        const schedule = () => {
            if (!raf) raf = requestAnimationFrame(measure);
        };
        schedule();
        // macropad punya transisi singkat: ukur ulang setelah selesai
        const t = setTimeout(schedule, 560);
        const ro = new ResizeObserver(schedule);
        ro.observe(r);
        window.addEventListener("resize", schedule);
        document.fonts?.ready.then(schedule);
        return () => {
            cancelAnimationFrame(raf);
            clearTimeout(t);
            ro.disconnect();
            window.removeEventListener("resize", schedule);
        };
    }, [root, start, pads, port, measureKey]);

    useImperativeHandle(
        handle,
        () => ({
            pulse: (only?: number) => {
                if (calm || !geo) return;
                anims.current.forEach((a) => a.cancel());
                anims.current = [];
                const narrow = geo.narrow;
                geo.d.forEach((_, i) => {
                    if (only !== undefined && !narrow && i !== only) return;
                    const el = dots.current[i];
                    if (!el || typeof el.animate !== "function") return;
                    const a = el.animate(
                        [
                            { offsetDistance: "0%", opacity: 0 },
                            { opacity: 1, offset: 0.12 },
                            { opacity: 1, offset: 0.85 },
                            { offsetDistance: "100%", opacity: 0 },
                        ],
                        { duration: only !== undefined ? 420 : 620, delay: only !== undefined ? 0 : i * 40, easing: "cubic-bezier(.4,0,.2,1)" },
                    );
                    anims.current.push(a);
                });
            },
        }),
        [calm, geo],
    );

    useEffect(() => () => anims.current.forEach((a) => a.cancel()), []);

    if (!geo) return null;
    const isLit = (i: number) => all || (geo.narrow ? lit !== null : lit === i);
    return (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-20">
            <svg className="absolute left-0 top-0 overflow-visible" width={geo.w} height={geo.h}>
                {geo.d.map((d, i) =>
                    d ? (
                        <path
                            key={i}
                            d={d}
                            fill="none"
                            className={`circuit-trace ${isLit(i) ? "is-lit" : ""}`}
                            strokeWidth={isLit(i) ? 2.4 : 1.4}
                            strokeLinejoin="round"
                        />
                    ) : null,
                )}
                {/* konektor dua pin di titik awal */}
                <g className="circuit-pins">
                    <rect x={geo.narrow ? geo.sx - 5 : geo.sx - 26} y={geo.narrow ? geo.sy - 2 : geo.sy - 4} width="10" height="8" rx="3" />
                    {!geo.narrow && <rect x={geo.sx - 13} y={geo.sy - 4} width="10" height="8" rx="3" />}
                </g>
                {!geo.narrow && (
                    <g className="circuit-label">
                        <path d={`M${geo.sx - 8} ${geo.sy - 9} L${geo.sx + 14} ${geo.sy - 40} H${geo.sx + 104}`} fill="none" strokeWidth="1" />
                        <text x={geo.sx + 26} y={geo.sy - 47}>
                            {label}
                        </text>
                    </g>
                )}
            </svg>
            {geo.d.map((d, i) =>
                d ? (
                    <span
                        key={i}
                        ref={(el) => {
                            dots.current[i] = el;
                        }}
                        className="circuit-dot"
                        style={{ offsetPath: `path("${d}")`, offsetDistance: "0%", opacity: 0 }}
                    />
                ) : null,
            )}
        </div>
    );
}
