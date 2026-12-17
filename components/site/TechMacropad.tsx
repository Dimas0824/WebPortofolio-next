"use client";
import dynamic from "next/dynamic";
import { type KeyboardEvent, type RefObject, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { BrandIcon } from "@/lib/brand-icons";
import { THEME_EVENT, type Theme, currentTheme } from "@/lib/theme";
import type { PadInput, PadLayout } from "./MacropadScene";
import Safe from "./Safe";
import { useMotionPrefs } from "./useMotionPrefs";

// WebGL hanya di klien, dimuat saat seksi mendekati viewport
const MacropadScene = dynamic(() => import("./MacropadScene"), { ssr: false });

/**
 * Macropad 2x2. Dua renderer, satu set kontrol:
 *  - 3D (Three.js, MacropadScene): casing, PCB, keycap. Tombol HTML asli diletakkan TEPAT di atas tiap keycap
 *    lewat proyeksi kamera (satu target sentuh per tombol, tanpa hit ganda); canvas aria-hidden & tanpa pointer.
 *  - DOM/CSS: poster sebelum WebGL siap, dan fallback (tanpa WebGL, hemat data, mode statis, konteks hilang).
 * Tombol: accessible name, Tab, Enter/Space. Pintasan 1–4 hanya saat fokus di dalam macropad.
 * Bingkai bisa diputar ±6° dengan mouse (bukan sentuh).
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
    /** titik pad bergeser (3D: resize / pose) -> jalur sirkuit diukur ulang */
    onPadsMoved?: () => void;
};

const MAX_TILT = 6;
const SLOTS = 4;
const TRACES = ["M1 24 H12 L15 27 H27", "M1 42 H44 L50 36 V27 H73", "M1 62 H10 L14 66 V73 H27", "M1 82 H38 L50 70 V73 H73"];
/** kanvas & overlay 3D lebih besar dari kotak macropad agar pose miring + bayangan tidak terpotong */
const STAGE_INSET = "-17% -15%";

type Mode = "dom" | "loading" | "3d";

function canUseWebGL() {
    try {
        const c = document.createElement("canvas");
        return !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
        return false;
    }
}

function saveData() {
    const n = navigator as Navigator & { connection?: { saveData?: boolean } };
    return !!n.connection?.saveData;
}

/** Safe fallback: laporkan kegagalan renderer agar kembali ke macropad DOM */
function Failed({ onFail }: { onFail: () => void }) {
    useEffect(() => onFail(), [onFail]);
    return null;
}

