"use client";
import { useEffect, useRef } from "react";

/**
 * Pembacaan "live" gaya terminal untuk chapter SIGNAL. Repo tidak punya akses data FloodWatch publik,
 * jadi nilainya SIMULASI (random walk) dan diberi label jelas. Tidak ada secret / request jaringan.
 */
export default function LiveTelemetry() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let lvl = 42.1;
    let rssi = -61;
    const fmt = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
    const tick = () => {
      lvl = Math.min(180, Math.max(8, lvl + (Math.random() - 0.48) * 0.9));
      rssi = Math.round(Math.min(-48, Math.max(-82, rssi + (Math.random() - 0.5) * 3)));
      if (ref.current) ref.current.textContent = `WATER_LVL ${lvl.toFixed(1)}cm · RSSI ${rssi}dBm · ${fmt.format(new Date()).replace(/\./g, ":")} WIB`;
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <p className="font-v2-mono text-[10px] uppercase tracking-[.14em] text-v2-muted">
      <span ref={ref} className="tabular-nums text-v2-ink/85">WATER_LVL —</span>
      <span className="ml-2 rounded-sm border border-v2-sun/40 px-1 py-px text-[9px] text-v2-sun">SIMULATED</span>
    </p>
  );
}
