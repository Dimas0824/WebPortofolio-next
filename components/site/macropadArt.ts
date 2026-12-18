/**
 * Tekstur kanvas macropad 3D: legenda keycap (ikon merek asli + label + nomor) dan PCB (solder mask,
 * jalur tembaga per tombol yang menyala oranye, via, komponen SMD, sablon). Digambar dari font halaman.
 */
import type { BrandIcon } from "@/lib/brand-icons";

/** geometri papan, satuan dunia (dipakai scene & kanvas PCB supaya jalur tepat di bawah tombol) */
export const PAD = {
    /** casing luar */
    w: 4.0,
    d: 3.72,
    /** area PCB di dalam bingkai */
    inW: 3.48,
    inD: 3.2,
    /** pusat tombol: x = ±kx, z = ±kz; ukuran dasar keycap */
    kx: 0.78,
    kz: 0.74,
    key: 1.36,
    /** pad kontak di tepi kiri PCB (urutan = indeks tombol) */
    padX: -1.64,
    padZ: [-1.12, -0.38, 0.4, 1.12],
} as const;

/** pusat tombol i (0 kiri-atas, 1 kanan-atas, 2 kiri-bawah, 3 kanan-bawah) */
export const keyCenter = (i: number) => [i % 2 ? PAD.kx : -PAD.kx, i < 2 ? -PAD.kz : PAD.kz] as const;

/** rute jalur dari pad ke switch (x, z dunia): lewat margin & celah antar tombol agar terlihat */
const ROUTES: [number, number][][] = [
    [
        [PAD.padX, PAD.padZ[0]],
        [-1.5, PAD.padZ[0]],
        [-0.78, -0.74],
    ],
    [
        [PAD.padX, PAD.padZ[1]],
        [-1.52, PAD.padZ[1]],
        [-1.52, -0.12],
        [-1.43, -0.03],
        [0, -0.03],
        [0, -0.4],
        [0.78, -0.74],
    ],
    [
        [PAD.padX, PAD.padZ[2]],
        [-1.5, PAD.padZ[2]],
        [-0.78, 0.74],
    ],
    [
        [PAD.padX, PAD.padZ[3]],
        [-1.54, PAD.padZ[3]],
        [-1.54, 1.42],
        [-1.46, 1.5],
        [0.6, 1.5],
        [0.78, 1.32],
        [0.78, 0.74],
    ],
];

type Fonts = { sans: string };

function fonts(): Fonts {
    const v = getComputedStyle(document.documentElement).getPropertyValue("--font-jakarta").trim();
    return { sans: v || "system-ui, sans-serif" };
}

