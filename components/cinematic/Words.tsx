/**
 * Teks dipecah per kata (server-rendered, aman untuk hydration): tiap kata = span overflow:hidden
 * berisi span yang dianimasikan GSAP (naik dari balik masker + blur -> tajam). Gaya di globals.css (.cine-w).
 */
export default function Words({ text, accent = false }: { text: string; accent?: boolean }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <span key={i} className="cine-w">
          <span className={accent ? "cine-accent" : undefined}>{w}</span>
        </span>
      ))}
    </>
  );
}
