"use client";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CHAPTERS, HOTSPOTS, MOBILE_MAX, PIN_VH, QUOTE, SCRUB, UI, type Lang } from "./chapters";
import { useFrameSequence } from "./useFrameSequence";
import { createLiteScene, type Anchors } from "./liteScene";
import Hotspot from "./Hotspot";
import LiveTelemetry from "./LiveTelemetry";
import { scrollToTarget } from "./SmoothScroll";

gsap.registerPlugin(ScrollTrigger);

const MASKOT_SRC = "/_next/image?url=%2Fimages%2Fv2%2Fmaskot.png&w=828&q=80";
const GLYPHS = "!<>-_\\/[]{}=+*^?#01";
const pad = (n: number) => String(n).padStart(2, "0");

/** pecah teks per kata: tiap kata dibungkus span overflow:hidden agar bisa "naik dari balik masker" */
function Words({ text, accent = false }: { text: string; accent?: boolean }) {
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

export default function CinematicSequence({ projects, lang = "id" }: { projects: { title: string; link: string }[]; lang?: Lang }) {
  const sec = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const textLayer = useRef<HTMLDivElement>(null);
  const hotLayer = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const pct = useRef<HTMLSpanElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const loader = useRef<HTMLParagraphElement>(null);
  const { state, drawFrame, frameCount } = useFrameSequence();
  const mode = useRef(state.mode);
  mode.current = state.mode;
  const redraw = useRef<() => void>(() => {});

  // loader HUD (tidak memblokir scroll)
  useEffect(() => {
    if (!loader.current) return;
    const done = state.mode === "lite" || state.loaded >= 1;
    loader.current.textContent = `${UI.loading[lang]} — ${Math.round(state.loaded * 100)}%`;
    loader.current.style.opacity = done ? "0" : "1";
  }, [state, lang]);

  useEffect(() => {
    const root = document.documentElement;
    const s = sec.current;
    const cv = canvas.current;
    if (!s || !cv) return;
    const rm = root.hasAttribute("data-rm");
    const g = cv.getContext("2d", { alpha: false });
    if (!g) return;

    const mono = getComputedStyle(s).getPropertyValue("--font-spacemono").trim() || "monospace";
    const lite = createLiteScene(mono);
    let img: HTMLImageElement | null = null;
    const im = new Image();
    im.decoding = "async";
    im.onload = () => {
      img = im;
      need = true;
    };
    im.src = MASKOT_SRC;

    let W = 0;
    let H = 0;
    let need = true;
    let progress = 0;
    let lastFrame = -1;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // ukur KANVAS sendiri (bukan section): di mode statis section lebih tinggi dari layar -> dulu gambar gepeng
      W = cv.clientWidth;
      H = cv.clientHeight;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      need = true;
    };
    const ro = new ResizeObserver(resize);
    ro.observe(cv);
    resize();

    const spots = HOTSPOTS.map((h) => ({ h, el: hotLayer.current?.querySelector<HTMLElement>(`[data-hotspot="${h.id}"]`) ?? null, on: false }));
    const placeSpots = (anchors: Anchors | null, rect: { dx: number; dy: number; dw: number; dh: number } | null) => {
      for (const sp of spots) {
        if (!sp.el) continue;
        let x = 0;
        let y = 0;
        let ok = progress >= sp.h.from && progress <= sp.h.to;
        if (anchors) {
          const a = anchors[sp.h.liteAnchor];
          x = a.x * W;
          y = a.y * H;
          ok = ok && a.on;
        } else if (rect) {
          x = rect.dx + sp.h.frame.x * rect.dw;
          y = rect.dy + sp.h.frame.y * rect.dh;
        } else ok = false;
        sp.el.toggleAttribute("data-flip", x > W * 0.58); // label pindah ke kiri bila dekat tepi kanan
        sp.el.style.setProperty("--hx", `${x.toFixed(1)}px`);
        sp.el.style.setProperty("--hy", `${y.toFixed(1)}px`);
        if (ok !== sp.on) {
          sp.on = ok;
          sp.el.toggleAttribute("data-on", ok);
          sp.el.tabIndex = ok ? 0 : -1;
        }
      }
    };

    // ── loop render: lite = ambien kontinu; frames = hanya saat indeks berubah ──
    const t0 = performance.now();
    let raf = 0;
    let visible = true;
    const render = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      if (mode.current === "frames") {
        const n = frameCount();
        const idx = Math.min(n - 1, Math.round(progress * (n - 1)));
        if (idx !== lastFrame || need) {
          const rect = drawFrame(g, idx, W, H);
          if (rect) {
            lastFrame = idx;
            need = false;
            placeSpots(null, rect);
          }
        }
        if (need) raf = requestAnimationFrame(render);
        return;
      }
      const t = rm ? 0 : (now - t0) / 1000;
      placeSpots(lite.draw(g, W, H, progress, t, img), null);
      need = false;
      if (!rm) raf = requestAnimationFrame(render);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(render);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) kick();
    });
    io.observe(s);
    redraw.current = () => {
      need = true;
      lastFrame = -1;
      kick();
    };
    const onVis = () => !document.hidden && kick();
    document.addEventListener("visibilitychange", onVis);
    kick();

    if (rm) {
      // gerak-dikurangi: tanpa pin/scrub — poster statis + chapter sebagai blok teks biasa (CSS [data-rm])
      const id = window.setInterval(kick, 400);
      return () => {
        window.clearInterval(id);
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        document.removeEventListener("visibilitychange", onVis);
      };
    }

    let activeCh = -1;
    const scrambleTo = (text: string) => {
      const el = counter.current;
      if (!el) return;
      let f = 0;
      const frames = 10;
      const step = () => {
        f++;
        el.textContent = Array.from(text, (c, i) => (c === " " || i / text.length < f / frames ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join("");
        if (f < frames) window.setTimeout(step, 32);
      };
      step();
    };

    const ctx = gsap.context(() => {
      const isMobile = window.innerWidth <= MOBILE_MAX;
      const fine = window.matchMedia("(pointer: fine)").matches && !isMobile;
      const st = { p: 0 };
      const chEls = gsap.utils.toArray<HTMLElement>(".cine-ch", s);

      // efek kecepatan: blur kanvas & skew teks, meluruh ke 0 saat berhenti
      const fx = { blur: 0, skew: 0 };
      const applyFx = () => {
        cv.style.filter = fx.blur > 0.05 ? `blur(${fx.blur.toFixed(2)}px)` : "";
        if (textLayer.current) textLayer.current.style.setProperty("--skew", `${fx.skew.toFixed(2)}deg`);
      };

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: s,
          start: "top top",
          end: () => `+=${(window.innerHeight * (isMobile ? PIN_VH.mobile : PIN_VH.desktop)) / 100}`,
          pin: true,
          scrub: SCRUB,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const v = self.getVelocity();
            const blur = Math.min(2, Math.abs(v) / 2500);
            const skew = gsap.utils.clamp(-2, 2, v / -500);
            if (blur > fx.blur || Math.abs(skew) > Math.abs(fx.skew)) {
              fx.blur = blur;
              fx.skew = skew;
              gsap.to(fx, { blur: 0, skew: 0, duration: 0.7, ease: "power3.out", overwrite: true, onUpdate: applyFx });
            }
          },
        },
      });

      tl.to(
        st,
        {
          p: 1,
          duration: 1,
          onUpdate: () => {
            progress = st.p;
            kick();
            if (bar.current) bar.current.style.transform = `scaleX(${st.p.toFixed(4)})`;
            if (pct.current) pct.current.textContent = `${pad(Math.round(st.p * 100))}%`;
            if (hint.current) hint.current.style.opacity = st.p > 0.03 ? "0" : "1";
            let a = 0;
            CHAPTERS.forEach((c, i) => {
              if (st.p >= c.start - 0.02) a = i;
            });
            if (a !== activeCh) {
              activeCh = a;
              scrambleTo(`${pad(a + 1)} / ${pad(CHAPTERS.length)} — ${CHAPTERS[a].hud}`);
              s.dataset.chapter = CHAPTERS[a].key;
            }
          },
        },
        0,
      );

      CHAPTERS.forEach((c, i) => {
        const el = chEls[i];
        if (!el) return;
        const words = el.querySelectorAll(".cine-w > span");
        const fades = el.querySelectorAll(".cine-fade");
        if (i > 0) {
          tl.fromTo(words, { yPercent: 110, opacity: 0, filter: "blur(12px)" }, { yPercent: 0, opacity: 1, filter: "blur(0px)", stagger: 0.004, duration: 0.035, ease: "power3.out" }, c.start);
          tl.fromTo(fades, { opacity: 0, y: 18, filter: "blur(8px)" }, { opacity: 1, y: 0, filter: "blur(0px)", stagger: 0.006, duration: 0.03, ease: "power2.out" }, c.start + 0.012);
          tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.001 }, c.start);
        }
        if (i < CHAPTERS.length - 1) {
          tl.to(el, { opacity: 0, y: -24, filter: "blur(8px)", duration: 0.03, ease: "power2.in" }, c.end - 0.03);
          tl.set(el, { visibility: "hidden" }, c.end);
        }
      });
      const quote = s.querySelector(".cine-quote");
      if (quote) {
        tl.fromTo(quote, { autoAlpha: 0, y: 40, filter: "blur(10px)" }, { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 0.035, ease: "power3.out" }, QUOTE.from);
        tl.to(quote, { autoAlpha: 0, y: -20, filter: "blur(8px)", duration: 0.025, ease: "power2.in" }, QUOTE.to - 0.025);
      }
      const tele = s.querySelector(".cine-tele");
      if (tele) {
        tl.fromTo(tele, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.02 }, CHAPTERS[1].start);
        tl.to(tele, { autoAlpha: 0, duration: 0.02 }, CHAPTERS[1].end);
      }

      // chapter 1 sudah terbaca sejak awal: entrance berbasis waktu saat halaman dibuka
      const first = chEls[0];
      if (first) {
        gsap.from(first.querySelectorAll(".cine-w > span"), { yPercent: 110, opacity: 0, filter: "blur(12px)", stagger: 0.07, duration: 1.1, ease: "power3.out", delay: 0.25 });
        gsap.from(first.querySelectorAll(".cine-fade"), { opacity: 0, y: 18, filter: "blur(8px)", stagger: 0.1, duration: 0.9, ease: "power2.out", delay: 0.75 });
      }

      // parallax mouse (desktop): teks ±12px, kanvas berlawanan ±8px
      if (fine && textLayer.current && stage.current) {
        gsap.set(stage.current, { scale: 1.035 });
        const tx = gsap.quickTo(textLayer.current, "x", { duration: 0.9, ease: "power3" });
        const ty = gsap.quickTo(textLayer.current, "y", { duration: 0.9, ease: "power3" });
        const cx = gsap.quickTo(stage.current, "x", { duration: 1.1, ease: "power3" });
        const cy = gsap.quickTo(stage.current, "y", { duration: 1.1, ease: "power3" });
        const onMove = (e: PointerEvent) => {
          const nx = (e.clientX / window.innerWidth) * 2 - 1;
          const ny = (e.clientY / window.innerHeight) * 2 - 1;
          tx(nx * 12);
          ty(ny * 12);
          cx(-nx * 8);
          cy(-ny * 8);
        };
        window.addEventListener("pointermove", onMove, { passive: true });
        return () => window.removeEventListener("pointermove", onMove);
      }
    }, s);

    return () => {
      ctx.revert();
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // mode berubah (lite/frames) atau frame baru termuat -> gambar ulang frame aktif
  useEffect(() => {
    redraw.current();
  }, [state]);

  const linkOf = (title: string) => projects.find((p) => p.title === title)?.link;

  return (
    <section id="top" ref={sec} data-cine className="cine relative h-[100svh] w-full overflow-hidden bg-[#03090b]">
      <h1 className="sr-only">Irsyad Dimas — Full-Stack Developer &amp; Data AIoT Portfolio</h1>

      <div ref={stage} className="cine-stage absolute inset-0">
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      </div>
      <div aria-hidden="true" className="cine-vignette pointer-events-none absolute inset-0" />

      <div ref={hotLayer} className="cine-hotspots absolute inset-0 z-20">
        {HOTSPOTS.map((h) => (
          <Hotspot key={h.id} spot={h} href={linkOf(h.project)} lang={lang} />
        ))}
      </div>

      <div ref={textLayer} className="cine-text pointer-events-none absolute inset-0 z-30">
        {CHAPTERS.map((c, i) => (
          <article key={c.key} data-ch={i} className={`cine-ch cine-ch--${c.side}`}>
            <p className="cine-fade font-v2-mono text-[11px] uppercase tracking-[.28em] text-v2-sun">{c.eyebrow[lang]}</p>
            <h2 className="mt-4 font-v2-display font-black uppercase leading-[.9] tracking-[-0.01em] text-v2-ink text-[clamp(2.9rem,6.6vw,6rem)]">
              <span className="block">
                <Words text={c.line1[lang]} />
              </span>
              <span className="block">
                <Words text={c.line2[lang]} accent />
              </span>
            </h2>
            <p className="cine-fade mt-5 max-w-[30rem] text-base leading-relaxed text-v2-ink/80 md:text-lg">{c.body[lang]}</p>
            {i === CHAPTERS.length - 1 && (
              <div className="cine-fade pointer-events-auto mt-8 flex flex-wrap gap-3">
                <a href="#works" className="v2-notch inline-flex items-center gap-2 bg-v2-coral px-7 py-3.5 font-v2-display text-lg font-black uppercase text-v2-canvas transition-[filter] hover:brightness-110">
                  {UI.works[lang]}
                </a>
                <a href="#kontak" className="cine-glass inline-flex items-center gap-2 rounded-full px-7 py-3.5 font-v2-display text-lg font-black uppercase text-v2-ink">
                  {UI.talk[lang]}
                </a>
              </div>
            )}
          </article>
        ))}

        <figure className="cine-quote cine-glass invisible">
          <blockquote className="font-v2-display text-xl font-bold uppercase leading-tight text-v2-ink md:text-2xl">&ldquo;{QUOTE.text[lang]}&rdquo;</blockquote>
          <figcaption className="mt-3 font-v2-mono text-[10px] uppercase tracking-[.2em] text-v2-muted">{QUOTE.by}</figcaption>
        </figure>
      </div>

      {/* mode gerak-dikurangi: tawarkan versi sinematik (disimpan di localStorage, sama dengan ?motion=full) */}
      <button
        type="button"
        onClick={() => {
          try {
            localStorage.setItem("v2-motion", "full");
          } catch {}
          location.reload();
        }}
        className="cine-rm-play cine-glass absolute bottom-6 left-1/2 z-40 -translate-x-1/2 items-center gap-2 rounded-full px-5 py-3 font-v2-mono text-[11px] font-bold uppercase tracking-[.16em] text-v2-ink transition-colors hover:bg-v2-coral hover:text-v2-canvas"
      >
        {UI.play[lang]}
      </button>

      {/* HUD */}
      <div className="cine-hud pointer-events-none absolute inset-0 z-40">
        <div className="absolute left-4 top-[84px] font-v2-mono text-[10px] uppercase tracking-[.22em] text-v2-muted md:left-8 md:top-[96px]">
          <p className="text-v2-ink/90">SEQUENCE // ID-01</p>
          <p className="mt-1 flex items-center gap-2">
            <span className="cine-blink h-1.5 w-1.5 rounded-full bg-emerald-400" /> SYS: ONLINE <span className="text-v2-sun/70">[AUTH_LVL.1]</span>
          </p>
          <div className="cine-tele invisible mt-2">
            <LiveTelemetry />
          </div>
        </div>
        <p className="absolute right-4 top-[84px] font-v2-mono text-[10px] uppercase tracking-[.22em] text-v2-ink/90 md:right-8 md:top-[96px]">
          <span ref={counter}>01 / {pad(CHAPTERS.length)} — {CHAPTERS[0].hud}</span>
        </p>

        <div className="absolute inset-x-4 bottom-5 md:inset-x-8 md:bottom-7">
          <div className="mb-3 flex items-end justify-between gap-4 font-v2-mono text-[10px] uppercase tracking-[.22em]">
            <p ref={hint} className="cine-hint whitespace-nowrap text-v2-ink/90 transition-opacity duration-500">{UI.scroll[lang]}</p>
            <p ref={loader} className="hidden whitespace-nowrap text-v2-muted transition-opacity duration-500 md:block" aria-hidden="true" />
            <div className="flex items-center gap-4">
              <span ref={pct} className="tabular-nums text-v2-muted">00%</span>
              <button
                type="button"
                onClick={() => scrollToTarget("#works")}
                className="cine-glass pointer-events-auto whitespace-nowrap rounded-full px-4 py-2 text-v2-ink transition-colors hover:bg-v2-ink hover:text-v2-canvas"
              >
                {UI.skip[lang]}
              </button>
            </div>
          </div>
          <span className="block h-[2px] w-full overflow-hidden rounded-full bg-v2-ink/10">
            <span ref={bar} className="cine-bar block h-full w-full origin-left" style={{ transform: "scaleX(0)" }} />
          </span>
        </div>
      </div>
    </section>
  );
}
