/**
 * Tekstur kanvas untuk lanyard 3D: dua sisi kartu ID, pita anyaman "ID: SAMID", lipatan jahitan, dan foil.
 * Digambar di klien dari font halaman (next/font) dan foto Samid asli. Tanpa aset baru.
 */
import { BADGE_NAME, BADGE_PHOTO, type BadgeSide, EXPERIENCE } from "@/content/experience";

export type Fonts = { display: string; sans: string; hand: string };

/** ukuran kanvas kartu (rasio = rasio bidang kartu di 3D) */
export const CARD_PX = { w: 600, h: 920 } as const;
/** posisi foil hologram di kanvas kartu (px) */
export const FOIL_PX = { x: 439, y: 793, w: 116, h: 100 } as const;

const INK = "#071b21";
const ORANGE_INK = "#ff5526";

function fontsFromPage(): Fonts {
    const cs = getComputedStyle(document.documentElement);
    const v = (name: string, fb: string) => cs.getPropertyValue(name).trim() || fb;
    return {
        display: v("--font-archivo", '"Arial Narrow", sans-serif'),
        sans: v("--font-jakarta", "system-ui, sans-serif"),
        hand: v("--font-caveat", "cursive"),
    };
}

export async function loadFonts(): Promise<Fonts> {
    const f = fontsFromPage();
    try {
        await Promise.all([
            document.fonts.load(`condensed 900 80px ${f.display}`),
            document.fonts.load(`700 32px ${f.sans}`),
            document.fonts.load(`800 32px ${f.sans}`),
            document.fonts.load(`600 60px ${f.hand}`),
        ]);
    } catch {}
    return f;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`gagal memuat ${src}`));
        img.src = src;
    });
}

function canvas(w: number, h: number) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("canvas 2d tidak tersedia");
    return { c, ctx };
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

/** pseudo-random deterministik: barcode sama di setiap render (dekoratif, bukan nomor identitas) */
function rand(seed: number) {
    let s = seed;
    return () => {
        s = (s * 16807) % 2147483647;
        return s / 2147483647;
    };
}

function barcode(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number) {
    const r = rand(seed);
    let cx = x;
    ctx.fillStyle = INK;
    while (cx < x + w) {
        const bw = 3 + Math.floor(r() * 4) * 2;
        ctx.fillRect(cx, y, Math.min(bw, x + w - cx), h);
        cx += bw + 3 + Math.floor(r() * 3) * 2;
    }
}

