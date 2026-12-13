"use client";
import { useRef, type ReactNode } from "react";

/**
 * Tilt 3D + kilau hologram untuk ID card. Hanya pointer presisi (mouse/pen) dan bila motion diizinkan;
 * update dibatasi 1x per frame (rAF) dan hanya menulis 4 CSS var -> tanpa re-render React.
 */
export default function TiltCard({ children, className = "", max = 9, step }: { children: ReactNode; className?: string; max?: number; step?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const raf = useRef(0);

  const allowed = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(pointer: fine)").matches &&
    !document.documentElement.hasAttribute("data-rm");

  const onMove = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || !allowed()) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      const x = (clientX - r.left) / r.width;
      const y = (clientY - r.top) / r.height;
      el.style.setProperty("--ry", `${(x - 0.5) * 2 * max}deg`);
      el.style.setProperty("--rx", `${(0.5 - y) * 2 * max}deg`);
      el.style.setProperty("--mx", `${x * 100}%`);
      el.style.setProperty("--my", `${y * 100}%`);
      el.setAttribute("data-active", "");
    });
  };
  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(raf.current);
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.removeAttribute("data-active");
  };

  return (
    <div ref={ref} data-step={step} className={`v2-tilt ${className}`} onPointerMove={onMove} onPointerLeave={onLeave}>
      {children}
    </div>
  );
}
