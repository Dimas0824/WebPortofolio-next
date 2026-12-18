"use client";
import { type KeyboardEvent, type RefObject, useEffect, useRef, useState } from "react";
import type { BrandIcon } from "@/lib/brand-icons";

/**
 * Macropad 2x2, murni HTML/CSS: ikut ter-render di server (SSR), tanpa WebGL.
 * Keycap gading satu keluarga dengan keycap-mini di navbar (Paper: petrol); tombol terpilih jadi keycap oranye.
 * Tombol: accessible name, Tab, Enter/Space. Pintasan 1–4 hanya saat fokus di dalam macropad.
 * Bingkai bisa dimiringkan ±6° dengan mouse (bukan sentuh), lalu memantul kembali.
 */
export type PadKey = { icon: BrandIcon; count: number };

type Props = {
    keys: PadKey[];
    groupLabel: string;
    selected: number | null;
    party: boolean;
    calm: boolean;
    onSelect: (i: number) => void;
    pads: RefObject<(HTMLElement | null)[]>;
    port: RefObject<HTMLElement | null>;
    keyRefs: RefObject<(HTMLElement | null)[]>;
    /** titik pad bergeser (bingkai selesai miring) -> jalur sirkuit diukur ulang */
    onPadsMoved?: () => void;
};

const MAX_TILT = 6;
const TRACES = ["M1 24 H12 L15 27 H27", "M1 42 H44 L50 36 V27 H73", "M1 62 H10 L14 66 V73 H27", "M1 82 H38 L50 70 V73 H73"];

export default function TechMacropad({ keys, groupLabel, selected, party, calm, onSelect, pads, port, keyRefs, onPadsMoved }: Props) {
    const wrap = useRef<HTMLDivElement>(null);
    const frame = useRef<HTMLDivElement>(null);
    const [pressed, setPressed] = useState<number | null>(null);
    const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [dragging, setDragging] = useState(false);
    const moved = useRef(onPadsMoved);
    moved.current = onPadsMoved;

    useEffect(
        () => () => {
            if (pressTimer.current) clearTimeout(pressTimer.current);
        },
        [],
    );

    const tap = (i: number) => {
        setPressed(i);
        if (pressTimer.current) clearTimeout(pressTimer.current);
        pressTimer.current = setTimeout(() => setPressed(null), 140);
    };

    // pintasan 1–4: hanya bila fokus di dalam macropad; abaikan repeat, modifier, field, dan dialog
    const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
        const t = e.target as HTMLElement;
        if (t.closest("input, textarea, select, [contenteditable='true']")) return;
        if (document.querySelector("dialog[open]")) return;
        const n = Number(e.key);
        if (!Number.isInteger(n) || n < 1 || n > keys.length) return;
        e.preventDefault();
        const i = n - 1;
        tap(i);
        keyRefs.current?.[i]?.focus({ preventScroll: true });
        onSelect(i);
    };

    // miringkan bingkai: hanya mouse, bukan dari tombol, batas ±6°, pegas balik
    useEffect(() => {
        const el = frame.current;
        if (!el || calm) return;
        let id = -1;
        let x0 = 0;
        let y0 = 0;
        const set = (rx: number, ry: number) => {
            el.style.setProperty("--drag-rx", `${rx.toFixed(2)}deg`);
            el.style.setProperty("--drag-ry", `${ry.toFixed(2)}deg`);
        };
        const down = (e: PointerEvent) => {
            if (e.pointerType !== "mouse" || e.button !== 0) return;
            if ((e.target as HTMLElement).closest("button")) return;
            id = e.pointerId;
            x0 = e.clientX;
            y0 = e.clientY;
            el.setPointerCapture(id);
            setDragging(true);
        };
        const move = (e: PointerEvent) => {
            if (e.pointerId !== id) return;
            const clamp = (v: number) => Math.max(-MAX_TILT, Math.min(MAX_TILT, v));
            set(clamp(-(e.clientY - y0) / 14), clamp((e.clientX - x0) / 14));
        };
        const up = (e: PointerEvent) => {
            if (e.pointerId !== id) return;
            id = -1;
            setDragging(false);
            set(0, 0);
        };
        // pegas balik selesai -> pad kembali ke tempatnya, jalur sirkuit diukur ulang
        const settled = (e: TransitionEvent) => {
            if (e.target === el && e.propertyName === "transform") moved.current?.();
        };
        el.addEventListener("pointerdown", down);
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerup", up);
        el.addEventListener("pointercancel", up);
        el.addEventListener("lostpointercapture", up);
        el.addEventListener("transitionend", settled);
        return () => {
            el.removeEventListener("pointerdown", down);
            el.removeEventListener("pointermove", move);
            el.removeEventListener("pointerup", up);
            el.removeEventListener("pointercancel", up);
            el.removeEventListener("lostpointercapture", up);
            el.removeEventListener("transitionend", settled);
            set(0, 0);
        };
    }, [calm]);

    const label = (k: PadKey, i: number) => `${k.icon.label}, tombol ${i + 1}: ${k.count ? `${k.count} proyek` : "belum ada proyek publik"}`;
    const lit = (i: number) => party || selected === i;

    return (
        <div
            ref={wrap}
            role="group"
            aria-label={`Macropad ${groupLabel}. Tekan 1 sampai ${keys.length} saat fokus di sini`}
            onKeyDown={onKeyDown}
            className="macropad-wrap relative"
        >
            <div ref={frame} className={`macropad ${dragging ? "is-dragging" : ""}`}>
                <span ref={(el) => void (port.current = el)} aria-hidden className={`mp-port ${party || selected !== null ? "is-lit" : ""}`} />
                <div className="mp-pcb">
                    {/* jalur tembaga dari pad ke tiap tombol (sebagian tertutup keycap) */}
                    <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="mp-traces">
                        {TRACES.map((d, i) => (
                            <path key={i} d={d} className={lit(i) ? "is-lit" : ""} />
                        ))}
                    </svg>
                    {keys.map((_, i) => (
                        <span
                            key={i}
                            aria-hidden
                            ref={(el) => {
                                if (pads.current) pads.current[i] = el;
                            }}
                            className={`mp-pad mp-pad-${i} ${lit(i) ? "is-lit" : ""}`}
                        />
                    ))}
                    <ul className="mp-grid">
                        {keys.map((k, i) => (
                            <li key={`${groupLabel}-${k.icon.label}`} className="mp-cell">
                                <span aria-hidden className={`mp-led ${lit(i) ? "is-on" : ""}`} />
                                <button
                                    type="button"
                                    ref={(el) => {
                                        if (keyRefs.current) keyRefs.current[i] = el;
                                    }}
                                    aria-pressed={selected === i}
                                    aria-keyshortcuts={String(i + 1)}
                                    aria-label={label(k, i)}
                                    onClick={() => onSelect(i)}
                                    className={`mp-key ${pressed === i ? "is-pressed" : ""} ${lit(i) ? "is-on" : ""}`}
                                >
                                    <span className="mp-key-face">
                                        <span aria-hidden className="mp-num">
                                            {i + 1}
                                        </span>
                                        <svg viewBox="0 0 24 24" aria-hidden className="mp-icon">
                                            <path d={k.icon.path} fill="currentColor" />
                                        </svg>
                                        <span className="mp-label">{k.icon.label}</span>
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
                {/* plat nama di bibir casing: kode seri + barcode, seperti tag ID di seksi lain */}
                <span aria-hidden className="mp-plate">
                    <span>SMD·PAD-04</span>
                    <span className="barcode mp-plate-code" />
                </span>
            </div>
        </div>
    );
}
