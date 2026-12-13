"use client";
import { useEffect, useRef } from "react";

/**
 * Custom pointer (hanya pointer: fine). Titik coral menempel di kursor, cincin mengejar dengan inersia.
 * - di atas a/button/[data-cursor]: cincin membesar; label dari data-cursor (mis. "buka", "balik")
 * - [data-cursor-world]: label hanya saat dunia 3D aktif (mis. "klik kolam")
 * - [data-magnet]: elemen tertarik ke kursor (maks ±10px)
 * - [data-tilt]: kartu miring 3D mengikuti kursor (properti CSS `rotate`, tidak bentrok dgn transform framer)
 * - klik: riak. Kursor native disembunyikan via html.has-cursor.
 */
export default function Cursor() {
    const dot = useRef<HTMLDivElement>(null);
    const ring = useRef<HTMLDivElement>(null);
    const label = useRef<HTMLSpanElement>(null);
    useEffect(() => {
        if (!window.matchMedia("(pointer: fine)").matches) return;
        const root = document.documentElement;
        root.classList.add("has-cursor");
        const m = { x: innerWidth / 2, y: innerHeight / 2 };
        const r = { x: m.x, y: m.y, s: 1 };
        let target: Element | null = null;
        let magnet: HTMLElement | null = null;
        let tilt: HTMLElement | null = null;
        let visible = false;
        let raf = 0;
        let text = "";

        const pick = (el: Element | null) => {
            const world = root.dataset.world === "on";
            const lab = el?.closest<HTMLElement>(world ? "[data-cursor],[data-cursor-world]" : "[data-cursor]");
            const inter = el?.closest("a,button,[role=tab],[data-cursor]");
            const t = lab?.dataset.cursor ?? (world ? lab?.dataset.cursorWorld : undefined) ?? "";
            if (t !== text) {
                text = t;
                if (label.current) label.current.textContent = t;
            }
            ring.current?.classList.toggle("is-hover", !!inter || !!t);
            ring.current?.classList.toggle("has-label", !!t);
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
                ring.current?.classList.add("is-on");
            }
            if (e.target !== target) {
                target = e.target as Element;
                pick(target);
            }
        };
        const leave = () => {
            visible = false;
            dot.current?.classList.remove("is-on");
            ring.current?.classList.remove("is-on");
        };
        const down = () => {
            ring.current?.classList.remove("is-click");
            void ring.current?.offsetWidth;
            ring.current?.classList.add("is-click");
        };
        // scroll mengubah elemen di bawah kursor tanpa pointermove
        const onScroll = () => {
            target = document.elementFromPoint(m.x, m.y);
            pick(target);
        };
        const tick = () => {
            r.x += (m.x - r.x) * 0.2;
            r.y += (m.y - r.y) * 0.2;
            if (dot.current) dot.current.style.transform = `translate3d(${m.x}px, ${m.y}px, 0)`;
            if (ring.current) ring.current.style.transform = `translate3d(${r.x}px, ${r.y}px, 0)`;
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
            cancelAnimationFrame(raf);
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
            <div ref={ring} className="v2-cursor-ring">
                <span ref={label} className="v2-cursor-label" />
            </div>
            <div ref={dot} className="v2-cursor-dot" />
        </div>
    );
}