/** Muka kartu ID memakai foto dan peran yang sama dengan poster HTML. */
export function drawCardFace(side: BadgeSide, img: HTMLImageElement | null, f: Fonts): HTMLCanvasElement {
    const { w: W, h: H } = CARD_PX;
    const { c, ctx } = canvas(W, H);
    const entry = EXPERIENCE.find((e) => e.side === side)!;

    // kertas gading + sudut membulat (di luar sudut = transparan, dipotong alphaTest)
    rr(ctx, 0, 0, W, H, 30);
    ctx.save();
    ctx.clip();
    const paper = ctx.createLinearGradient(0, 0, W * 0.3, H);
    paper.addColorStop(0, "#fff4e1");
    paper.addColorStop(1, "#e9d9bf");
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, W, H);
    // serat kertas tipis
    const r = rand(side === "magang" ? 7 : 11);
    ctx.globalAlpha = 0.09;
    ctx.fillStyle = "#6b5a30";
    for (let i = 0; i < 18000; i++) ctx.fillRect(r() * W, r() * H, 1 + r() * 2, 1);
    ctx.globalAlpha = 1;

    // jendela foto
    const px = 36;
    const py = 24;
    const pw = W - 72;
    const ph = 445;
    rr(ctx, px, py, pw, ph, 22);
    ctx.save();
    ctx.clip();
    const bg = ctx.createRadialGradient(W / 2, py + ph * 0.35, 20, W / 2, py + ph * 0.4, pw * 0.75);
    bg.addColorStop(0, "#2f7f88");
    bg.addColorStop(0.55, "#1d5a63");
    bg.addColorStop(1, "#143e46");
    ctx.fillStyle = bg;
    ctx.fillRect(px, py, pw, ph);
    if (img) {
        const s = Math.max(pw / img.naturalWidth, ph / img.naturalHeight) * (side === "magang" ? 1.03 : 0.88);
        const dw = img.naturalWidth * s;
        const dh = img.naturalHeight * s;
        const dy = side === "magang" ? py - 29 : py + 6;
        ctx.filter = "contrast(1.13) saturate(1.15)";
        ctx.drawImage(img, px + (pw - dw) / 2, dy, dw, dh);
    }
    ctx.restore();

    // nama (display condensed)
    ctx.fillStyle = INK;
    ctx.textBaseline = "alphabetic";
    ctx.font = `condensed 900 109px ${f.display}`;
    ctx.fillText(BADGE_NAME[0].toUpperCase(), 38, 560);
    ctx.fillText(BADGE_NAME[1].toUpperCase(), 38, 646);

    // peran
    ctx.font = `800 46px ${f.sans}`;
    ctx.fillText(entry.role, 42, 707);
    const rw = ctx.measureText(entry.role).width;
    ctx.fillStyle = ORANGE_INK;
    ctx.font = `800 56px ${f.sans}`;
    ctx.fillText("*", 52 + rw, 711);
    if (entry.note) {
        ctx.fillStyle = "#3b5359";
        ctx.font = `700 22px ${f.sans}`;
        ctx.fillText(entry.note, 42, 740);
    }

    // barcode dekoratif
    barcode(ctx, 42, entry.note ? 754 : 732, 495, entry.note ? 40 : 57, side === "magang" ? 1337 : 4242);

    // tanda tangan
    ctx.save();
    ctx.translate(64, 879);
    ctx.rotate(-0.12);
    ctx.fillStyle = "#1c2a31";
    ctx.font = `600 82px ${f.hand}`;
    ctx.fillText("Samid", 0, 0);
    ctx.strokeStyle = "#1c2a31";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-6, 14);
    ctx.bezierCurveTo(72, 2, 170, 1, 231, -9);
    ctx.stroke();
    ctx.restore();

    // dasar foil (mesh hologram menimpa di 3D)
    rr(ctx, FOIL_PX.x, FOIL_PX.y, FOIL_PX.w, FOIL_PX.h, 12);
    ctx.fillStyle = "#cfd3d1";
    ctx.fill();

    ctx.restore();
    return c;
}

/** warna dasar pita: oranye bakar (satin poliester), bayangan & cahaya dihitung per-vertex di 3D */
const STRAP = "#f36420";

/** rusuk tenun melintang + serat diagonal halus + tepi selvage (dipakai pita & lipatan) */
function weave(ctx: CanvasRenderingContext2D, W: number, H: number) {
    const noise = rand(36);
    for (let y = 0; y < H; y += 10) {
        for (let x = (y % 20 ? 0 : -6); x < W; x += 12) {
            ctx.fillStyle = `rgba(98,24,4,${0.2 + noise() * 0.26})`;
            ctx.fillRect(x, y, 9, 5);
            ctx.fillStyle = `rgba(255,227,163,${0.14 + noise() * 0.2})`;
            ctx.fillRect(x + 2, y + 5, 9, 3);
        }
    }
    ctx.globalAlpha = 0.07;
    ctx.strokeStyle = "#5a1806";
    ctx.lineWidth = 1.5;
    for (let y = -W; y < H + W; y += 6) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y + W * 0.35);
        ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const edge = ctx.createLinearGradient(0, 0, W, 0);
    edge.addColorStop(0, "rgba(70,18,4,.55)");
    edge.addColorStop(0.035, "rgba(70,18,4,.12)");
    edge.addColorStop(0.07, "rgba(70,18,4,0)");
    edge.addColorStop(0.93, "rgba(70,18,4,0)");
    edge.addColorStop(0.965, "rgba(70,18,4,.12)");
    edge.addColorStop(1, "rgba(70,18,4,.55)");
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,200,170,.18)";
    ctx.fillRect(10, 0, 2, H);
    ctx.fillRect(W - 12, 0, 2, H);
}

