import type { ExpertiseGroup } from "@/content/types";
import CineSection from "@/components/cinematic/CineSection";
import Words from "@/components/cinematic/Words";

/** STACK ringkas: satu baris tipografi per kategori (±setengah layar), tanpa kartu. */
const CATS: Record<string, { label: string; color: string }> = {
  "Languages & Frameworks": { label: "Code", color: "#FF6036" },
  "Database Management": { label: "Data", color: "#FBC02D" },
  "Machine Learning & Data Science": { label: "ML & Data Sci", color: "#7FD1C7" },
  "Tools & Platforms": { label: "Tools", color: "#9DB6BC" },
};

export default function StackSection({ groups }: { groups: ExpertiseGroup[] }) {
  return (
    <CineSection id="stack" chapter={5} scene="constellation" pin={1.1} className="flex min-h-screen flex-col justify-center py-24">
      <div className="mx-auto max-w-[1180px] px-4 md:px-6">
        <div className="mb-10">
          <p className="font-v2-mono text-[11px] uppercase tracking-[.28em] text-v2-sun">Chapter Six — Stack</p>
          <h2 className="mt-3 font-v2-display font-black uppercase leading-[.92] text-v2-ink text-[clamp(2.6rem,5vw,4.5rem)]">
            <span className="block md:inline"><Words text="Tool yang" /></span>{" "}
            <span className="block md:inline"><Words text="digunakan." accent /></span>
          </h2>
        </div>

        <dl className="divide-y divide-v2-hairline border-y border-v2-hairline">
          {groups.map((g) => {
            const c = CATS[g.category] ?? { label: g.category, color: "#9DB6BC" };
            return (
              <div key={g.category} data-step="1" className="grid gap-2 py-5 md:grid-cols-[12rem_1fr] md:items-baseline md:gap-8 md:py-6">
                <dt className="flex items-center gap-2.5 font-v2-mono text-[11px] uppercase tracking-[.18em] text-v2-muted">
                  <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: c.color }} />
                  {c.label}
                  <span className="tabular-nums opacity-60">{g.items.length}</span>
                </dt>
                <dd className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-v2-display text-[clamp(1.45rem,2.7vw,2.25rem)] font-bold uppercase leading-[1.15] text-v2-ink">
                  {g.items.map((x, i) => (
                    <span key={x} className="inline-flex items-baseline gap-3">
                      <span className="v2-stk-item">{x}</span>
                      {i < g.items.length - 1 && (
                        <span aria-hidden="true" className="text-[.6em] text-v2-muted/50">
                          /
                        </span>
                      )}
                    </span>
                  ))}
                </dd>
              </div>
            );
          })}
        </dl>
      </div>
    </CineSection>
  );
}