export async function loadPadFonts() {
    const f = fonts();
    try {
        await document.fonts.load(`800 34px ${f.sans}`);
    } catch {}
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

export const LEGEND_PX = 256;

// Warna bahan sebelum pencahayaan studio. Tinta legenda tetap kontras saat papan dimiringkan.
export const PAD_FINISH = {
    dark: {
        cap: "#28434c", rim: "#14343b", base: "#061416", ink: "#f2efda", number: "#a3c4c4",
        board: ["#112b30", "#061318"], trace: "rgba(103,175,175,0.48)", socket: "#051014",
    },
    paper: {
        cap: "#f7edd4", rim: "#a4c5bd", base: "#678e89", ink: "#102b33", number: "#476464",
        board: ["#97b8ad", "#70978f"], trace: "rgba(27,72,73,0.52)", socket: "#476a65",
    },
} as const;

type Finish = (typeof PAD_FINISH)[keyof typeof PAD_FINISH];

/**
 * Permukaan atas keycap (transparan di luar tinta): bayangan cekungan (dish) di tepi, ikon merek,
 * label, dan nomor kecil. icon = null -> keycap kosong (slot tanpa teknologi).
 */
export function drawLegend(icon: BrandIcon | null, n: number, showNum: boolean, finish: Finish): HTMLCanvasElement {
    const S = LEGEND_PX;
    const { c, ctx } = canvas(S, S);
    const f = fonts();
    // Cekungan satin dengan pantulan lembut di bibir bawah.
    rr(ctx, 4, 4, S - 8, S - 8, 46);
    ctx.save();
    ctx.clip();
    const dish = ctx.createLinearGradient(0, 0, 0, S);
    dish.addColorStop(0, "rgba(3,13,17,0.35)");
    dish.addColorStop(0.32, "rgba(3,13,17,0.14)");
    dish.addColorStop(0.88, "rgba(146,206,208,0.05)");
    dish.addColorStop(1, "rgba(146,206,208,0.16)");
    ctx.globalAlpha = finish === PAD_FINISH.paper ? 0.32 : 1;
    ctx.fillStyle = dish;
    ctx.fillRect(0, 0, S, S);
    ctx.restore();
    if (!icon) return c;

    // ikon merek (path SVG 24x24)
    const size = 89;
    ctx.save();
    ctx.translate(S / 2 - size / 2, 40);
    ctx.scale(size / 24, size / 24);
    ctx.fillStyle = finish.ink;
    ctx.fill(new Path2D(icon.path));
    ctx.restore();

    // label, dikecilkan bila terlalu lebar
    ctx.fillStyle = finish.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    let px = 42;
    do {
        ctx.font = `800 ${px}px ${f.sans}`;
        px -= 1;
    } while (ctx.measureText(icon.label).width > S - 44 && px > 18);
    ctx.fillText(icon.label, S / 2, 200);

    if (showNum) {
        ctx.font = `800 26px ${f.sans}`;
        ctx.fillStyle = finish.number;
        ctx.textAlign = "right";
        ctx.fillText(String(n), S - 30, 46);
    }
    return c;
}

export const PCB_PX = { w: 1024, h: Math.round((1024 * PAD.inD) / PAD.inW) } as const;

/** PCB: jalur tombol `lit` (atau semua bila `all`) oranye menyala, sisanya tembaga redup. */
export function drawPcb(lit: number | null, all: boolean, finish: Finish): HTMLCanvasElement {
    const { w: W, h: H } = PCB_PX;
    const { c, ctx } = canvas(W, H);
    const k = W / PAD.inW;
    const X = (x: number) => (x + PAD.inW / 2) * k;
    const Z = (z: number) => (z + PAD.inD / 2) * k;

    // Solder mask petrol dan bayangan kontak di sekeliling switch.
    const base = ctx.createLinearGradient(0, 0, W * 0.4, H);
    base.addColorStop(0, finish.board[0]);
    base.addColorStop(1, finish.board[1]);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);
    const sheen = ctx.createRadialGradient(W * 0.3, H * 0.15, 20, W * 0.3, H * 0.15, W * 0.7);
    sheen.addColorStop(0, "rgba(80,149,158,0.12)");
    sheen.addColorStop(1, "rgba(80,149,158,0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, W, H);
    // pola titik ground pour
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    for (let y = 12; y < H; y += 18) for (let x = 12 + ((y / 18) % 2) * 9; x < W; x += 18) ctx.fillRect(x, y, 2, 2);

    const trace = (pts: [number, number][], on: boolean) => {
        ctx.beginPath();
        pts.forEach(([x, z], j) => (j ? ctx.lineTo(X(x), Z(z)) : ctx.moveTo(X(x), Z(z))));
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        if (on) {
            ctx.save();
            ctx.shadowColor = "rgba(255,96,53,0.9)";
            ctx.shadowBlur = 18;
            ctx.strokeStyle = "#ff6035";
            ctx.lineWidth = 6;
            ctx.stroke();
            ctx.restore();
            ctx.strokeStyle = "#ffc2a8";
            ctx.lineWidth = 2;
            ctx.stroke();
        } else {
            ctx.strokeStyle = finish.trace;
            ctx.lineWidth = 3.5;
            ctx.stroke();
        }
    };
    const via = (x: number, z: number) => {
        ctx.beginPath();
        ctx.arc(X(x), Z(z), 7, 0, Math.PI * 2);
        ctx.fillStyle = "#90b1ad";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(X(x), Z(z), 3, 0, Math.PI * 2);
        ctx.fillStyle = "#071b20";
        ctx.fill();
    };

    // jalur dekoratif di margin (bus ke port USB di atas, ke kanan)
    const deco: [number, number][][] = [
        [
            [-0.3, -1.6],
            [-0.3, -1.5],
            [-1.2, -1.5],
        ],
        [
            [0.3, -1.6],
            [0.3, -1.5],
            [1.3, -1.5],
            [1.6, -1.2],
            [1.6, 1.1],
        ],
        [
            [1.54, -1.0],
            [1.54, 0.9],
        ],
        [
            [0.1, 0.02],
            [1.43, 0.02],
            [1.52, 0.11],
        ],
    ];
    deco.forEach((d) => trace(d, false));
    [
        [-1.2, -1.5],
        [1.6, 1.1],
        [1.54, -1.0],
        [1.54, 0.9],
        [1.52, 0.11],
        [0.6, 1.5],
    ].forEach(([x, z]) => via(x, z));

    // jalur tombol: yang menyala digambar terakhir (di atas)
    const order = [0, 1, 2, 3].sort((a, b) => Number(all || lit === a) - Number(all || lit === b));
    order.forEach((i) => trace(ROUTES[i], all || lit === i));

    // komponen SMD kecil (dioda / resistor) dekat tiap switch + jejak switch
    const smd = (x: number, z: number, rot: boolean) => {
        const w = rot ? 10 : 22;
        const h = rot ? 22 : 10;
        ctx.fillStyle = "#1a1a1a";
        ctx.fillRect(X(x) - w / 2, Z(z) - h / 2, w, h);
        ctx.fillStyle = "#cfc6b4";
        if (rot) {
            ctx.fillRect(X(x) - w / 2, Z(z) - h / 2, w, 5);
            ctx.fillRect(X(x) - w / 2, Z(z) + h / 2 - 5, w, 5);
        } else {
            ctx.fillRect(X(x) - w / 2, Z(z) - h / 2, 5, h);
            ctx.fillRect(X(x) + w / 2 - 5, Z(z) - h / 2, 5, h);
        }
    };
    smd(-1.6, -0.75, true);
    smd(1.62, -1.45, false);
    smd(1.62, 1.45, false);
    smd(-0.05, 1.5, false);
    smd(0.05, -1.5, false);

    // sablon putih tipis
    ctx.fillStyle = "rgba(230,240,232,0.55)";
    ctx.font = "700 20px ui-monospace, monospace";
    ctx.textAlign = "left";
    ctx.fillText("SAMID-PAD", X(0.95), Z(-1.47));
    ctx.textAlign = "right";
    ctx.fillText("REV 1", X(-0.2), Z(1.56));
    for (let i = 0; i < 4; i++) {
        const [x, z] = keyCenter(i);
        const h = PAD.key / 2 - 0.065;
        ctx.save();
        ctx.shadowColor = finish === PAD_FINISH.paper ? "rgba(16,43,51,0.48)" : "rgba(0,0,0,0.95)";
        ctx.shadowBlur = 38;
        ctx.shadowOffsetY = 10;
        ctx.fillStyle = finish.socket;
        rr(ctx, X(x - h), Z(z - h), 2 * h * k, 2 * h * k, 43);
        ctx.fill();
        ctx.restore();
    }
    return c;
}

/** Bayangan & pendar lembut (gradien radial alfa) untuk di bawah casing dan di bawah keycap aktif. */
export function drawGlow(rgb: string, a = 0.9): HTMLCanvasElement {
    const { c, ctx } = canvas(128, 128);
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(0.45, `rgba(${rgb},${a * 0.45})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return c;
}
