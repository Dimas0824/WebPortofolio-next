"use client";
import { useEffect, useRef } from "react";
import { createProgram, getGL, reducedMotion, uniforms, whenIdle } from "./gl";

/**
 * Latar "silk" WebGL: lipatan kain petrol yang mengalir pelan (domain-warped fbm), ditarik & disinari kursor,
 * bergeser seiring scroll, dan menghangat (coral) mendekati section kontak.
 * Budget: dirender di 50% resolusi (silk itu lembut -> upscale tak terlihat), berhenti saat tab tersembunyi,
 * 30fps di layar sentuh, 1 frame statis pada mode gerak-dikurangi. Fallback = gradien CSS .v2-silk yang sudah ada.
 */
const FS = `
precision mediump float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uScroll;
uniform float uWarm;
uniform float uIgnite;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = m * p; a *= 0.5; }
  return v;
}
void main() {
  float asp = uRes.x / uRes.y;
  vec2 p = vec2((vUv.x - 0.5) * asp, vUv.y - 0.5);
  vec2 m = vec2((uMouse.x - 0.5) * asp, uMouse.y - 0.5);
  vec2 dm = p - m;
  float md = dot(dm, dm);
  // kursor "mencubit" kain: domain ditarik ke arah pointer
  p -= dm * 0.22 * exp(-md * 7.0);
  p.y -= uScroll * 1.4;
  float t = uTime * 0.03;
  vec2 q = vec2(fbm(p * 1.15 + vec2(0.0, t)), fbm(p * 1.15 + vec2(5.2, 1.3) - t));
  vec2 r = vec2(fbm(p * 1.3 + 2.4 * q + vec2(1.7, 9.2) + t * 0.7), fbm(p * 1.3 + 2.4 * q + vec2(8.3, 2.8) - t * 0.5));
  float f = fbm(p * 1.1 + 2.8 * r);
  // bayangan lipatan + kilap sempit di punggung lipatan
  float fold = smoothstep(0.2, 0.9, f);
  float crest = pow(1.0 - abs(sin(f * 7.5 + r.x * 2.5)), 8.0);
  vec3 cDark = vec3(0.047, 0.137, 0.170);
  vec3 cCanvas = vec3(0.078, 0.188, 0.231);
  vec3 cDeep = vec3(0.122, 0.282, 0.341);
  vec3 col = mix(cDark, cCanvas, smoothstep(0.0, 0.6, f));
  col = mix(col, cDeep, fold * 0.85);
  col += vec3(0.42, 0.62, 0.66) * crest * 0.075 * (0.5 + r.y);
  // cahaya kursor
  float light = exp(-md * 3.2);
  col += vec3(0.30, 0.50, 0.54) * light * 0.11;
  col += vec3(1.0, 0.376, 0.212) * light * (0.025 + 0.06 * uWarm);
  // section kontak: kain menghangat dari bawah
  col += vec3(0.16, 0.05, 0.0) * uWarm * smoothstep(0.9, 0.0, vUv.y) * 0.55;
  // vignette
  float vig = smoothstep(1.35, 0.25, length(vec2((vUv.x - 0.5) * asp * 0.85, vUv.y - 0.5)));
  col *= 0.68 + 0.32 * vig;
  // ignite: kain "menyala" dari pusat saat pertama tampil
  // rr dinormalisasi ke setengah-diagonal layar -> cincin sama tipisnya di HP potret & desktop
  float rr = length(vec2((vUv.x - 0.5) * asp, vUv.y - 0.52)) / length(vec2(asp * 0.5, 0.5));
  float edge = uIgnite * 1.3;
  col *= smoothstep(edge, edge - 0.3, rr) * 0.85 + 0.15 * uIgnite;
  col += vec3(1.0, 0.376, 0.212) * exp(-pow((rr - edge + 0.12) * 14.0, 2.0)) * (1.0 - uIgnite) * 0.35;
  gl_FragColor = vec4(col, 1.0);
}`;