export default function TechMacropad({ keys, groupLabel, selected, party, calm, onSelect, pads, port, keyRefs, onPadsMoved }: Props) {
    const { still } = useMotionPrefs();
    const wrap = useRef<HTMLDivElement>(null);
    const frame = useRef<HTMLDivElement>(null);
    const [pressed, setPressed] = useState<number | null>(null);
    const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [dragging, setDragging] = useState(false);

    // renderer 3D
    const [mode, setMode] = useState<Mode>("dom");
    const [ready, setReady] = useState(false);
    const [domGone, setDomGone] = useState(false);
    const [near, setNear] = useState(false);
    const [inView, setInView] = useState(false);
    const [tabVisible, setTabVisible] = useState(true);
    const [theme, setTheme] = useState<Theme>("dark");
    const [compact, setCompact] = useState(false);
    const [fine, setFine] = useState(true);
    const failed = useRef(false);
    const input = useRef<PadInput>({ hover: null, hold: null, tilt: { x: 0, y: 0 } });
    const wake = useRef<(() => void) | null>(null);
    const hitEls = useRef<(HTMLButtonElement | null)[]>([]);
    const padEls = useRef<(HTMLSpanElement | null)[]>([]);
    const portEl = useRef<HTMLSpanElement | null>(null);
    const domKeys = useRef<(HTMLButtonElement | null)[]>([]);
    const layout = useRef<PadLayout | null>(null);
    const settle = useRef<ReturnType<typeof setTimeout> | null>(null);
    const focusAfter = useRef(-1);
    const show3d = mode === "3d" && ready;

    useEffect(
        () => () => {
            if (pressTimer.current) clearTimeout(pressTimer.current);
            if (settle.current) clearTimeout(settle.current);
        },
        [],
    );

    const poke = () => wake.current?.();

    // lingkungan: ukuran, tema, pointer, visibilitas
    useEffect(() => {
        const mq = matchMedia("(max-width: 1023px)");
        const coarse = matchMedia("(hover: none) and (pointer: coarse)");
        const fit = () => setCompact(mq.matches);
        const ptr = () => setFine(!coarse.matches);
        fit();
        ptr();
        mq.addEventListener("change", fit);
        coarse.addEventListener("change", ptr);
        setTheme(currentTheme());
        const onTheme = (e: Event) => setTheme((e as CustomEvent<Theme>).detail);
        const onVis = () => setTabVisible(!document.hidden);
        window.addEventListener(THEME_EVENT, onTheme);
        document.addEventListener("visibilitychange", onVis);
        const el = wrap.current;
        const ioNear = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "600px 0px" });
        const ioIn = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "60px 0px" });
        if (el) {
            ioNear.observe(el);
            ioIn.observe(el);
        }
        return () => {
            mq.removeEventListener("change", fit);
            coarse.removeEventListener("change", ptr);
            window.removeEventListener(THEME_EVENT, onTheme);
            document.removeEventListener("visibilitychange", onVis);
            ioNear.disconnect();
            ioIn.disconnect();
        };
    }, []);

    // pilih renderer: 3D bila mampu; statis / hemat data / tanpa WebGL -> tetap DOM
    useEffect(() => {
        if (!near || still || failed.current || mode !== "dom") return;
        if (!canUseWebGL() || saveData()) return;
        setMode("loading");
        let alive = true;
        import("./macropadArt")
            .then((m) => m.loadPadFonts())
            .then(() => alive && setMode("3d"))
            .catch(() => {
                failed.current = true;
                if (alive) setMode("dom");
            });
        return () => {
            alive = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [near, still]);

    const fail = useCallback(() => {
        failed.current = true;
        setReady(false);
        setDomGone(false);
        setMode("dom");
    }, []);

    const onReady = useCallback(() => {
        focusAfter.current = domKeys.current.findIndex((b) => b && b === document.activeElement);
        setReady(true);
    }, []);

    // silang 3D -> poster DOM dilepas setelah transisi
    useEffect(() => {
        if (!show3d) return;
        const t = setTimeout(() => setDomGone(true), 520);
        return () => clearTimeout(t);
    }, [show3d]);

    // letakkan tombol, pad, dan port pada posisi hasil proyeksi
    const apply = useCallback(
        (l: PadLayout) => {
            l.keys.forEach((r, i) => {
                const b = hitEls.current[i];
                if (!b) return;
                b.style.left = `${r.x}px`;
                b.style.top = `${r.y}px`;
                b.style.width = `${r.w}px`;
                b.style.height = `${r.h}px`;
            });
            l.pads.forEach((pt, i) => {
                const s = padEls.current[i];
                if (!s) return;
                s.style.left = `${pt.x}px`;
                s.style.top = `${pt.y}px`;
            });
            if (portEl.current) {
                portEl.current.style.left = `${l.port.x}px`;
                portEl.current.style.top = `${l.port.y}px`;
            }
        },
        [],
    );
    const onLayout = useCallback(
        (l: PadLayout) => {
            layout.current = l;
            apply(l);
            if (settle.current) clearTimeout(settle.current);
            settle.current = setTimeout(() => onPadsMoved?.(), 140);
        },
        [apply, onPadsMoved],
    );
    useLayoutEffect(() => {
        if (!show3d) return;
        if (layout.current) apply(layout.current);
        onPadsMoved?.();
        const i = focusAfter.current;
        focusAfter.current = -1;
        if (i >= 0) hitEls.current[i]?.focus({ preventScroll: true });
    }, [show3d, apply, onPadsMoved, keys.length]);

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

    // putar bingkai: hanya mouse, bukan dari tombol, batas ±6°, pegas balik
    const show3dRef = useRef(show3d);
    show3dRef.current = show3d;
    useEffect(() => {
        const el = wrap.current;
        if (!el || calm) return;
        let id = -1;
        let x0 = 0;
        let y0 = 0;
        const set = (rx: number, ry: number) => {
            frame.current?.style.setProperty("--drag-rx", `${rx.toFixed(2)}deg`);
            frame.current?.style.setProperty("--drag-ry", `${ry.toFixed(2)}deg`);
            input.current.tilt = { x: rx, y: ry };
            wake.current?.();
        };
        const down = (e: PointerEvent) => {
            if (e.pointerType !== "mouse" || e.button !== 0) return;
            if ((e.target as HTMLElement).closest("button")) return;
            // DOM: hanya dari bingkai; 3D: dari area macropad mana pun selain tombol
            if (!show3dRef.current && !frame.current?.contains(e.target as Node)) return;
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
        el.addEventListener("pointerdown", down);
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerup", up);
        el.addEventListener("pointercancel", up);
        el.addEventListener("lostpointercapture", up);
        return () => {
            el.removeEventListener("pointerdown", down);
            el.removeEventListener("pointermove", move);
            el.removeEventListener("pointerup", up);
            el.removeEventListener("pointercancel", up);
            el.removeEventListener("lostpointercapture", up);
            set(0, 0);
        };
    }, [calm]);

    const icons = useMemo(() => Array.from({ length: SLOTS }, (_, i) => keys[i]?.icon ?? null), [keys]);
    const groupKey = `${groupLabel}:${keys.map((k) => k.icon.label).join(",")}`;
    const label = (k: PadKey, i: number) => `${k.icon.label}, tombol ${i + 1}: ${k.count ? `${k.count} proyek` : "belum ada proyek publik"}`;

    return (
        <div
            ref={wrap}
            role="group"
            aria-label={`Macropad ${groupLabel}. Tekan 1 sampai ${keys.length} saat fokus di sini`}
            onKeyDown={onKeyDown}
            className={`macropad-wrap relative ${show3d && fine && !calm ? (dragging ? "cursor-grabbing" : "cursor-grab") : ""}`}
        >
            {/* poster / fallback DOM; setelah 3D siap: tak terlihat & inert, lalu dilepas */}
            {!domGone ? (
                <div
                    ref={frame}
                    inert={show3d}
                    aria-hidden={show3d || undefined}
                    className={`macropad ${dragging && !show3d ? "is-dragging" : ""} transition-opacity duration-500 ${show3d ? "opacity-0" : ""}`}
                >
                    <span
                        ref={(el) => {
                            if (!show3d) port.current = el;
                        }}
                        aria-hidden
                        className={`mp-port ${party || selected !== null ? "is-lit" : ""}`}
                    />
                    {(["tl", "tr", "bl", "br"] as const).map((c) => (
                        <span key={c} aria-hidden className={`mp-screw mp-screw-${c}`} />
                    ))}
                    <div className="mp-pcb">
                        {/* jalur tembaga dari pad ke tiap tombol (sebagian tertutup keycap) */}
                        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="mp-traces">
                            {TRACES.map((d, i) => (
                                <path key={i} d={d} className={party || selected === i ? "is-lit" : ""} />
                            ))}
                            <path d="M30 97 H70 M58 97 V100 M12 4 H40 M88 30 V70" />
                        </svg>
                        {keys.map((_, i) => (
                            <span
                                key={i}
                                aria-hidden
                                ref={(el) => {
                                    if (!show3d && pads.current) pads.current[i] = el;
                                }}
                                className={`mp-pad mp-pad-${i} ${party || selected === i ? "is-lit" : ""}`}
                            />
                        ))}
                        <ul className="mp-grid">
                            {keys.map((k, i) => {
                                const on = selected === i;
                                return (
                                    <li key={`${groupLabel}-${k.icon.label}`} className="mp-cell">
                                        <span aria-hidden className={`mp-led ${party || on ? "is-on" : ""}`} />
                                        <button
                                            type="button"
                                            ref={(el) => {
                                                domKeys.current[i] = el;
                                                if (!show3d && keyRefs.current) keyRefs.current[i] = el;
                                            }}
                                            aria-pressed={on}
                                            aria-keyshortcuts={String(i + 1)}
                                            aria-label={label(k, i)}
                                            onClick={() => onSelect(i)}
                                            className={`mp-key ${pressed === i ? "is-pressed" : ""} ${party || on ? "is-on" : ""}`}
                                        >
                                            <span className="mp-key-face">
                                                <span aria-hidden className="mp-num">
                                                    {i + 1}
                                                </span>
                                                <svg viewBox="0 0 24 24" aria-hidden className="mp-icon">
                                                    <path d={k.icon.path} fill={k.icon.hex === "#000000" ? "#111" : k.icon.hex} />
                                                </svg>
                                                <span className="mp-label">{k.icon.label}</span>
                                            </span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </div>
            ) : (
                <div aria-hidden className="aspect-[1/0.93] w-full" />
            )}

            {mode === "3d" && (
                <div aria-hidden className={`pointer-events-none absolute transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`} style={{ inset: STAGE_INSET }}>
                    <Safe fallback={<Failed onFail={fail} />}>
                        <MacropadScene
                            icons={icons}
                            groupKey={groupKey}
                            selected={selected}
                            party={party}
                            pressed={pressed}
                            calm={calm}
                            active={inView && tabVisible}
                            paper={theme === "paper"}
                            compact={compact}
                            showNum={fine}
                            input={input}
                            wake={wake}
                            onLayout={onLayout}
                            onReady={onReady}
                            onFail={fail}
                        />
                    </Safe>
                </div>
            )}

            {/* kontrol 3D: tombol HTML transparan tepat di atas keycap (posisi dari proyeksi kamera) */}
            {show3d && (
                <div className="pointer-events-none absolute" style={{ inset: STAGE_INSET }}>
                    <span
                        aria-hidden
                        ref={(el) => {
                            portEl.current = el;
                            port.current = el;
                        }}
                        className="absolute h-0 w-0"
                    />
                    {keys.map((_, i) => (
                        <span
                            key={`p${i}`}
                            aria-hidden
                            ref={(el) => {
                                padEls.current[i] = el;
                                if (pads.current) pads.current[i] = el;
                            }}
                            className="absolute h-0 w-0"
                        />
                    ))}
                    {keys.map((k, i) => (
                        <button
                            key={`${groupLabel}-${k.icon.label}`}
                            type="button"
                            ref={(el) => {
                                hitEls.current[i] = el;
                                if (keyRefs.current) keyRefs.current[i] = el;
                            }}
                            aria-pressed={selected === i}
                            aria-keyshortcuts={String(i + 1)}
                            aria-label={label(k, i)}
                            onClick={() => onSelect(i)}
                            onPointerEnter={() => {
                                input.current.hover = i;
                                poke();
                            }}
                            onPointerLeave={() => {
                                if (input.current.hover === i) input.current.hover = null;
                                if (input.current.hold === i) input.current.hold = null;
                                poke();
                            }}
                            onPointerDown={() => {
                                input.current.hold = i;
                                poke();
                            }}
                            onPointerUp={() => {
                                input.current.hold = null;
                                poke();
                            }}
                            onPointerCancel={() => {
                                input.current.hold = null;
                                poke();
                            }}
                            onKeyDown={(e) => {
                                if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
                                    input.current.hold = i;
                                    poke();
                                }
                            }}
                            onKeyUp={() => {
                                if (input.current.hold === i) input.current.hold = null;
                                poke();
                            }}
                            onBlur={() => {
                                if (input.current.hold === i) input.current.hold = null;
                                poke();
                            }}
                            className="mp-hit pointer-events-auto absolute"
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
