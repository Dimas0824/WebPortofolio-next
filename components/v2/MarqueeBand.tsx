import profile from "@/content/profile";

const FOCUS = profile.passion ?? [];
const TECH = ["Laravel", "Next.js", "React", "Python", "TensorFlow", "ESP32", "MQTT", "Supabase", "Flutter", "MySQL"];

function Track({ items }: { items: string[] }) {
  // konten digandakan 2x -> translateX(-50%) menghasilkan loop tanpa sambungan
  const run = [...items, ...items];
  return (
    <div className="v2-band-track">
      {[0, 1].map((copy) => (
        <div key={copy} className="flex shrink-0 items-center">
          {run.map((t, i) => (
            <span key={`${copy}-${i}`} className="flex items-center gap-6 px-6 font-v2-display text-[clamp(1.75rem,4.2vw,3.25rem)] font-black uppercase leading-[1.15]">
              {t}
              <span className="text-[.55em] leading-none" style={{ WebkitTextStroke: 0 }}>
                ✦
              </span>
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Dua pita miring bersilang: transisi kinetik dari hero ke Works. Dekoratif (isi sudah ada di section Stack/About). */
export default function MarqueeBand() {
  return (
    <div aria-hidden="true" data-loop className="v2-band select-none">
      <div className="v2-band-row v2-band-coral py-2.5">
        <Track items={FOCUS} />
      </div>
      <div className="v2-band-row v2-band-outline py-2">
        <Track items={TECH} />
      </div>
    </div>
  );
}
