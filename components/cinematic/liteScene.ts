/**
 * MODE LITE — "film" one-shot prosedural di <canvas> 2D, dipakai selama frame video AI belum ada.
 * Mengikuti storyboard: GENESIS (maskot, orbit + push-in ke wajah) → dive ke layar laptop (portal)
 * → SIGNAL (terbang di atas jalur PCB, chip ESP32 + sensor air) → sinar naik → SYSTEM (kota sungai
 * wireframe 3D dibangun lapis demi lapis) → whiteout → IMPACT (kota senja, maskot di atap, pull-back).
 * Semua digambar dari progress p (0..1) + waktu t untuk gerak ambien. Tanpa library.
 */

export type Anchor = { x: number; y: number; on: boolean };
export type Anchors = Record<"chip" | "dashboard" | "twin", Anchor>;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => k * k * (3 - 2 * k);
const easeIn = (k: number) => k * k * k;
const easeOut = (k: number) => 1 - Math.pow(1 - k, 3);

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let r = Math.imul(s ^ (s >>> 15), 1 | s);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

// titik penting pada gambar maskot (0..1)
const IMG_FACE = { x: 0.5, y: 0.18 };
const IMG_LAPTOP = { x: 0.62, y: 0.555 };
const IMG_BODY = { x: 0.5, y: 0.42 };

type Pt = { x: number; y: number };
type Trace = { pts: Pt[]; len: number[]; total: number };
type Building = { x: number; z: number; w: number; d: number; h: number; delay: number };

function silhouette(img: HTMLImageElement, color: string, blur: number) {
  const c = document.createElement("canvas");
  const W = 311;
  const H = Math.round((W * img.naturalHeight) / img.naturalWidth);
  c.width = W + blur * 4;
  c.height = H + blur * 4;
  const g = c.getContext("2d")!;
  if (blur && "filter" in g) g.filter = `blur(${blur}px)`;
  g.drawImage(img, blur * 2, blur * 2, W, H);
  g.filter = "none";
  g.globalCompositeOperation = "source-in";
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  return { c, pad: blur * 2, W, H };
}

