"use client";
import { useEffect, useState } from "react";
import { worldStore } from "@/lib/v2/store";

type Rule = { when: string; tools: string[] };

/**
 * "Kalau…" → alat. Hover/fokus satu alat → proyek yang memakainya menyala di mini-index (desktop: kolom
 * samping, sticky; mobile: baris "dipakai di" di bawah aturannya). Touch: ketuk untuk memilih.
 */
export default function ToolMatrix({
    rules,
    usage,
    projects,
    usedIn,
    none,
}: {
    rules: Rule[];
    usage: Record<string, string[]>;
    projects: string[];
    usedIn: string;
    none: string;
}) {
    const [tool, setTool] = useState<string | null>(null);
    const lit = new Set(tool ? usage[tool] ?? [] : []);
    // dunia 3D: konstelasi proyek ikut menyala
    useEffect(() => worldStore.set({ tool }), [tool]);
    return (
        <div className="grid gap-10 lg:grid-cols-[1fr_270px] lg:gap-14" onMouseLeave={() => setTool(null)}>
            <ol className="border-t border-v2-hairline">
                {rules.map((r, i) => {
                    const active = tool !== null && r.tools.includes(tool);
                    return (
                        <li key={i} className="grid gap-3 border-b border-v2-hairline py-5 md:grid-cols-[1.15fr_1fr] md:items-center md:gap-8">
                            <p className="flex gap-3 font-v2-display text-[1.45rem] font-bold uppercase leading-[1.02] text-v2-ink md:text-[1.75rem]">
                                <span className="pt-1 font-v2-mono text-[11px] font-bold text-v2-sun">{String(i + 1).padStart(2, "0")}</span>
                                <span>
                                    {r.when}
                                    <span className="text-v2-coral"> →</span>
                                </span>
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {r.tools.map((t) => (
                                    <button
                                        key={t}
                                        type="button"
                                        aria-pressed={tool === t}
                                        data-cursor="lihat"
                                        onMouseEnter={() => setTool(t)}
                                        onFocus={() => setTool(t)}
                                        onClick={() => setTool((x) => (x === t ? null : t))}
                                        className={`rounded-full border px-3.5 py-2 font-v2-mono text-[12px] uppercase tracking-[.08em] transition-colors ${
                                            tool === t ? "border-v2-sun bg-v2-sun text-v2-canvas" : "border-v2-hairline text-v2-ink hover:border-v2-sun/60"
                                        }`}
                                    >
                                        {t}
                                    </button>
                                ))}
                            </div>
                            <p className={`font-v2-mono text-[11px] uppercase tracking-[.1em] text-v2-muted md:col-span-2 lg:hidden ${active ? "" : "hidden"}`} aria-live="polite">
                                {usedIn}: <span className="text-v2-coral">{tool ? (usage[tool] ?? []).join(", ") : ""}</span>
                            </p>
                        </li>
                    );
                })}
            </ol>
            <aside className="hidden lg:block" aria-label={usedIn}>
                <div className="sticky top-28 rounded-[18px] border border-v2-hairline bg-v2-deep/60 p-5">
                    <p className="font-v2-mono text-[10px] uppercase tracking-[.2em] text-v2-sun">
                        {usedIn}
                        {tool ? <span className="text-v2-ink"> · {tool}</span> : null}
                    </p>
                    <ul className="mt-4 space-y-1.5" aria-live="polite">
                        {projects.map((p) => {
                            const on = lit.has(p);
                            return (
                                <li
                                    key={p}
                                    className={`flex items-center gap-2 font-v2-mono text-[11.5px] uppercase tracking-[.04em] transition-all duration-200 ${
                                        on ? "translate-x-1 text-v2-coral" : tool ? "text-v2-muted/35" : "text-v2-muted"
                                    }`}
                                >
                                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors ${on ? "bg-v2-coral shadow-[0_0_10px_#ff6036]" : "bg-v2-ink/20"}`} />
                                    {p}
                                </li>
                            );
                        })}
                    </ul>
                    {!tool && <p className="mt-4 font-v2-mono text-[10px] uppercase tracking-[.16em] text-v2-muted/70">{none}</p>}
                </div>
            </aside>
        </div>
    );
}