/** Pita satin oranye: unit ulang 256 x 1024 (lebar x panjang), teks "ID: SAMID" hitam tebal mengikuti arah pita. */
export function drawStrap(f: Fonts): HTMLCanvasElement {
    const W = 256;
    const H = 1024;
    const { c, ctx } = canvas(W, H);
    ctx.fillStyle = STRAP;
    ctx.fillRect(0, 0, W, H);
    weave(ctx, W, H);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.font = `condensed 900 151px ${f.display}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.letterSpacing = "4px";
    ctx.fillStyle = "#170803";
    ctx.globalAlpha = 0.92;
    ctx.fillText("ID: SAMID", 0, 8);
    ctx.restore();
    // tinta sablon sedikit terserap serat
    for (let y = 0; y < H; y += 4) {
        ctx.fillStyle = "rgba(226,96,42,0.12)";
        ctx.fillRect(0, y, W, 1);
    }
    return c;
}

/** Resolusi tekstur lipatan di ujung pita. */
export const FOLD_PX = { w: 256, h: 352 } as const;

/**
 * Ujung pita yang dijahit kotak-silang, selebar penuh sampai batang D-ring (di sana pita melingkar ke belakang).
 */
export function drawFold(): HTMLCanvasElement {
    const { w: W, h: H } = FOLD_PX;
    const { c, ctx } = canvas(W, H);
    const t0 = H * 0.78;
    ctx.save();
    ctx.fillStyle = STRAP;
    ctx.fillRect(0, 0, W, H);
    weave(ctx, W, H);
    // lapis ganda: sedikit lebih gelap, bayangan dari utas di atasnya
    const top = ctx.createLinearGradient(0, 0, 0, 46);
    top.addColorStop(0, "rgba(50,12,3,.55)");
    top.addColorStop(1, "rgba(50,12,3,0)");
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, W, 46);
    // jahitan kotak + silang (benang senada, sedikit lebih gelap)
    const bx = 34;
    const by = 39;
    const bw = W - 68;
    const bh = 216;
    const stitch = (draw: () => void, color: string, off: number) => {
        ctx.save();
        ctx.translate(0, off);
        ctx.strokeStyle = color;
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.setLineDash([9, 6]);
        ctx.beginPath();
        draw();
        ctx.stroke();
        ctx.restore();
    };
    const box = () => {
        ctx.rect(bx, by, bw, bh);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + bw, by + bh);
        ctx.moveTo(bx + bw, by);
        ctx.lineTo(bx, by + bh);
    };
    stitch(box, "rgba(255,190,150,.35)", 1.5);
    stitch(box, "rgba(110,30,8,.85)", 0);
    // pita mulai melengkung ke belakang di batang D-ring: menggelap di ujung bawah
    const bot = ctx.createLinearGradient(0, t0, 0, H);
    bot.addColorStop(0, "rgba(40,10,2,0)");
    bot.addColorStop(1, "rgba(40,10,2,.45)");
    ctx.fillStyle = bot;
    ctx.fillRect(0, t0, W, H - t0);
    // kilau satin vertikal di tengah lipatan
    const sh = ctx.createLinearGradient(0, 0, W, 0);
    sh.addColorStop(0.25, "rgba(255,220,200,0)");
    sh.addColorStop(0.42, "rgba(255,220,200,.16)");
    sh.addColorStop(0.6, "rgba(255,220,200,0)");
    ctx.fillStyle = sh;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    return c;
}

/** Foil pelangi lembut; offset tekstur digeser mengikuti sudut kartu. */
export function drawFoil(): HTMLCanvasElement {
    const { c, ctx } = canvas(256, 128);
    const g = ctx.createLinearGradient(0, 0, 256, 80);
    const stops = ["#ffbdca", "#adbbff", "#62f7ec", "#fff695", "#ffbdca", "#adbbff"];
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 128);
    const noise = rand(15);
    for (let i = 0; i < 1600; i++) {
        ctx.fillStyle = i % 2 ? "#fff6" : "#525ca629";
        ctx.fillRect(noise() * 256, noise() * 128, 2, 3);
    }
    return c;
}

/** ukuran kanvas sleeve (rasio = holder 2.0 x 3.22) */
export const SLEEVE_PX = { w: 500, h: 805 } as const;
/** slot pengait, satuan dunia dari tepi atas holder (dipakai geometri & kanvas) */
export const SLOT = { w: 0.56, h: 0.11, fromTop: 0.17 } as const;
/** garis bibir kantong (tempat kartu masuk), satuan dunia dari tepi atas */
export const POCKET_TOP = 0.3;

function holderPath(ctx: CanvasRenderingContext2D, inset: number) {
    const { w: W, h: H } = SLEEVE_PX;
    rr(ctx, inset, inset, W - inset * 2, H - inset * 2, Math.max(4, 45 - inset));
}

function slotPath(ctx: CanvasRenderingContext2D, grow: number) {
    const W = SLEEVE_PX.w;
    const k = W / 2.0;
    const sw = SLOT.w * k + grow * 2;
    const sh = SLOT.h * k + grow * 2;
    const sy = SLOT.fromTop * k;
    rr(ctx, W / 2 - sw / 2, sy - sh / 2, sw, sh, sh / 2);
}

/**
 * Lapisan sleeve PVC bening (dua muka): pita las di tepi (dua lembar dilas panas), garis las tipis,
 * bidang atas berkabut dengan slot, bibir kantong, dan kilap sudut. Selebihnya transparan.
 * Kilau yang bergerak digambar terpisah (drawGloss) supaya bisa bergeser mengikuti sudut kartu.
 */
export function drawSleeve(): HTMLCanvasElement {
    const { w: W, h: H } = SLEEVE_PX;
    const { c, ctx } = canvas(W, H);
    const k = W / 2.0;
    const pocket = POCKET_TOP * k;
    ctx.save();
    holderPath(ctx, 1);
    ctx.clip();
    // plastik tipis sangat bening
    ctx.fillStyle = "rgba(225,240,240,0.009)";
    ctx.fillRect(0, 0, W, H);
    // bidang atas (PVC lebih tebal, sedikit berkabut)
    const head = ctx.createLinearGradient(0, 0, 0, pocket);
    head.addColorStop(0, "rgba(235,241,244,0.11)");
    head.addColorStop(1, "rgba(235,241,244,0.035)");
    ctx.fillStyle = head;
    ctx.fillRect(0, 0, W, pocket);
    // pita las di sekeliling tepi (antara tepi luar dan garis las)
    ctx.lineWidth = 26;
    ctx.strokeStyle = "rgba(230,244,244,0.10)";
    holderPath(ctx, 1);
    ctx.stroke();
    ctx.restore();

    // garis las: terang + bayangan tipis di sisi dalam
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(255,250,238,0.65)";
    holderPath(ctx, 13);
    ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,0.25)";
    ctx.lineWidth = 1.5;
    holderPath(ctx, 15.5);
    ctx.stroke();

    // bibir kantong: lengkung tipis + bayangan, sedikit melengkung karena kartu menekan
    const lip = ctx.createLinearGradient(20, 0, W - 20, 0);
    lip.addColorStop(0, "rgba(255,255,255,0.12)");
    lip.addColorStop(0.25, "rgba(255,255,255,0.6)");
    lip.addColorStop(0.7, "rgba(255,255,255,0.3)");
    lip.addColorStop(1, "rgba(255,255,255,0.1)");
    ctx.strokeStyle = lip;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(18, pocket);
    ctx.quadraticCurveTo(W / 2, pocket + 7, W - 18, pocket);
    ctx.stroke();
    ctx.strokeStyle = "rgba(0,0,0,0.3)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(22, pocket + 4);
    ctx.quadraticCurveTo(W / 2, pocket + 11, W - 22, pocket + 4);
    ctx.stroke();

    // slot: cincin las terang + bayangan dalam (lubangnya sendiri dari geometri)
    slotPath(ctx, 9);
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 2;
    ctx.stroke();
    slotPath(ctx, 1);
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // kilap tepi luar: kiri-atas paling terang (arah cahaya kunci)
    ctx.lineCap = "round";
    const glint = (x0: number, y0: number, x1: number, y1: number, wdt: number, a: number) => {
        const g = ctx.createLinearGradient(x0, y0, x1, y1);
        g.addColorStop(0, "rgba(255,255,255,0)");
        g.addColorStop(0.5, `rgba(255,255,255,${a})`);
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.strokeStyle = g;
        ctx.lineWidth = wdt;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
    };
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(46, 46, 40, Math.PI * 1.04, Math.PI * 1.46);
    ctx.stroke();
    glint(6, 70, 6, 300, 3, 0.8);
    glint(70, 6, 330, 6, 3, 0.7);
    glint(W - 6, 420, W - 6, 760, 2.5, 0.45);
    glint(150, H - 6, 420, H - 6, 3, 0.76);
    glint(6, 390, 6, 740, 4, 0.65);
    glint(W - 5, 46, W - 5, 185, 4, 0.88);
    glint(280, 5, 460, 5, 5, 0.85);
    ctx.globalCompositeOperation = "destination-out";
    slotPath(ctx, -1);
    ctx.fillStyle = "#000";
    ctx.fill();
    return c;
}

/** Topeng alfa holder (putih = plastik, hitam = luar & slot) untuk lapisan kilau yang bergerak. */
export function drawHolderMask(): HTMLCanvasElement {
    const { w: W, h: H } = SLEEVE_PX;
    const { c, ctx } = canvas(W, H);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#fff";
    holderPath(ctx, 3);
    ctx.fill();
    ctx.fillStyle = "#000";
    slotPath(ctx, 3);
    ctx.fill();
    return c;
}

/**
 * Pantulan softbox di permukaan PVC: pita diagonal lebar + tipis. Ulang mendatar (wrapS = repeat),
 * offset digeser per frame mengikuti sudut kartu sehingga kilau "meluncur" saat kartu berayun.
 */
export function drawGloss(): HTMLCanvasElement {
    const W = 512;
    const H = 512;
    const { c, ctx } = canvas(W, H);
    const band = (x: number, wdt: number, a: number) => {
        for (const dx of [-W, 0, W]) {
            const x0 = x + dx;
            const g = ctx.createLinearGradient(x0, 0, x0 + wdt, 0);
            g.addColorStop(0, "rgba(255,255,255,0)");
            g.addColorStop(0.5, `rgba(255,255,255,${a})`);
            g.addColorStop(1, "rgba(255,255,255,0)");
            ctx.save();
            ctx.transform(1, 0, -0.42, 1, H * 0.42, 0);
            ctx.fillStyle = g;
            ctx.fillRect(x0, 0, wdt, H);
            ctx.restore();
        }
    };
    band(40, 130, 0.038);
    band(210, 26, 0.042);
    band(250, 10, 0.03);
    return c;
}

/** Bayangan mengikuti siluet holder dengan tepi lembut. */
export function drawShadow(): HTMLCanvasElement {
    const { c, ctx } = canvas(256, 360);
    ctx.filter = "blur(14px)";
    ctx.fillStyle = "#000";
    rr(ctx, 46, 51, 164, 258, 18);
    ctx.fill();
    return c;
}

export async function buildBadgeArt() {
    const f = await loadFonts();
    const [a, b] = await Promise.all([loadImage(BADGE_PHOTO.magang).catch(() => null), loadImage(BADGE_PHOTO.pendidikan).catch(() => null)]);
    return {
        front: drawCardFace("magang", a, f),
        back: drawCardFace("pendidikan", b, f),
        strap: drawStrap(f),
        fold: drawFold(),
        foil: drawFoil(),
        shadow: drawShadow(),
        sleeve: drawSleeve(),
        holderMask: drawHolderMask(),
        gloss: drawGloss(),
    };
}
export type BadgeArt = Awaited<ReturnType<typeof buildBadgeArt>>;
