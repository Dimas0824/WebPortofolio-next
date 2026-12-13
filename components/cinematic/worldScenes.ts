/**
 * Adegan "dunia" di belakang section setelah hero — bahasa visual sama dengan liteScene
 * (kabut teal, wireframe cyan, pulsa coral, debu). Tiap adegan menerima q = progress section 0..1.
 *  archive       (WORKS)   : terbang menembus terowongan bingkai arsip
 *  constellation (STACK)   : bola konstelasi tool berputar, terhubung per kategori
 *  scan          (ABOUT)   : cincin HUD + bidang pemindai
 *  dusk          (CONTACT) : cakrawala senja, gema ending hero
 */
export type SceneKey = "archive" | "constellation" | "scan" | "dusk";
export type SceneState = { key: SceneKey; weight: number; q: number };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let r = Math.imul(s ^ (s >>> 15), 1 | s);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const CAT_COLORS = ["255,96,54", "251,192,45", "127,209,199", "157,182,188"];

export function createWorld(nodeCats: number[]) {
  const r = rng(2026);
  const dust = Array.from({ length: 80 }, () => ({ x: r(), y: r(), s: 0.4 + r() * 1.6, v: 0.004 + r() * 0.012, a: 0.15 + r() * 0.5 }));
  // konstelasi: titik fibonacci di bola, satu per tool
  const N = Math.max(12, nodeCats.length);
  const nodes = Array.from({ length: N }, (_, i) => {
    const y = 1 - (i / (N - 1)) * 2;
    const rad = Math.sqrt(1 - y * y);
    const th = i * 2.39996323;
    return { x: Math.cos(th) * rad, y, z: Math.sin(th) * rad, c: nodeCats[i] ?? i % 4 };
  });
  const links: Array<[number, number]> = [];
  nodes.forEach((a, i) => {
    const near = nodes
      .map((b, j) => ({ j, d: (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2, same: b.c === a.c }))
      .filter((o) => o.j !== i && o.same)
      .sort((p, q) => p.d - q.d)
      .slice(0, 2);
    near.forEach((o) => i < o.j && links.push([i, o.j]));
  });
  const skyline = Array.from({ length: 60 }, () => ({ w: 0.012 + r() * 0.03, h: 0.02 + Math.pow(r(), 2) * 0.16 }));

  function bg(g: CanvasRenderingContext2D, w: number, h: number, t: number) {
    const b = g.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.7);
    b.addColorStop(0, "#163a46");
    b.addColorStop(0.5, "#0a1d23");
    b.addColorStop(1, "#03090b");
    g.fillStyle = b;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) {
      const hx = w * (0.3 + 0.4 * Math.sin(t * 0.06 + i * 2.4));
      const hy = h * (0.4 + 0.2 * Math.cos(t * 0.05 + i));
      const hz = g.createRadialGradient(hx, hy, 0, hx, hy, Math.max(w, h) * 0.5);
      hz.addColorStop(0, "rgba(110,190,210,0.06)");
      hz.addColorStop(1, "rgba(110,190,210,0)");
      g.fillStyle = hz;
      g.fillRect(0, 0, w, h);
    }
  }

  function archive(g: CanvasRenderingContext2D, w: number, h: number, q: number, t: number, mx: number, my: number) {
    const cx = w * 0.5 + mx * w * 0.03;
    const cy = h * 0.5 + my * h * 0.03;
    const f = Math.min(w, h) * 0.9;
    const travel = q * 10 + t * 0.15;
    g.lineWidth = 1;
    g.globalCompositeOperation = "lighter";
    for (let i = 0; i < 16; i++) {
      let z = ((i * 1.3 - travel) % (16 * 1.3) + 16 * 1.3) % (16 * 1.3) + 0.4;
      const k = f / (z * 3);
      const rw = 1.6 * w * k / f * 3;
      const rh = 1.0 * h * k / f * 3;
      const a = clamp(1 - z / 20) * clamp(z / 1.2);
      const warm = i % 5 === 0;
      g.strokeStyle = warm ? `rgba(255,120,70,${0.55 * a})` : `rgba(120,220,255,${0.4 * a})`;
      g.beginPath();
      g.roundRect(cx - rw / 2, cy - rh / 2, rw, rh, Math.min(12 * k, rh / 2, rw / 2));
      g.stroke();
      // "berkas" arsip di dinding terowongan
      if (i % 2 === 0) {
        g.fillStyle = `rgba(120,220,255,${0.05 * a})`;
        g.fillRect(cx - rw / 2 + rw * 0.06, cy - rh * 0.3, rw * 0.12, rh * 0.6);
        g.fillRect(cx + rw / 2 - rw * 0.18, cy - rh * 0.3, rw * 0.12, rh * 0.6);
      }
    }
    // garis kecepatan radial
    for (let i = 0; i < 40; i++) {
      const ang = (i / 40) * Math.PI * 2 + i;
      const ph = ((t * 0.4 + q * 3 + i * 0.137) % 1 + 1) % 1;
      const r0 = Math.min(w, h) * (0.05 + ph * 0.9);
      const r1 = r0 + Math.min(w, h) * 0.08 * ph;
      g.strokeStyle = `rgba(200,240,255,${0.25 * ph})`;
      g.beginPath();
      g.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      g.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      g.stroke();
    }
    g.globalCompositeOperation = "source-over";
  }

  function constellation(g: CanvasRenderingContext2D, w: number, h: number, q: number, t: number, mx: number, my: number) {
    const portrait = h > w;
    const cx = portrait ? w * 0.5 : w * 0.7;
    const cy = h * 0.52;
    const R = Math.min(w, h) * (portrait ? 0.42 : 0.36);
    const dim = portrait ? 0.4 : 0.65; // di belakang teks: redupkan supaya tetap terbaca
    const yaw = q * Math.PI * 1.4 + t * 0.06 + mx * 0.3;
    const pitch = 0.35 + my * 0.2;
    const cyw = Math.cos(yaw);
    const syw = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const P = nodes.map((n) => {
      const x1 = n.x * cyw - n.z * syw;
      const z1 = n.x * syw + n.z * cyw;
      const y2 = n.y * cp - z1 * sp;
      const z2 = n.y * sp + z1 * cp;
      const k = 2.6 / (2.6 + z2);
      return { x: cx + x1 * R * k, y: cy + y2 * R * k, z: z2, k, c: n.c };
    });
    g.globalCompositeOperation = "lighter";
    g.lineWidth = 1;
    for (const [a, b] of links) {
      const A = P[a];
      const B = P[b];
      const al = clamp(0.5 - (A.z + B.z) * 0.25) * 0.5 * dim;
      g.strokeStyle = `rgba(${CAT_COLORS[A.c]},${al})`;
      g.beginPath();
      g.moveTo(A.x, A.y);
      g.lineTo(B.x, B.y);
      g.stroke();
    }
    // orbit cincin
    g.strokeStyle = "rgba(120,220,255,0.12)";
    g.beginPath();
    g.ellipse(cx, cy, R * 1.25, R * 1.25 * Math.abs(sp) + 2, 0, 0, Math.PI * 2);
    g.stroke();
    for (const p of P) {
      const s = 2 + p.k * 3.5;
      const al = clamp(0.9 - p.z * 0.45) * dim;
      const gl = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, s * 4);
      gl.addColorStop(0, `rgba(${CAT_COLORS[p.c]},${al})`);
      gl.addColorStop(1, `rgba(${CAT_COLORS[p.c]},0)`);
      g.fillStyle = gl;
      g.fillRect(p.x - s * 4, p.y - s * 4, s * 8, s * 8);
    }
    g.globalCompositeOperation = "source-over";
  }

  function scan(g: CanvasRenderingContext2D, w: number, h: number, q: number, t: number, mx: number) {
    const portrait = h > w;
    const cx = portrait ? w * 0.5 : w * 0.3 + mx * 12;
    const cy = h * (portrait ? 0.38 : 0.5);
    const base = Math.min(w, h);
    // bidang grid perspektif di bawah
    g.lineWidth = 1;
    const hy = h * 0.62;
    for (let i = 0; i < 14; i++) {
      const z = ((i - q * 4 - t * 0.2) % 14 + 14) % 14;
      const y = hy + (h - hy) * Math.pow(z / 14, 2.2);
      g.strokeStyle = `rgba(120,220,255,${0.05 + 0.12 * (z / 14)})`;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
    for (let i = -10; i <= 10; i++) {
      g.strokeStyle = "rgba(120,220,255,0.06)";
      g.beginPath();
      g.moveTo(w / 2 + i * w * 0.02, hy);
      g.lineTo(w / 2 + i * w * 0.18, h);
      g.stroke();
    }
    // cincin HUD berputar
    g.globalCompositeOperation = "lighter";
    const rings = [0.18, 0.26, 0.34, 0.42];
    rings.forEach((rr, i) => {
      const R = base * rr;
      const rot = (i % 2 ? -1 : 1) * (t * (0.1 + i * 0.05) + q * (1 + i));
      const segs = 3 + i * 2;
      g.lineWidth = i === 1 ? 3 : 1.2;
      for (let k = 0; k < segs; k++) {
        const a0 = rot + (k / segs) * Math.PI * 2;
        g.strokeStyle = (k + i) % 4 === 0 ? "rgba(255,120,70,0.55)" : "rgba(120,220,255,0.32)";
        g.beginPath();
        g.arc(cx, cy, R, a0, a0 + (Math.PI * 2) / segs * 0.62);
        g.stroke();
      }
    });
    // garis pemindai menyapu
    const sy = cy - base * 0.42 + ((q * 1.6 + t * 0.12) % 1) * base * 0.84;
    const sg = g.createLinearGradient(0, sy - 40, 0, sy + 2);
    sg.addColorStop(0, "rgba(251,192,45,0)");
    sg.addColorStop(1, "rgba(251,192,45,0.35)");
    g.fillStyle = sg;
    g.fillRect(cx - base * 0.45, sy - 40, base * 0.9, 42);
    g.globalCompositeOperation = "source-over";
  }

  function dusk(g: CanvasRenderingContext2D, w: number, h: number, q: number, t: number) {
    const horizon = h * lerp(0.72, 0.6, q);
    const sky = g.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, "#0c2129");
    sky.addColorStop(0.5, "#3f2a32");
    sky.addColorStop(0.85, "#b2502f");
    sky.addColorStop(1, "#ff9a4a");
    g.fillStyle = sky;
    g.fillRect(0, 0, w, horizon);
    const sx = w * 0.62;
    const sun = g.createRadialGradient(sx, horizon, 0, sx, horizon, Math.max(w, h) * 0.5);
    sun.addColorStop(0, "rgba(255,225,160,0.95)");
    sun.addColorStop(0.07, "rgba(255,180,110,0.8)");
    sun.addColorStop(0.35, "rgba(255,110,60,0.18)");
    sun.addColorStop(1, "rgba(255,110,60,0)");
    g.fillStyle = sun;
    g.fillRect(0, 0, w, h);
    const ground = g.createLinearGradient(0, horizon, 0, h);
    ground.addColorStop(0, "#24160f");
    ground.addColorStop(1, "#05080a");
    g.fillStyle = ground;
    g.fillRect(0, horizon, w, h - horizon);
    // skyline siluet
    g.fillStyle = "#0b1214";
    let x = 0;
    for (const b of skyline) {
      const bw = b.w * w;
      const bh = b.h * h;
      g.fillRect(x, horizon - bh, bw + 1, bh + 1);
      x += bw;
      if (x > w) break;
    }
    // sungai memantulkan matahari + sensor
    g.fillStyle = "rgba(255,170,100,0.25)";
    g.beginPath();
    g.moveTo(sx - 20, horizon);
    g.lineTo(sx + 20, horizon);
    g.lineTo(sx + w * 0.25, h);
    g.lineTo(sx - w * 0.25, h);
    g.closePath();
    g.fill();
    for (let i = 0; i < 7; i++) {
      const k = i / 6;
      const px = lerp(sx - 14, sx - w * 0.22, k) + (i % 2 ? 30 : -30) * k;
      const py = lerp(horizon + 6, h * 0.98, k * k);
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.2 + i);
      const gl = g.createRadialGradient(px, py, 0, px, py, 8 + pulse * 10 * (0.4 + k));
      gl.addColorStop(0, "rgba(255,225,160,0.9)");
      gl.addColorStop(1, "rgba(255,120,60,0)");
      g.fillStyle = gl;
      g.fillRect(px - 30, py - 30, 60, 60);
    }
  }

  return {
    draw(g: CanvasRenderingContext2D, w: number, h: number, scenes: SceneState[], t: number, mx: number, my: number) {
      bg(g, w, h, t);
      for (const s of scenes) {
        if (s.weight <= 0.01) continue;
        g.globalAlpha = s.weight;
        if (s.key === "archive") archive(g, w, h, s.q, t, mx, my);
        else if (s.key === "constellation") constellation(g, w, h, s.q, t, mx, my);
        else if (s.key === "scan") scan(g, w, h, s.q, t, mx);
        else dusk(g, w, h, s.q, t);
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = "lighter";
      for (const d of dust) {
        const y = (((d.y - t * d.v) % 1) + 1) % 1;
        g.fillStyle = `rgba(200,240,245,${d.a * 0.5})`;
        g.beginPath();
        g.arc((d.x + mx * 0.01 * d.s) * w, y * h, d.s, 0, Math.PI * 2);
        g.fill();
      }
      g.globalCompositeOperation = "source-over";
      // vignette sinematik
      const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.62);
      v.addColorStop(0, "rgba(2,8,10,0)");
      v.addColorStop(1, "rgba(2,8,10,0.7)");
      g.fillStyle = v;
      g.fillRect(0, 0, w, h);
    },
  };
}
