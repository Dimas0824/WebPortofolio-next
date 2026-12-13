"use client";
import { LazyMotion, m, useMotionValue, useSpring, useTransform, type MotionValue } from "framer-motion";
import { loadFeatures } from "@/lib/v2/framer";
import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";

/**
 * Parallax/tilt halus Scene 1 (desktop, pointer: fine). Maskot miring maks ±6° + geser ±10px,
 * wordmark geser berlawanan ±6px. Hanya aktif selama hero terlihat. Reduced-motion/touch: diam.
 */
const Ctx = createContext<{ x: MotionValue<number>; y: MotionValue<number> } | null>(null);

export function TiltStage({ children, className = "" }: { children: ReactNode; className?: string }) {
    const ref = useRef<HTMLDivElement>(null);
    const mx = useMotionValue(0);
    const my = useMotionValue(0);
    const x = useSpring(mx, { stiffness: 110, damping: 18, mass: 0.7 });
    const y = useSpring(my, { stiffness: 110, damping: 18, mass: 0.7 });
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        if (document.documentElement.hasAttribute("data-rm") || window.matchMedia("(pointer: coarse)").matches) return;
        let on = true;
        const io = new IntersectionObserver(([e]) => {
            on = e.isIntersecting;
            if (!on) {
                mx.set(0);
                my.set(0);
            }
        });
        io.observe(el);
        const move = (e: PointerEvent) => {
            if (!on || e.pointerType !== "mouse") return;
            mx.set(Math.max(-1, Math.min(1, (e.clientX / window.innerWidth - 0.5) * 2)));
            my.set(Math.max(-1, Math.min(1, (e.clientY / window.innerHeight - 0.5) * 2)));
        };
        const reset = () => {
            mx.set(0);
            my.set(0);
        };
        window.addEventListener("pointermove", move, { passive: true });
        document.documentElement.addEventListener("pointerleave", reset);
        return () => {
            io.disconnect();
            window.removeEventListener("pointermove", move);
            document.documentElement.removeEventListener("pointerleave", reset);
        };
    }, [mx, my]);
    return (
        <Ctx.Provider value={{ x, y }}>
            <div ref={ref} className={className}>
                {children}
            </div>
        </Ctx.Provider>
    );
}

export function TiltLayer({ children, kind, className = "" }: { children: ReactNode; kind: "maskot" | "word"; className?: string }) {
    const c = useContext(Ctx);
    const zero = useMotionValue(0);
    const x = c?.x ?? zero;
    const y = c?.y ?? zero;
    const s = kind === "maskot" ? 1 : -1;
    const tx = useTransform(x, (v) => v * (kind === "maskot" ? 10 : 6) * s);
    const ty = useTransform(y, (v) => v * (kind === "maskot" ? 10 : 6) * s);
    const ry = useTransform(x, (v) => (kind === "maskot" ? v * 6 : 0));
    const rx = useTransform(y, (v) => (kind === "maskot" ? -v * 6 : 0));
    return (
        <LazyMotion features={loadFeatures} strict>
            <m.div className={className} style={{ x: tx, y: ty, rotateX: rx, rotateY: ry, transformPerspective: 1100 }}>
                {children}
            </m.div>
        </LazyMotion>
    );
}