export default function SilkField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let disposed = false;
    let raf = 0;
    let cleanup = () => {};

    whenIdle(() => {
      if (disposed) return;
      const gl = getGL(canvas, { alpha: false });
      if (!gl) return;
      const prog = createProgram(gl, FS);
      if (!prog) return;
      const u = uniforms(gl, prog, ["uRes", "uTime", "uMouse", "uScroll", "uWarm", "uIgnite"]);

      const rm = reducedMotion();
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      const SCALE = coarse ? 0.4 : 0.5;
      const FRAME_MS = coarse ? 1000 / 30 : 0;
      const contact = document.getElementById("kontak");
      // ignite hanya bila GL siap selagi intro berjalan; terlambat = langsung normal (hindari kilatan gelap)
      const ignite = false; // intro kini milik CinematicSequence

      const mouse = { x: 0.5, y: 0.6, tx: 0.5, ty: 0.6 };
      let warm = 0;
      const t0 = performance.now();
      let last = 0;
      let visible = !document.hidden;
      // hemat GPU: jeda selama CinematicSequence menutupi layar penuh
      let covered = false;
      const cine = document.querySelector("[data-cine]");
      const cio = cine
        ? new IntersectionObserver(([e]) => {
            const was = covered;
            covered = e.intersectionRatio > 0.97;
            if (was && !covered && visible && !rm) loop(performance.now());
          }, { threshold: [0, 0.5, 0.97, 1] })
        : null;
      if (cine) cio!.observe(cine);

      const resize = () => {
        const w = Math.max(1, Math.round(window.innerWidth * SCALE));
        const h = Math.max(1, Math.round(window.innerHeight * SCALE));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
          gl.viewport(0, 0, w, h);
        }
        gl.uniform2f(u.uRes, w, h);
      };
      const onMove = (e: PointerEvent) => {
        mouse.tx = e.clientX / window.innerWidth;
        mouse.ty = 1 - e.clientY / window.innerHeight;
      };
      const onVis = () => {
        visible = !document.hidden;
        if (visible && !rm) loop(performance.now());
      };

      const draw = (now: number) => {
        const time = (now - t0) / 1000;
        mouse.x += (mouse.tx - mouse.x) * 0.06;
        mouse.y += (mouse.ty - mouse.y) * 0.06;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const scroll = max > 0 ? window.scrollY / max : 0;
        const wTarget = contact ? Math.min(1, Math.max(0, 1 - contact.getBoundingClientRect().top / window.innerHeight)) : 0;
        warm += (wTarget - warm) * 0.05;
        gl.uniform1f(u.uTime, rm ? 12 : time);
        gl.uniform2f(u.uMouse, mouse.x, mouse.y);
        gl.uniform1f(u.uScroll, scroll);
        gl.uniform1f(u.uWarm, warm);
        gl.uniform1f(u.uIgnite, ignite ? Math.min(1, time / 1.8) : 1);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
      const loop = (now: number) => {
        if (disposed || !visible || covered) return;
        raf = requestAnimationFrame(loop);
        if (FRAME_MS && now - last < FRAME_MS) return;
        last = now;
        draw(now);
      };

      resize();
      window.addEventListener("resize", resize);
      document.addEventListener("visibilitychange", onVis);
      if (rm) {
        draw(performance.now());
        const redraw = () => draw(performance.now());
        window.addEventListener("scroll", redraw, { passive: true });
        cleanup = () => window.removeEventListener("scroll", redraw);
      } else {
        window.addEventListener("pointermove", onMove, { passive: true });
        loop(performance.now());
      }
      canvas.setAttribute("data-ready", "");
      const prev = cleanup;
      cleanup = () => {
        prev();
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", resize);
        window.removeEventListener("pointermove", onMove);
        document.removeEventListener("visibilitychange", onVis);
        cio?.disconnect();
      };
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="v2-gl-bg" />;
}
