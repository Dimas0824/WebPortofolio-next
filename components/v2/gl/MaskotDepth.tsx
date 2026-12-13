"use client";
import { useEffect, useRef } from "react";
import { createProgram, getGL, reducedMotion, texture, uniforms, whenIdle } from "./gl";

/**
 * Maskot 2.5D ("foto 3D"): tiap piksel digeser sesuai depth map (blur dari alpha, public/images/v2/maskot-depth.png)
 * ke arah berlawanan kursor -> torso maju, tepi siluet mundur. Ditambah rim-light coral dari arah cahaya kursor.
 * - Tekstur warna = <img> next/image yang SUDAH dimuat (nol unduhan tambahan); depth map hanya 21KB.
 * - Render on-demand: hanya saat pointer bergerak / masih menuju target (bukan loop 60fps terus-menerus).
 * - Hanya desktop (pointer presisi, >=1024px) & bukan mode gerak-dikurangi. Selain itu <img> biasa tetap tampil.
 */
const FS = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uColor;
uniform sampler2D uDepth;
uniform vec2 uMouse;
uniform vec2 uTexel;
void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  float d = texture2D(uDepth, uv).r;
  vec2 off = -uMouse * (d - 0.4) * vec2(0.032, 0.02);
  vec4 c = texture2D(uColor, uv + off);
  float dx = texture2D(uDepth, uv + vec2(uTexel.x * 6.0, 0.0)).r - texture2D(uDepth, uv - vec2(uTexel.x * 6.0, 0.0)).r;
  float dy = texture2D(uDepth, uv + vec2(0.0, uTexel.y * 6.0)).r - texture2D(uDepth, uv - vec2(0.0, uTexel.y * 6.0)).r;
  vec2 g = -vec2(dx, dy); // normal keluar siluet (layar: y ke bawah, sama dengan uMouse)
  float rim = clamp(dot(normalize(g + 1e-5), normalize(uMouse + 1e-5)) * length(g) * 9.0, 0.0, 1.0);
  rim *= smoothstep(0.05, 0.5, length(uMouse)) * smoothstep(0.1, 0.28, length(g)); // hanya tepi siluet
  c.rgb += vec3(1.0, 0.42, 0.25) * rim * 0.4 * c.a;
  gl_FragColor = c;
}`;

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => {
    const im = new Image();
    im.decoding = "async";
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = src;
  });
}

export default function MaskotDepth() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const img = host?.querySelector("img");
    if (!canvas || !host || !img) return;
    let disposed = false;
    let cleanup = () => {};

    whenIdle(async () => {
      if (disposed || reducedMotion()) return;
      if (!window.matchMedia("(min-width: 1024px) and (pointer: fine)").matches) return;
      try {
        if (!img.complete) await new Promise((r) => img.addEventListener("load", r, { once: true }));
        await img.decode().catch(() => {});
        const depth = await loadImage("/images/v2/maskot-depth.png");
        if (disposed) return;

        const gl = getGL(canvas, { alpha: true, premultipliedAlpha: true });
        if (!gl) return;
        const prog = createProgram(gl, FS);
        if (!prog) return;
        const u = uniforms(gl, prog, ["uColor", "uDepth", "uMouse", "uTexel"]);
        texture(gl, 0, img, true);
        texture(gl, 1, depth, false);
        gl.uniform1i(u.uColor, 0);
        gl.uniform1i(u.uDepth, 1);
        gl.uniform2f(u.uTexel, 1 / depth.width, 1 / depth.height);
        gl.clearColor(0, 0, 0, 0);

        const size = () => {
          const r = host.getBoundingClientRect();
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          canvas.width = Math.round(r.width * dpr);
          canvas.height = Math.round(r.height * dpr);
          gl.viewport(0, 0, canvas.width, canvas.height);
        };
        const m = { x: 0, y: 0, tx: 0, ty: 0 };
        let raf = 0;
        const frame = () => {
          m.x += (m.tx - m.x) * 0.08;
          m.y += (m.ty - m.y) * 0.08;
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.uniform2f(u.uMouse, m.x, m.y);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          raf = Math.abs(m.tx - m.x) + Math.abs(m.ty - m.y) > 0.001 ? requestAnimationFrame(frame) : 0;
        };
        const kick = () => {
          if (!raf) raf = requestAnimationFrame(frame);
        };
        const onMove = (e: PointerEvent) => {
          m.tx = Math.max(-1, Math.min(1, (e.clientX / window.innerWidth) * 2 - 1));
          m.ty = Math.max(-1, Math.min(1, (e.clientY / window.innerHeight) * 2 - 1));
          kick();
        };
        const ro = new ResizeObserver(() => {
          size();
          kick();
        });
        ro.observe(host);
        size();
        frame();
        host.setAttribute("data-gl", "");
        window.addEventListener("pointermove", onMove, { passive: true });
        cleanup = () => {
          cancelAnimationFrame(raf);
          ro.disconnect();
          window.removeEventListener("pointermove", onMove);
          host.removeAttribute("data-gl");
        };
      } catch {
        /* gagal = <img> biasa tetap tampil */
      }
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="v2-maskot-gl" />;
}