function hull(points: Pt[]) {
  const p = points.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lo: Pt[] = [];
  for (const q of p) {
    while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
    lo.push(q);
  }
  const up: Pt[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop();
    up.push(q);
  }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

export function createLiteScene(monoFont: string) {
  const r = rng(824);

  // ── partikel debu (ruang layar 0..1) ──
  const dust = Array.from({ length: 70 }, () => ({ x: r(), y: r(), s: 0.4 + r() * 1.6, v: 0.004 + r() * 0.012, a: 0.15 + r() * 0.5 }));

  // ── jalur PCB (unit papan, pusat chip di 0,0) ──
  const traces: Trace[] = [];
  const DIRS = [
    { x: 0, y: -1 },
    { x: 0.7071, y: -0.7071 },
    { x: -0.7071, y: -0.7071 },
    { x: 1, y: 0 },
    { x: -1, y: 0 },
  ];
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : -1;
    let x = side * (140 + r() * 520);
    let y = 260 + r() * 1700;
    const pts: Pt[] = [{ x, y }];
    let dir = 0;
    for (let k = 0; k < 6; k++) {
      dir = k === 0 ? 0 : Math.floor(r() * DIRS.length);
      const L = 60 + r() * 220;
      x += DIRS[dir].x * L;
      y += DIRS[dir].y * L;
      pts.push({ x, y });
    }
    // sebagian jalur berakhir di pin chip -> sinyal "masuk" ke ESP32
    if (i < 18) pts.push({ x: side * 120, y: -60 + (i % 9) * 15 });
    const len = [0];
    for (let k = 1; k < pts.length; k++) len.push(len[k - 1] + Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y));
    traces.push({ pts, len, total: len[len.length - 1] });
  }
  const pulses = Array.from({ length: 30 }, (_, i) => ({ tr: i % traces.length, ph: r(), sp: 140 + r() * 260, warm: r() > 0.7 }));

  // ── kota (unit dunia; sungai berkelok di sumbu z) ──
  const riverX = (z: number) => Math.sin(z * 0.38) * 1.3;
  const buildings: Building[] = [];
  for (let gx = -6; gx <= 6; gx++) {
    for (let gz = -6; gz <= 6; gz++) {
      const x = gx * 0.95;
      const z = gz * 0.95;
      if (Math.abs(x - riverX(z)) < 1.15) continue;
      if (r() < 0.22) continue;
      const centre = 1 - Math.min(1, Math.hypot(x, z) / 7);
      buildings.push({
        x,
        z,
        w: 0.32 + r() * 0.3,
        d: 0.32 + r() * 0.3,
        h: 0.25 + Math.pow(r(), 1.6) * (0.6 + centre * 3.2),
        delay: Math.hypot(x, z) / 9 + r() * 0.15,
      });
    }
  }
  // menara "dashboard" (jangkar hotspot)
  const tower: Building = { x: 2.85, z: -0.95, w: 0.55, d: 0.55, h: 3.9, delay: 0.1 };
  buildings.push(tower);
  // atap tempat maskot berdiri: gedung sedang di kiri-depan (kamera menghadap +z, z negatif = dekat kamera)
  const rooftop = buildings
    .filter((b) => b !== tower && b.x < -0.6 && b.x > -3.5 && b.z < -1 && b.z > -4.5 && b.h > 0.5 && b.h < 1.8)
    .sort((a, b) => a.z - b.z)[0] ?? buildings[0];
  const sensors = Array.from({ length: 9 }, (_, i) => {
    const z = -5 + i * 1.25;
    return { x: riverX(z) + (i % 2 ? 0.55 : -0.55), z };
  });

  let rim: ReturnType<typeof silhouette> | null = null;
  let dark: ReturnType<typeof silhouette> | null = null;
  let warm: ReturnType<typeof silhouette> | null = null;
  let rimFor: HTMLImageElement | null = null;

  // ── kamera 3D sederhana ──
  type Cam = { yaw: number; pitch: number; dist: number; ty: number; f: number; cx: number; cy: number };
  const project = (c: Cam, x: number, y: number, z: number) => {
    const cy = Math.cos(c.yaw);
    const sy = Math.sin(c.yaw);
    const x1 = x * cy - z * sy;
    const z1 = x * sy + z * cy;
    const y1 = y - c.ty;
    const cp = Math.cos(c.pitch);
    const sp = Math.sin(c.pitch);
    const y2 = y1 * cp + z1 * sp;
    const z2 = -y1 * sp + z1 * cp + c.dist;
    const k = c.f / Math.max(0.05, z2);
    return { x: c.cx + x1 * k, y: c.cy - y2 * k, z: z2 };
  };
  const box = (c: Cam, b: Building, h: number) => {
    const xs = [b.x - b.w / 2, b.x + b.w / 2];
    const zs = [b.z - b.d / 2, b.z + b.d / 2];
    const out: { x: number; y: number; z: number }[] = [];
    for (const yy of [0, h]) for (const zz of zs) for (const xx of xs) out.push(project(c, xx, yy, zz));
    return out; // 0..3 bawah, 4..7 atas
  };
  const EDGES = [
    [0, 1], [1, 3], [3, 2], [2, 0],
    [4, 5], [5, 7], [7, 6], [6, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];

  function drawRiver(g: CanvasRenderingContext2D, c: Cam, fill: string | CanvasGradient, stroke: string) {
    const L: Pt[] = [];
    const R: Pt[] = [];
    for (let z = -6.5; z <= 6.5; z += 0.25) {
      const rx = riverX(z);
      L.push(project(c, rx - 0.55, 0, z));
      R.push(project(c, rx + 0.55, 0, z));
    }
    g.beginPath();
    L.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
    for (let i = R.length - 1; i >= 0; i--) g.lineTo(R[i].x, R[i].y);
    g.closePath();
    g.fillStyle = fill;
    g.fill();
    g.strokeStyle = stroke;
    g.lineWidth = 1;
    g.stroke();
  }

  // ═══ ADEGAN A: GENESIS + dive ═══
  function sceneA(g: CanvasRenderingContext2D, w: number, h: number, p: number, t: number, img: HTMLImageElement | null, portrait: boolean) {
    const bg = g.createRadialGradient(w * (portrait ? 0.5 : 0.62), h * 0.42, 0, w * 0.5, h * 0.5, Math.hypot(w, h) * 0.7);
    bg.addColorStop(0, "#1d4654");
    bg.addColorStop(0.45, "#0c2229");
    bg.addColorStop(1, "#03090b");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // kabut volumetrik
    for (let i = 0; i < 3; i++) {
      const hx = w * (0.3 + 0.35 * Math.sin(t * 0.07 + i * 2.1));
      const hy = h * (0.35 + 0.25 * Math.cos(t * 0.05 + i));
      const hz = g.createRadialGradient(hx, hy, 0, hx, hy, Math.max(w, h) * 0.45);
      hz.addColorStop(0, "rgba(110,190,210,0.07)");
      hz.addColorStop(1, "rgba(110,190,210,0)");
      g.fillStyle = hz;
      g.fillRect(0, 0, w, h);
    }

    if (img) {
      const mh = portrait ? h * 0.56 : h * 0.86;
      const mw = (mh * img.naturalWidth) / img.naturalHeight;
      const mx = (portrait ? w * 0.5 : w * 0.64) - mw / 2;
      const my = portrait ? h * 0.13 : h * 0.1;
      const at = (q: Pt) => ({ x: mx + q.x * mw, y: my + q.y * mh });

      // jalur fokus kamera: badan → wajah → laptop
      const kFace = ease(seg(p, 0, 0.16));
      const kLap = ease(seg(p, 0.15, 0.27));
      const F0 = at(IMG_BODY);
      const F1 = at(IMG_FACE);
      const F2 = at(IMG_LAPTOP);
      const focus = { x: lerp(lerp(F0.x, F1.x, kFace), F2.x, kLap), y: lerp(lerp(F0.y, F1.y, kFace), F2.y, kLap) };
      const screen = { x: lerp(F0.x, w / 2, Math.max(kFace * 0.4, kLap)), y: lerp(F0.y, h / 2, Math.max(kFace * 0.5, kLap)) };
      const zoom = lerp(1, 1.55, ease(seg(p, 0, 0.17))) * Math.exp(Math.log(14) * easeIn(seg(p, 0.17, 0.3)));
      // orbit: pergeseran lateral + cahaya rim yang menyapu dari kiri ke kanan
      const orbit = seg(p, 0, 0.2);
      const sway = Math.sin(orbit * Math.PI - Math.PI / 2) * w * 0.035 + Math.sin(t * 0.6) * 2;

      g.save();
      g.translate(screen.x, screen.y);
      g.scale(zoom, zoom);
      g.translate(-focus.x + sway / zoom, -focus.y);

      // bayangan lantai
      const fl = g.createRadialGradient(mx + mw / 2, my + mh * 0.985, 0, mx + mw / 2, my + mh * 0.985, mw * 0.7);
      fl.addColorStop(0, "rgba(0,0,0,0.55)");
      fl.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = fl;
      g.fillRect(mx - mw, my + mh * 0.9, mw * 3, mh * 0.2);

      if (rimFor !== img) {
        rim = silhouette(img, "#7fe3f0", 8);
        dark = silhouette(img, "#071114", 0);
        warm = silhouette(img, "#ff9a3c", 6);
        rimFor = img;
      }
      if (rim) {
        const lx = Math.cos(lerp(Math.PI * 1.1, -0.1, orbit)) * 7;
        const s = mw / rim.W;
        g.globalAlpha = 0.55;
        g.drawImage(rim.c, mx - rim.pad * s + lx, my - rim.pad * s - 3, rim.c.width * s, rim.c.height * s);
        g.globalAlpha = 1;
      }
      g.drawImage(img, mx, my, mw, mh);

      // cahaya layar laptop menerangi wajah & membesar jadi portal
      const lap = at(IMG_LAPTOP);
      const glow = 0.25 + 0.15 * Math.sin(t * 2.2) + seg(p, 0.12, 0.28) * 1.4;
      const lg = g.createRadialGradient(lap.x, lap.y, 0, lap.x, lap.y, mw * (0.25 + seg(p, 0.16, 0.3) * 0.6));
      lg.addColorStop(0, `rgba(190,245,255,${Math.min(1, glow * 0.7)})`);
      lg.addColorStop(1, "rgba(120,220,240,0)");
      g.globalCompositeOperation = "lighter";
      g.fillStyle = lg;
      g.fillRect(lap.x - mw, lap.y - mw, mw * 2, mw * 2);
      g.globalCompositeOperation = "source-over";
      g.restore();
    }

    // debu melayang
    g.globalCompositeOperation = "lighter";
    for (const d of dust) {
      const y = (((d.y - t * d.v) % 1) + 1) % 1;
      const x = d.x + Math.sin(t * 0.3 + d.y * 9) * 0.01;
      g.fillStyle = `rgba(200,240,245,${d.a * 0.6})`;
      g.beginPath();
      g.arc(x * w, y * h, d.s, 0, Math.PI * 2);
      g.fill();
    }
    g.globalCompositeOperation = "source-over";
  }

  // ═══ ADEGAN C: SIGNAL (PCB) ═══
  function sceneC(g: CanvasRenderingContext2D, w: number, h: number, p: number, t: number, portrait: boolean, A: Anchors) {
    g.fillStyle = "#03171b";
    g.fillRect(0, 0, w, h);
    const k = easeOut(seg(p, 0.25, 0.44));
    const rise = easeIn(seg(p, 0.48, 0.57));
    const base = Math.min(w, h) / 1000;
    const sc = base * lerp(3.2, portrait ? 0.95 : 1.05, k);
    const offY = lerp(1500, 0, k);
    const cx = portrait ? w * 0.5 : w * 0.36;
    const cy = h * (portrait ? 0.42 : 0.52) + rise * h * 1.1;

    g.save();
    g.translate(cx, cy);
    g.rotate(-0.18 + k * 0.12);
    g.scale(sc, sc);
    g.translate(0, -offY);

    // grid papan halus
    g.strokeStyle = "rgba(90,170,170,0.06)";
    g.lineWidth = 1 / sc;
    for (let gx = -900; gx <= 900; gx += 60) {
      g.beginPath();
      g.moveTo(gx, -700);
      g.lineTo(gx, 2200);
      g.stroke();
    }

    // jalur tembaga
    g.lineCap = "round";
    g.lineJoin = "round";
    for (const tr of traces) {
      g.strokeStyle = "rgba(196,120,62,0.38)";
      g.lineWidth = 5;
      g.beginPath();
      tr.pts.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)));
      g.stroke();
      const e = tr.pts[0];
      g.fillStyle = "rgba(220,150,80,0.55)";
      g.beginPath();
      g.arc(e.x, e.y, 9, 0, Math.PI * 2);
      g.fill();
    }
    // pulsa cahaya
    g.globalCompositeOperation = "lighter";
    for (const pu of pulses) {
      const tr = traces[pu.tr];
      const s = (t * pu.sp + pu.ph * tr.total) % tr.total;
      let i = 1;
      while (i < tr.len.length - 1 && tr.len[i] < s) i++;
      const a = tr.pts[i - 1];
      const b = tr.pts[i];
      const f = (s - tr.len[i - 1]) / Math.max(1, tr.len[i] - tr.len[i - 1]);
      const x = lerp(a.x, b.x, f);
      const y = lerp(a.y, b.y, f);
      const col = pu.warm ? "255,140,70" : "120,235,255";
      const gl = g.createRadialGradient(x, y, 0, x, y, 34);
      gl.addColorStop(0, `rgba(${col},0.95)`);
      gl.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gl;
      g.fillRect(x - 34, y - 34, 68, 68);
    }
    g.globalCompositeOperation = "source-over";

    // ESP32 + sensor muncul saat kamera mundur
    const chipK = easeOut(seg(p, 0.33, 0.42));
    if (chipK > 0) {
      g.globalAlpha = chipK;
      // permukaan air + gelombang ultrasonik
      const wy = 330;
      g.fillStyle = "rgba(40,130,170,0.28)";
      g.beginPath();
      g.moveTo(-420, wy + 200);
      for (let x = -420; x <= 420; x += 20) g.lineTo(x, wy + Math.sin(x * 0.02 + t * 2) * 10);
      g.lineTo(420, wy + 200);
      g.closePath();
      g.fill();
      for (let i = 0; i < 3; i++) {
        const ph = (t * 0.7 + i / 3) % 1;
        g.strokeStyle = `rgba(251,192,45,${(1 - ph) * 0.8})`;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(0, 130, 40 + ph * 190, Math.PI * 0.3, Math.PI * 0.7);
        g.stroke();
      }
      // chip
      g.fillStyle = "#0b1d22";
      g.strokeStyle = "rgba(236,239,220,0.75)";
      g.lineWidth = 4;
      g.beginPath();
      g.roundRect(-120, -120, 240, 240, 14);
      g.fill();
      g.stroke();
      g.strokeStyle = "rgba(236,239,220,0.45)";
      g.lineWidth = 8;
      for (let i = 0; i < 9; i++) {
        const o = -96 + i * 24;
        g.beginPath();
        g.moveTo(o, -120); g.lineTo(o, -146);
        g.moveTo(o, 120); g.lineTo(o, 146);
        g.moveTo(-120, o); g.lineTo(-146, o);
        g.moveTo(120, o); g.lineTo(146, o);
        g.stroke();
      }
      g.fillStyle = "rgba(236,239,220,0.92)";
      g.font = `700 40px ${monoFont}`;
      g.textAlign = "center";
      g.fillText("ESP32", 0, 2);
      g.fillStyle = "#ff6036";
      g.font = `700 28px ${monoFont}`;
      g.fillText("C6", 0, 44);
      g.fillStyle = Math.sin(t * 6) > 0 ? "#ff6036" : "#3a1a12";
      g.beginPath();
      g.arc(88, -88, 9, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
    }
    g.restore();
    // jangkar hotspot: pojok kanan-atas chip (papan 150,-150) -> layar = (cx,cy) + R(θ)·(X,Y)
    const th = -0.18 + k * 0.12;
    const X = 150 * sc;
    const Y = (-150 - offY) * sc;
    A.chip = { x: (cx + X * Math.cos(th) - Y * Math.sin(th)) / w, y: (cy + X * Math.sin(th) + Y * Math.cos(th)) / h, on: chipK > 0.6 && rise < 0.3 };

    // sinar data naik (transisi ke SYSTEM)
    if (rise > 0) {
      const bx = cx;
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, `rgba(160,240,255,${0.9 * rise})`);
      bg.addColorStop(1, "rgba(160,240,255,0)");
      g.globalCompositeOperation = "lighter";
      g.fillStyle = bg;
      g.fillRect(bx - 3 - rise * 30, 0, 6 + rise * 60, h);
      g.globalCompositeOperation = "source-over";
    }
  }

  // ═══ ADEGAN E: SYSTEM (kota wireframe) ═══
  function sceneE(g: CanvasRenderingContext2D, w: number, h: number, p: number, t: number, portrait: boolean, A: Anchors) {
    const over = easeIn(seg(p, 0.72, 0.8)); // overexpose menuju whiteout
    g.fillStyle = "#020c12";
    g.fillRect(0, 0, w, h);
    const sky = g.createRadialGradient(w / 2, h * 0.35, 0, w / 2, h * 0.35, Math.max(w, h) * 0.8);
    sky.addColorStop(0, "rgba(40,120,170,0.25)");
    sky.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);

    const k = seg(p, 0.52, 0.8);
    const cam: Cam = {
      yaw: lerp(-0.85, 0.45, ease(k)) + Math.sin(t * 0.15) * 0.02,
      pitch: lerp(0.95, 0.62, ease(k)),
      dist: lerp(portrait ? 17 : 13, portrait ? 13.5 : 10.5, ease(k)),
      ty: 0.6,
      f: Math.min(w, h) * (portrait ? 1.25 : 1.05),
      cx: portrait ? w * 0.5 : w * 0.6,
      cy: h * (portrait ? 0.44 : 0.56),
    };
    const build = seg(p, 0.53, 0.66);

    // lantai grid
    g.lineWidth = 1;
    for (let i = -7; i <= 7; i++) {
      const a = project(cam, i, 0, -7);
      const b = project(cam, i, 0, 7);
      const c = project(cam, -7, 0, i);
      const d = project(cam, 7, 0, i);
      g.strokeStyle = `rgba(80,190,230,${0.09 + over * 0.3})`;
      g.beginPath();
      g.moveTo(a.x, a.y); g.lineTo(b.x, b.y);
      g.moveTo(c.x, c.y); g.lineTo(d.x, d.y);
      g.stroke();
    }
    drawRiver(g, cam, `rgba(40,150,220,${0.2 + over * 0.4})`, `rgba(120,220,255,${0.5 + over * 0.5})`);

    // gedung: wireframe x-ray, tumbuh dari pusat ke luar
    g.globalCompositeOperation = "lighter";
    const sorted = buildings.slice().sort((a, b) => project(cam, b.x, 0, b.z).z - project(cam, a.x, 0, a.z).z);
    for (const b of sorted) {
      const g2 = clamp((build - b.delay * 0.6) / 0.4);
      if (g2 <= 0) continue;
      const hh = b.h * easeOut(g2);
      const v = box(cam, b, hh);
      const depth = clamp(1 - (v[0].z - 6) / 14, 0.25, 1);
      g.fillStyle = `rgba(60,170,230,${0.05 * depth + over * 0.25})`;
      const hp = hull(v);
      g.beginPath();
      hp.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)));
      g.closePath();
      g.fill();
      g.strokeStyle = b === tower ? `rgba(255,140,90,${0.9})` : `rgba(130,225,255,${0.55 * depth + over})`;
      g.lineWidth = b === tower ? 1.6 : 1;
      g.beginPath();
      for (const [i, j] of EDGES) {
        g.moveTo(v[i].x, v[i].y);
        g.lineTo(v[j].x, v[j].y);
      }
      g.stroke();
      // garis lantai (scanline) — "lapis demi lapis"
      if (g2 < 1) {
        const top = v.slice(4);
        g.strokeStyle = "rgba(255,255,255,0.9)";
        g.beginPath();
        g.moveTo(top[0].x, top[0].y); g.lineTo(top[1].x, top[1].y); g.lineTo(top[3].x, top[3].y); g.lineTo(top[2].x, top[2].y); g.closePath();
        g.stroke();
      }
    }
    // sensor di sepanjang sungai
    for (const [i, s] of sensors.entries()) {
      const q = project(cam, s.x, 0.05, s.z);
      const pulse = 0.5 + 0.5 * Math.sin(t * 3 + i);
      g.fillStyle = `rgba(255,96,54,${0.5 + pulse * 0.5})`;
      g.beginPath();
      g.arc(q.x, q.y, 2.5 + pulse * 2.5, 0, Math.PI * 2);
      g.fill();
    }
    // panel dashboard melayang di atas menara
    const pTop = project(cam, tower.x, tower.h + 0.9, tower.z);
    const panelK = seg(p, 0.6, 0.66);
    if (panelK > 0) {
      const pw = 120 * panelK;
      const ph = 70 * panelK;
      g.strokeStyle = "rgba(255,140,90,0.9)";
      g.fillStyle = "rgba(255,96,54,0.08)";
      g.beginPath();
      g.rect(pTop.x - pw / 2, pTop.y - ph / 2, pw, ph);
      g.fill();
      g.stroke();
      g.strokeStyle = "rgba(255,200,150,0.9)";
      g.beginPath();
      for (let i = 0; i <= 10; i++) {
        const x = pTop.x - pw / 2 + 8 + ((pw - 16) * i) / 10;
        const y = pTop.y + ph * 0.2 - Math.sin(i * 0.9 + t * 2) * ph * 0.22 - i * ph * 0.02;
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
      g.stroke();
    }
    g.globalCompositeOperation = "source-over";

    const twin = sensors[4];
    const qt = project(cam, twin.x, 0.05, twin.z);
    A.dashboard = { x: pTop.x / w, y: pTop.y / h, on: panelK > 0.8 && over < 0.4 };
    A.twin = { x: qt.x / w, y: qt.y / h, on: build > 0.7 && over < 0.4 };
  }

  // ═══ ADEGAN G: IMPACT (kota senja + pull-back) ═══
  function sceneG(g: CanvasRenderingContext2D, w: number, h: number, p: number, t: number, img: HTMLImageElement | null, portrait: boolean) {
    const k = ease(seg(p, 0.8, 1));
    const cam: Cam = {
      yaw: lerp(0.12, 0.3, k),
      pitch: lerp(0.1, 0.2, k),
      dist: lerp(portrait ? 13 : 9.5, portrait ? 21 : 16, k),
      ty: lerp(1.1, 1.7, k),
      f: Math.min(w, h) * (portrait ? 1.3 : 1.1),
      cx: portrait ? w * 0.5 : w * 0.4,
      cy: h * (portrait ? 0.5 : 0.52),
    };
    // kamera menghadap +z: cakrawala = titik jauh di +z
    const horizon = clamp(project(cam, 0, 0, 80).y, h * 0.18, h * 0.8);
    const sky = g.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, "#0f2a34");
    sky.addColorStop(0.45, "#6b3a3a");
    sky.addColorStop(0.8, "#e0653a");
    sky.addColorStop(1, "#ffb15c");
    g.fillStyle = sky;
    g.fillRect(0, 0, w, horizon + 2);
    const ground = g.createLinearGradient(0, horizon, 0, h);
    ground.addColorStop(0, "#3a2219");
    ground.addColorStop(1, "#0a0d0e");
    g.fillStyle = ground;
    g.fillRect(0, horizon, w, h - horizon);
    // matahari
    const sx = portrait ? w * 0.5 : w * 0.66;
    const sun = g.createRadialGradient(sx, horizon, 0, sx, horizon, Math.max(w, h) * 0.55);
    sun.addColorStop(0, "rgba(255,230,170,1)");
    sun.addColorStop(0.06, "rgba(255,200,120,0.9)");
    sun.addColorStop(0.3, "rgba(255,120,60,0.25)");
    sun.addColorStop(1, "rgba(255,120,60,0)");
    g.fillStyle = sun;
    g.fillRect(0, 0, w, h);

    const rv = g.createLinearGradient(0, horizon, 0, h);
    rv.addColorStop(0, "rgba(255,190,110,0.9)");
    rv.addColorStop(1, "rgba(120,60,40,0.4)");
    drawRiver(g, cam, rv, "rgba(255,200,140,0.5)");

    const sorted = buildings.slice().sort((a, b) => project(cam, b.x, 0, b.z).z - project(cam, a.x, 0, a.z).z);
    let roof: { x: number; y: number; z: number } | null = null;
    let roofScale = 0;
    for (const b of sorted) {
      const v = box(cam, b, b.h);
      if (v.every((q) => q.z < 0.2)) continue;
      const hp = hull(v);
      g.fillStyle = "#0d1416";
      g.beginPath();
      hp.forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)));
      g.closePath();
      g.fill();
      // tepi atap disinari matahari
      g.strokeStyle = "rgba(255,150,80,0.45)";
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(v[4].x, v[4].y); g.lineTo(v[5].x, v[5].y); g.lineTo(v[7].x, v[7].y);
      g.stroke();
      // jendela menyala
      if (b.h > 1.2) {
        g.fillStyle = "rgba(255,200,120,0.5)";
        for (let i = 1; i < 5; i++) {
          const q = project(cam, b.x, (b.h * i) / 5, b.z + b.d / 2);
          g.fillRect(q.x - 1, q.y, 2, 2);
        }
      }
      if (b === rooftop) {
        roof = project(cam, b.x, b.h, b.z);
        roofScale = cam.f / roof.z;
      }
    }
    for (const [i, s] of sensors.entries()) {
      const q = project(cam, s.x, 0.05, s.z);
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.4 + i);
      const gl = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, 10 + pulse * 8);
      gl.addColorStop(0, "rgba(255,230,160,0.95)");
      gl.addColorStop(1, "rgba(255,120,60,0)");
      g.fillStyle = gl;
      g.fillRect(q.x - 20, q.y - 20, 40, 40);
    }
    // maskot berdiri di atap, siluet dengan rim hangat
    if (img && roof && dark && warm) {
      const mh = roofScale * 0.95;
      const mw = (mh * img.naturalWidth) / img.naturalHeight;
      const x = roof.x - mw / 2;
      const y = roof.y - mh * 0.985;
      const s = mw / dark.W;
      g.drawImage(img, x, y, mw, mh);
      g.globalAlpha = 0.72;
      g.drawImage(dark.c, x - dark.pad * s, y - dark.pad * s, dark.c.width * s, dark.c.height * s);
      g.globalAlpha = 0.6;
      g.globalCompositeOperation = "lighter";
      const ws = mw / warm.W;
      g.drawImage(warm.c, x - warm.pad * ws + 2, y - warm.pad * ws - 1, warm.c.width * ws, warm.c.height * ws);
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 1;
    }
    // haze senja
    const hz = g.createLinearGradient(0, horizon - h * 0.15, 0, horizon + h * 0.1);
    hz.addColorStop(0, "rgba(255,150,90,0)");
    hz.addColorStop(0.5, "rgba(255,150,90,0.18)");
    hz.addColorStop(1, "rgba(255,150,90,0)");
    g.fillStyle = hz;
    g.fillRect(0, 0, w, h);
  }

  const anchors: Anchors = { chip: { x: 0.5, y: 0.5, on: false }, dashboard: { x: 0.6, y: 0.4, on: false }, twin: { x: 0.4, y: 0.6, on: false } };

  return {
    draw(g: CanvasRenderingContext2D, w: number, h: number, p: number, t: number, img: HTMLImageElement | null): Anchors {
      const portrait = h > w * 1.05;
      anchors.chip.on = anchors.dashboard.on = anchors.twin.on = false;

      const wA = 1 - seg(p, 0.3, 0.31);
      const wC = seg(p, 0.24, 0.25) * (1 - seg(p, 0.555, 0.57));
      const wE = seg(p, 0.54, 0.57) * (1 - seg(p, 0.8, 0.805));
      const wG = seg(p, 0.8, 0.805);

      if (wA > 0) sceneA(g, w, h, p, t, img, portrait);
      // portal: adegan PCB muncul di dalam lingkaran yang mengembang dari layar laptop
      if (wC > 0) {
        const portal = seg(p, 0.245, 0.3);
        if (wA > 0 && portal < 1) {
          const R = easeIn(portal) * Math.hypot(w, h) * 0.75;
          g.save();
          g.beginPath();
          g.arc(w / 2, h / 2, Math.max(0.1, R), 0, Math.PI * 2);
          g.clip();
          sceneC(g, w, h, p, t, portrait, anchors);
          // isi portal: cahaya layar yang memudar memperlihatkan jalur sirkuit
          const pg = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(1, R));
          pg.addColorStop(0, `rgba(235,252,255,${0.95 * (1 - portal)})`);
          pg.addColorStop(0.7, `rgba(140,230,250,${0.55 * (1 - portal)})`);
          pg.addColorStop(1, `rgba(140,230,250,${0.15 * (1 - portal)})`);
          g.fillStyle = pg;
          g.fillRect(0, 0, w, h);
          g.restore();
          g.strokeStyle = `rgba(190,245,255,${1 - portal})`;
          g.lineWidth = 3 + portal * 10;
          g.beginPath();
          g.arc(w / 2, h / 2, Math.max(0.1, R), 0, Math.PI * 2);
          g.stroke();
        } else {
          g.globalAlpha = p > 0.5 ? wC : 1;
          sceneC(g, w, h, p, t, portrait, anchors);
          g.globalAlpha = 1;
        }
      }
      if (wE > 0) {
        g.globalAlpha = wE;
        sceneE(g, w, h, p, t, portrait, anchors);
        g.globalAlpha = 1;
      }
      if (wG > 0) sceneG(g, w, h, p, t, img, portrait);

      // whiteout flash di sambungan SYSTEM → IMPACT
      const flash = seg(p, 0.765, 0.8) * (1 - seg(p, 0.8, 0.86));
      if (flash > 0) {
        g.fillStyle = `rgba(255,252,245,${ease(flash)})`;
        g.fillRect(0, 0, w, h);
      }
      return anchors;
    },
  };
}
