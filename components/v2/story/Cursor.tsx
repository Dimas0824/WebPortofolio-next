"use client";
import { useEffect, useRef } from "react";
import type { Cursor3D } from "./cursor3d";

const SIZE = 168;

/**
 * Custom pointer 3D (hanya pointer: fine). Titik coral kecil menempel tepat di kursor; di belakangnya seutas
 * benang 3D (canvas WebGL kecil, three di-load dinamis) mengejar dengan inersia: kusut saat diam, terurai
 * jadi cincin di atas elemen interaktif, dibalik saat klik. Gagal WebGL → cincin CSS biasa.
 * - [data-cursor]: label di tengah cincin (mis. "buka", "balik")
 * - [data-cursor-world]: label hanya saat dunia 3D aktif
 * - [data-magnet]: elemen tertarik ke kursor (maks ±10px)
 * - [data-tilt]: kartu miring 3D mengikuti kursor (properti CSS `rotate`, tidak bentrok dgn transform framer)
 * Kursor native disembunyikan via html.has-cursor. Opt-out ?motion=reduce → kursor native.
 */
export default function Cursor() {
    const dot = useRef<HTMLDivElement>(null);
    const wrap = useRef<HTMLDivElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const label = useRef<HTMLSpanElement>(null);
    useEffect(() => {
        const root = document.documentElement;
        if (!window.matchMedia("(pointer: fine)").matches || root.hasAttribute("data-rm")) return;
        root.classList.add("has-cursor");
        const m = { x: innerWidth / 2, y: innerHeight / 2 };
        const r = { x: m.x, y: m.y, vx: 0, vy: 0 };
        let target: Element | null = null;
        let magnet: HTMLElement | null = null;
        let tilt: HTMLElement | null = null;
        let visible = false;
        let hover = 0;
        let click = 0;
        let raf = 0;
        let text = "";
        let last = performance.now();
        let c3d: Cursor3D | null = null;
        let dead = false;

        import("./cursor3d")
            .then(({ createCursor3D }) => {
                if (dead || !canvas.current) return;
                c3d = createCursor3D(canvas.current, SIZE);
                wrap.current?.classList.add(c3d ? "is-3d" : "is-flat");
            })
            .catch(() => wrap.current?.classList.add("is-flat"));

        const pick = (el: Element | null) => {
            const world = root.dataset.world === "on";
            const lab = el?.closest<HTMLElement>(world ? "[data-cursor],[data-cursor-world]" : "[data-cursor]");
            const inter = el?.closest("a,button,[role=tab],[data-cursor]");
            const t = lab?.dataset.cursor ?? (world ? lab?.dataset.cursorWorld : undefined) ?? "";
            if (t !== text) {
                text = t;
                if (label.current) label.current.textContent = t;
            }
            hover = inter || t ? 1 : 0;
            wrap.current?.classList.toggle("is-hover", !!hover);
            wrap.current?.classList.toggle("has-label", !!t);
            const mg = el?.closest<HTMLElement>("[data-magnet]") ?? null;
            if (mg !== magnet) {
                if (magnet) magnet.style.translate = "";
                magnet = mg;
            }
            const tl = el?.closest<HTMLElement>("[data-tilt]") ?? null;
            if (tl !== tilt) {
                if (tilt) tilt.style.rotate = "";
                tilt = tl;
            }
        };
        const move = (e: PointerEvent) => {
            if (e.pointerType !== "mouse") return;
            m.x = e.clientX;
            m.y = e.clientY;
            if (!visible) {
                visible = true;
                r.x = m.x;
                r.y = m.y;
                dot.current?.classList.add("is-on");
                wrap.current?.classList.add("is-on");
            }
            if (e.target !== target) {
                target = e.target as Element;
                pick(target);
            }
        };
        const leave = () => {
            visible = false;
            dot.current?.classList.remove("is-on");
            wrap.current?.classList.remove("is-on");
        };
        const down = () => {
            click = performance.now();
            wrap.current?.classList.remove("is-click");
            void wrap.current?.offsetWidth;
            wrap.current?.classList.add("is-click");
        };
        // scroll mengubah elemen di bawah kursor tanpa pointermove
        const onScroll = () => {
            target = document.elementFromPoint(m.x, m.y);
            pick(target);
        };
        const tick = (now: number) => {
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            const k = 1 - Math.exp(-dt * 16);
            const nx = r.x + (m.x - r.x) * k;
            const ny = r.y + (m.y - r.y) * k;
            r.vx += ((nx - r.x) / Math.max(dt, 1e-3) / 60 - r.vx) * 0.3;
            r.vy += ((ny - r.y) / Math.max(dt, 1e-3) / 60 - r.vy) * 0.3;
            r.x = nx;
            r.y = ny;
            if (dot.current) dot.current.style.transform = `translate3d(${m.x}px, ${m.y}px, 0)`;
            if (wrap.current) wrap.current.style.transform = `translate3d(${r.x}px, ${r.y}px, 0)`;
            c3d?.frame(dt, { hover, vx: r.vx, vy: r.vy, click, visible });
            if (magnet) {
                const b = magnet.getBoundingClientRect();
                const dx = (m.x - (b.left + b.width / 2)) / (b.width / 2);
                const dy = (m.y - (b.top + b.height / 2)) / (b.height / 2);
                magnet.style.translate = `${Math.max(-1, Math.min(1, dx)) * 10}px ${Math.max(-1, Math.min(1, dy)) * 8}px`;
            }
            if (tilt) {
                const b = tilt.getBoundingClientRect();
                const dx = (m.x - (b.left + b.width / 2)) / (b.width / 2);
                const dy = (m.y - (b.top + b.height / 2)) / (b.height / 2);
                const a = Math.min(1, Math.hypot(dx, dy)) * 7;
                tilt.style.rotate = `${(-dy).toFixed(3)} ${dx.toFixed(3)} 0 ${a.toFixed(2)}deg`;
            }
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        window.addEventListener("pointermove", move, { passive: true });
        window.addEventListener("pointerdown", down);
        window.addEventListener("scroll", onScroll, { passive: true });
        root.addEventListener("pointerleave", leave);
        return () => {
            dead = true;
            cancelAnimationFrame(raf);
            c3d?.dispose();
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerdown", down);
            window.removeEventListener("scroll", onScroll);
            root.removeEventListener("pointerleave", leave);
            root.classList.remove("has-cursor");
            if (magnet) magnet.style.translate = "";
            if (tilt) tilt.style.rotate = "";
        };
    }, []);
    return (
        <div aria-hidden="true">
            <div ref={wrap} className="v2-cursor">
                <canvas ref={canvas} className="v2-cursor-gl" style={{ width: SIZE, height: SIZE, left: -SIZE / 2, top: -SIZE / 2 }} />
                <span ref={label} className="v2-cursor-label" />
            </div>
            <div ref={dot} className="v2-cursor-dot" />
        </div>
    );
}
