"use client";
import { useEffect, useRef } from "react";
import { isStaticMode } from "@/lib/media";
import { THEME_EVENT } from "@/lib/theme";

/**
 * Wordmark hero dari partikel (canvas 2D).
 *  - diam: teks dirender tajam (fillText), jadi tetap rapi & ringan;
 *  - ganti kata: huruf pecah jadi partikel, terlempar abstrak, lalu menyusun diri jadi kata baru;
 *  - intro: partikel acak berkumpul jadi nama;
 *  - kursor: huruf terurai di sekitar kursor dan kembali saat kursor pergi.
 * Canvas menutupi seluruh hero supaya partikel bebas terbang ke luar kotak teks.
 */

const WIDTH_EM = 2.52; // lebar "SAMID" Archivo wdth 62 dalam em (diukur di browser)
const SCALE_Y_DESKTOP = 1.12;
const SCALE_Y_MOBILE = 1.5; // layar tegak: huruf lebih jangkung supaya tetap terbaca di belakang karakter
const NB = 7; // jumlah pita warna (batch fillStyle)
const DUR = 1.85;

type Pts = { x: Float32Array; y: Float32Array; b: Uint8Array; n: number };
type Box = { x: number; y: number; w: number; h: number };

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

function hexToRgb(h: string) {
    const s = h.trim().replace("#", "");
    const v = parseInt(s.length === 3 ? s.replace(/./g, "$&$&") : s, 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

/** tekstur tinta cetak (Paper): bintik kertas yang "tidak kena tinta" + sedikit tinta pekat. Dibuat sekali. */
let grainTile: HTMLCanvasElement | null = null;
function grain() {
    if (grainTile) return grainTile;
    const c = document.createElement("canvas");
    c.width = c.height = 180;
    const g = c.getContext("2d")!;
    const img = g.createImageData(180, 180);
    for (let i = 0; i < img.data.length; i += 4) {
        const r = Math.random();
        if (r < 0.07) {
            img.data.set([243, 239, 223, 40 + Math.random() * 70], i);
        } else if (r > 0.975) {
            img.data.set([40, 80, 82, 30 + Math.random() * 30], i);
        }
    }
    g.putImageData(img, 0, 0);
    grainTile = c;
    return c;
}

class Engine {
    cvs: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
    W = 0;
    H = 0;
    dpr = 1;
    fs = 0;
    sqx = 1;
    scaleY = 1.12;
    step = 6;
    family = "Archivo";
    box: Box = { x: 0, y: 0, w: 0, h: 0 };
    word: string;
    cache = new Map<string, Pts>();
    colors: string[] = [];
    grad: CanvasGradient | null = null;
    grainPat: CanvasPattern | null = null;
    // partikel animasi
    n = 0;
    sx = new Float32Array(0);
    sy = new Float32Array(0);
    ex = new Float32Array(0);
    ey = new Float32Array(0);
    tx = new Float32Array(0);
    ty = new Float32Array(0);
    dl = new Float32Array(0);
    cu = new Float32Array(0);
    bk = new Uint8Array(0);
    spark = new Uint8Array(0);
    t0 = 0;
    burst = true;
    mode: "rest" | "anim" | "hover" = "rest";
    raf = 0;
    // hover
    mx = -1e4;
    my = -1e4;
    hoverPts: Pts | null = null;
    ox = new Float32Array(0);
    oy = new Float32Array(0);
    hr = new Float32Array(0); // kekuatan acak per partikel
    ha = new Float32Array(0); // sudut acak per partikel
    onBox?: (b: Box) => void;
    isStatic: boolean;

    constructor(cvs: HTMLCanvasElement, word: string, isStatic: boolean) {
        this.cvs = cvs;
        this.ctx = cvs.getContext("2d")!;
        this.word = word;
        this.isStatic = isStatic;
        const fam = getComputedStyle(document.documentElement).getPropertyValue("--font-archivo").trim();
        if (fam) this.family = fam;
    }

    font() {
        const c = this.ctx as CanvasRenderingContext2D & { fontStretch?: string };
        c.font = `900 ${this.fs}px ${this.family}`;
        if ("fontStretch" in c) c.fontStretch = "extra-condensed";
    }

    layout() {
        this.settle();
        const r = this.cvs.parentElement!.getBoundingClientRect();
        this.W = r.width;
        this.H = r.height;
        this.dpr = Math.min(window.devicePixelRatio || 1, 1.75);
        this.cvs.width = Math.round(this.W * this.dpr);
        this.cvs.height = Math.round(this.H * this.dpr);
        const md = this.W >= 768;
        this.scaleY = this.W > this.H ? SCALE_Y_DESKTOP : SCALE_Y_MOBILE;
        this.fs = Math.min(this.W * 0.35, this.H * 0.62);
        this.font();
        const m = this.ctx.measureText("SAMID");
        const want = WIDTH_EM * this.fs;
        // canvas tanpa dukungan font-stretch -> peras horizontal ke proporsi yang sama
        this.sqx = m.width > want * 1.04 ? want / m.width : 1;
        const capH = m.actualBoundingBoxAscent * this.scaleY;
        const w = m.width * this.sqx;
        this.box = { x: (this.W - w) / 2, y: this.H * (md ? 0.225 : 0.25), w, h: capH };
        this.step = Math.max(3, Math.min(8, Math.round(this.fs / 72)));
        const css = getComputedStyle(document.documentElement);
        const a = hexToRgb(css.getPropertyValue("--word-a") || "#3a8590");
        const b = hexToRgb(css.getPropertyValue("--word-b") || "#2b6c76");
        const c = hexToRgb(css.getPropertyValue("--word-c") || "#235a64");
        this.colors = Array.from({ length: NB }, (_, i) => {
            const t = i / (NB - 1);
            const v = t < 0.55 ? mix(a, b, t / 0.55) : mix(b, c, (t - 0.55) / 0.45);
            return `rgb(${v[0]},${v[1]},${v[2]})`;
        });
        const g = this.ctx.createLinearGradient(0, this.box.y, 0, this.box.y + this.box.h);
        g.addColorStop(0, `rgb(${a.join(",")})`);
        g.addColorStop(0.55, `rgb(${b.join(",")})`);
        g.addColorStop(1, `rgb(${c.join(",")})`);
        this.grad = g;
        this.grainPat = css.getPropertyValue("--word-grain").trim() === "1" ? this.ctx.createPattern(grain(), "repeat") : null;
        this.cache.clear();
        this.hoverPts = null;
        this.onBox?.(this.box);
    }

    drawText(ctx: CanvasRenderingContext2D, word: string, style: string | CanvasGradient) {
        const m = ctx.measureText(word);
        ctx.save();
        ctx.translate(this.W / 2, this.box.y + this.box.h);
        ctx.scale(this.sqx, this.scaleY);
        ctx.fillStyle = style;
        ctx.textBaseline = "alphabetic";
        ctx.fillText(word, -m.width / 2, 0);
        ctx.restore();
        // tinta: bintik hanya di atas huruf (source-atop), tidak menyentuh latar
        if (this.grainPat && typeof style !== "string") {
            ctx.save();
            ctx.globalCompositeOperation = "source-atop";
            ctx.fillStyle = this.grainPat;
            ctx.fillRect(this.box.x - 20, this.box.y - 20, this.box.w + 40, this.box.h + 40);
            ctx.restore();
        }
    }

    sample(word: string): Pts {
        const hit = this.cache.get(word);
        if (hit) return hit;
        const off = document.createElement("canvas");
        const pad = 20;
        const bw = Math.ceil(this.box.w + pad * 2);
        const bh = Math.ceil(this.box.h + pad * 2);
        off.width = bw;
        off.height = bh;
        const o = off.getContext("2d", { willReadFrequently: true })!;
        const c = o as CanvasRenderingContext2D & { fontStretch?: string };
        c.font = `900 ${this.fs}px ${this.family}`;
        if ("fontStretch" in c) c.fontStretch = "extra-condensed";
        const m = o.measureText(word);
        o.save();
        o.translate(bw / 2, pad + this.box.h);
        o.scale(this.sqx, this.scaleY);
        o.fillText(word, -m.width / 2, 0);
        o.restore();
        const data = o.getImageData(0, 0, bw, bh).data;
        const xs: number[] = [];
        const ys: number[] = [];
        const bs: number[] = [];
        const s = this.step;
        for (let y = 0; y < bh; y += s)
            for (let x = 0; x < bw; x += s) {
                if (data[(y * bw + x) * 4 + 3] > 140) {
                    const gx = x - pad + (this.W - bw + pad * 2) / 2;
                    const gy = y - pad + this.box.y;
                    xs.push(gx);
                    ys.push(gy);
                    bs.push(Math.max(0, Math.min(NB - 1, Math.floor(((gy - this.box.y) / this.box.h) * NB))));
                }
            }
        const p = { x: Float32Array.from(xs), y: Float32Array.from(ys), b: Uint8Array.from(bs), n: xs.length };
        this.cache.set(word, p);
        return p;
    }

    clear() {
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        this.ctx.clearRect(0, 0, this.W, this.H);
        this.font();
    }

    rest() {
        this.clear();
        if (this.grad) this.drawText(this.ctx, this.word, this.grad);
    }

    /** from: titik awal (null = acak, untuk intro) */
    morph(next: string, fromWord: string | null) {
        if (this.isStatic) {
            this.word = next;
            this.mode = "rest";
            this.rest();
            return;
        }
        const to = this.sample(next);
        let from: Pts;
        if (fromWord) from = this.sample(fromWord);
        else {
            // intro: partikel tersebar di seluruh hero
            const n = to.n;
            from = { x: new Float32Array(n), y: new Float32Array(n), b: new Uint8Array(n), n };
            for (let i = 0; i < n; i++) {
                const a = Math.random() * Math.PI * 2;
                const r = (0.35 + Math.random() * 0.75) * Math.max(this.W, this.H) * 0.6;
                from.x[i] = this.W / 2 + Math.cos(a) * r;
                from.y[i] = this.box.y + this.box.h / 2 + Math.sin(a) * r * 0.7;
                from.b[i] = to.b[i];
            }
        }
        const n = Math.max(from.n, to.n);
        this.n = n;
        this.sx = new Float32Array(n);
        this.sy = new Float32Array(n);
        this.ex = new Float32Array(n);
        this.ey = new Float32Array(n);
        this.tx = new Float32Array(n);
        this.ty = new Float32Array(n);
        this.dl = new Float32Array(n);
        this.cu = new Float32Array(n);
        this.bk = new Uint8Array(n);
        this.spark = new Uint8Array(n);
        // target diacak: tiap partikel mencari tempat baru di kata berikutnya
        const perm = Array.from({ length: n }, (_, i) => i % to.n);
        for (let i = n - 1; i > 0; i--) {
            const j = (Math.random() * (i + 1)) | 0;
            [perm[i], perm[j]] = [perm[j], perm[i]];
        }
        const cx = this.W / 2;
        const cy = this.box.y + this.box.h / 2;
        const k = this.fs / 560;
        for (let i = 0; i < n; i++) {
            const f = i % from.n;
            const sx = from.x[f];
            const sy = from.y[f];
            this.sx[i] = sx;
            this.sy[i] = sy;
            const a = Math.atan2(sy - cy, sx - cx) + (Math.random() - 0.5) * 1.6;
            const d = (50 + Math.random() * 230) * k;
            this.ex[i] = sx + Math.cos(a) * d;
            this.ey[i] = sy + Math.sin(a) * d * 0.75 - Math.random() * 50 * k;
            const t = perm[i];
            this.tx[i] = to.x[t];
            this.ty[i] = to.y[t];
            this.bk[i] = to.b[t];
            this.dl[i] = ((sx - this.box.x) / Math.max(1, this.box.w)) * 0.32 + Math.random() * 0.16;
            this.cu[i] = (Math.random() - 0.5) * 160 * k;
            this.spark[i] = Math.random() < 0.08 ? (Math.random() < 0.5 ? 1 : 2) : 0;
        }
        this.burst = !!fromWord;
        this.word = next;
        this.t0 = performance.now();
        this.mode = "anim";
        this.loop();
    }

    loop = () => {
        cancelAnimationFrame(this.raf);
        this.raf = requestAnimationFrame(this.frame);
    };

    frame = (now: number) => {
        this.raf = 0;
        if (this.mode === "anim") this.drawAnim((now - this.t0) / 1000);
        else if (this.mode === "hover" && !this.drawHover()) return;
        if (!this.raf && this.mode !== "rest") this.loop();
    };

    drawAnim(t: number) {
        const ctx = this.ctx;
        this.clear();
        const span = DUR - 0.5;
        const base = this.step * 0.86;
        const split = this.burst ? 0.36 : 0;
        // posisi & ukuran dihitung sekali, lalu digambar per pita warna (fillStyle minim)
        const n = this.n;
        const px = new Float32Array(n);
        const py = new Float32Array(n);
        const ps = new Float32Array(n);
        const pc = new Uint8Array(n);
        for (let i = 0; i < n; i++) {
            const p = Math.max(0, Math.min(1, (t - this.dl[i]) / span));
            let x: number;
            let y: number;
            if (p < split) {
                const e = easeOutCubic(p / split);
                x = this.sx[i] + (this.ex[i] - this.sx[i]) * e;
                y = this.sy[i] + (this.ey[i] - this.sy[i]) * e;
            } else {
                const q = split ? (p - split) / (1 - split) : p;
                const e = easeInOutCubic(q);
                const ax = split ? this.ex[i] : this.sx[i];
                const ay = split ? this.ey[i] : this.sy[i];
                const dx = this.tx[i] - ax;
                const dy = this.ty[i] - ay;
                const len = Math.hypot(dx, dy) || 1;
                const bend = Math.sin(q * Math.PI) * this.cu[i];
                x = ax + dx * e + (-dy / len) * bend;
                y = ay + dy * e + (dx / len) * bend;
            }
            const fly = Math.sin(p * Math.PI);
            px[i] = x;
            py[i] = y;
            ps[i] = base * (1 - 0.55 * fly) + (this.spark[i] ? fly * 1.5 : 0);
            pc[i] = this.spark[i] && fly > 0.25 ? NB + this.spark[i] - 1 : this.bk[i];
        }
        const end = t - DUR;
        const fade = Math.max(0, Math.min(1, end / 0.3));
        ctx.globalAlpha = 1 - fade;
        const pal = [...this.colors, "#ff6035", "#f2efda"];
        for (let c = 0; c < pal.length; c++) {
            ctx.fillStyle = pal[c];
            ctx.beginPath();
            for (let i = 0; i < n; i++) if (pc[i] === c) ctx.rect(px[i], py[i], ps[i], ps[i]);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
        if (fade > 0 && this.grad) {
            ctx.globalAlpha = fade;
            this.drawText(ctx, this.word, this.grad);
            ctx.globalAlpha = 1;
        }
        if (fade >= 1) {
            this.mode = "rest";
            this.rest();
            this.checkHover();
        }
    }

    // ── kursor: huruf terurai di sekitar kursor ──
    setPointer(x: number, y: number) {
        this.mx = x;
        this.my = y;
        if (this.isStatic) return;
        if (this.mode === "hover" && !this.raf) this.loop();
        this.checkHover();
    }
    // Scroll atau perubahan layout membatalkan animasi dan menyisakan teks akhir.
    settle() {
        this.mx = this.my = -1e4;
        if (this.mode === "rest") return;
        cancelAnimationFrame(this.raf);
        this.raf = 0;
        this.mode = "rest";
        this.ox.fill(0);
        this.oy.fill(0);
        this.rest();
    }
    checkHover() {
        if (this.mode !== "rest") return;
        const R = this.fs * 0.32;
        const b = this.box;
        if (this.mx > b.x - R && this.mx < b.x + b.w + R && this.my > b.y - R && this.my < b.y + b.h + R) {
            this.hoverPts = this.sample(this.word);
            const n = this.hoverPts.n;
            if (this.ox.length !== n) {
                this.ox = new Float32Array(n);
                this.oy = new Float32Array(n);
                this.hr = Float32Array.from({ length: n }, () => 0.35 + Math.random() * 1.1);
                this.ha = Float32Array.from({ length: n }, () => (Math.random() - 0.5) * 1.8);
            }
            this.mode = "hover";
            this.loop();
        }
    }
    drawHover() {
        const P = this.hoverPts;
        if (!P || !this.grad) return false;
        const ctx = this.ctx;
        const R = this.fs * 0.26;
        const b = this.box;
        const inside = this.mx > b.x - R && this.mx < b.x + b.w + R && this.my > b.y - R && this.my < b.y + b.h + R;
        let maxStep = 0;
        for (let i = 0; i < P.n; i++) {
            const dx = P.x[i] - this.mx;
            const dy = P.y[i] - this.my;
            let wx = 0;
            let wy = 0;
            if (inside && dx * dx + dy * dy < R * R) {
                const d = Math.sqrt(dx * dx + dy * dy);
                // tersibak seperti debu: arah & jarak diacak per partikel, bukan sinar radial rapi
                const f = (1 - d / R) ** 1.6 * R * 0.5 * this.hr[i];
                const a = Math.atan2(dy, dx) + this.ha[i];
                wx = Math.cos(a) * f;
                wy = Math.sin(a) * f - f * 0.25;
            }
            const sx = (wx - this.ox[i]) * 0.16;
            const sy = (wy - this.oy[i]) * 0.16;
            this.ox[i] += sx;
            this.oy[i] += sy;
            maxStep = Math.max(maxStep, Math.abs(sx), Math.abs(sy));
        }
        this.clear();
        this.drawText(ctx, this.word, this.grad);
        // lubangi teks di sekitar kursor, lalu gambar partikelnya yang tergeser
        ctx.save();
        ctx.globalCompositeOperation = "destination-out";
        ctx.beginPath();
        for (let i = 0; i < P.n; i++) {
            if (Math.abs(this.ox[i]) + Math.abs(this.oy[i]) < 0.6) continue;
            ctx.rect(P.x[i] - 0.5, P.y[i] - 0.5, this.step + 1, this.step + 1);
        }
        ctx.fill();
        ctx.restore();
        const s = this.step * 0.86;
        for (let c = 0; c < NB; c++) {
            ctx.fillStyle = this.colors[c];
            ctx.beginPath();
            for (let i = 0; i < P.n; i++) {
                if (P.b[i] !== c || Math.abs(this.ox[i]) + Math.abs(this.oy[i]) < 0.6) continue;
                ctx.rect(P.x[i] + this.ox[i], P.y[i] + this.oy[i], s, s);
            }
            ctx.fill();
        }
        // Pertahankan frame terakhir saat kursor diam, lanjutkan saat pointer bergerak.
        if (maxStep > 0.08) return true;
        if (!inside) this.settle();
        return false;
    }

    destroy() {
        cancelAnimationFrame(this.raf);
    }
}

export default function ParticleName({
    word,
    onBox,
}: {
    word: string;
    /** posisi kotak teks (px, relatif hero) untuk area klik */
    onBox: (b: Box) => void;
}) {
    const cvs = useRef<HTMLCanvasElement>(null);
    const eng = useRef<Engine | null>(null);
    const shown = useRef(word);
    const onBoxRef = useRef(onBox);
    onBoxRef.current = onBox;

    useEffect(() => {
        const c = cvs.current;
        if (!c) return;
        let alive = true;
        const isStatic = isStaticMode();
        const e = new Engine(c, word, isStatic);
        e.onBox = (b) => onBoxRef.current(b);
        const start = async () => {
            try {
                await document.fonts.load(`900 100px ${e.family}`);
            } catch {}
            if (!alive) return;
            eng.current = e;
            e.layout();
            // Buka halaman: nama langsung tampil diam. Animasi partikel hanya saat nama diklik
            // (intro partikel memakan GPU/CPU tepat saat halaman sedang memuat video & aset lain).
            e.rest();
        };
        start();
        let rt: ReturnType<typeof setTimeout>;
        const onResize = () => {
            clearTimeout(rt);
            rt = setTimeout(() => {
                if (!eng.current) return;
                e.layout();
                if (e.mode !== "anim") e.rest();
            }, 120);
        };
        const onTheme = () => {
            if (!eng.current) return;
            requestAnimationFrame(() => {
                e.layout();
                if (e.mode !== "anim") e.rest();
            });
        };
        const hero = c.closest("section");
        let lastScroll = -Infinity;
        const onMove = (ev: PointerEvent) => {
            if (!eng.current || ev.pointerType !== "mouse" || performance.now() - lastScroll < 140) return;
            const r = c.getBoundingClientRect();
            e.setPointer(ev.clientX - r.left, ev.clientY - r.top);
        };
        const onLeave = () => e.setPointer(-1e4, -1e4);
        window.addEventListener("resize", onResize);
        window.addEventListener(THEME_EVENT, onTheme);
        const onScroll = () => {
            lastScroll = performance.now();
            e.settle();
        };
        hero?.addEventListener("pointermove", onMove, { passive: true });
        hero?.addEventListener("pointerleave", onLeave);
        window.addEventListener("scroll", onScroll, { passive: true });
        return () => {
            alive = false;
            clearTimeout(rt);
            window.removeEventListener("resize", onResize);
            window.removeEventListener(THEME_EVENT, onTheme);
            hero?.removeEventListener("pointermove", onMove);
            hero?.removeEventListener("pointerleave", onLeave);
            window.removeEventListener("scroll", onScroll);
            e.destroy();
            eng.current = null;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        const e = eng.current;
        if (!e || shown.current === word) return;
        const from = e.word;
        shown.current = word;
        e.morph(word, from);
    }, [word]);

    return <canvas ref={cvs} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />;
}
