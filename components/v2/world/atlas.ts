/**
 * Atlas tekstur fragmen "masalah" — digambar SEKALI ke canvas 2D (1024×512 RGBA ≈ 2 MB GPU).
 * Gaya flat sesuai token v2. Koordinat rect = piksel canvas (origin kiri-atas).
 */
import { cara } from "@/content/story";

export const ATLAS_W = 1024;
export const ATLAS_H = 512;
export type Cell = { x: number; y: number; w: number; h: number };
export const CELLS = {
    sticky: { x: 4, y: 4, w: 228, h: 228 },
    sheet: { x: 240, y: 4, w: 376, h: 228 },
    chart: { x: 624, y: 4, w: 228, h: 228 },
    invoice: { x: 860, y: 4, w: 160, h: 228 },
    error: { x: 4, y: 244, w: 416, h: 100 },
    chat: { x: 4, y: 356, w: 416, h: 150 },
    back: { x: 432, y: 244, w: 232, h: 264 },
} satisfies Record<string, Cell>;
export type FragKind = Exclude<keyof typeof CELLS, "back">;
export const KINDS: FragKind[] = ["sticky", "sheet", "chart", "invoice", "error", "chat"];

const C = { canvas: "#14303b", deep: "#1b3d4a", raised: "#1f4857", ink: "#ecefdc", muted: "#9db6bc", coral: "#ff6036", sun: "#fbc02d", paper: "#f3efe2", dark: "#10252e" };

function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
}

export function fontsFromDocument() {
    const root = document.querySelector(".v2-root") ?? document.body;
    const cs = getComputedStyle(root);
    const pick = (v: string, fb: string) => (cs.getPropertyValue(v).trim() || fb);
    return {
        mono: pick("--font-spacemono", "monospace"),
        display: pick("--font-bigshoulders", "sans-serif"),
        sans: pick("--font-jakarta", "sans-serif"),
    };
}

export function drawAtlas(fonts = fontsFromDocument()): HTMLCanvasElement {
    const cv = document.createElement("canvas");
    cv.width = ATLAS_W;
    cv.height = ATLAS_H;
    const g = cv.getContext("2d")!;
    g.clearRect(0, 0, ATLAS_W, ATLAS_H);
    const f = cara.fragments;

    /* sticky note */
    {
        const { x, y, w, h } = CELLS.sticky;
        g.fillStyle = C.sun;
        g.fillRect(x, y, w, h);
        g.fillStyle = "rgba(0,0,0,.08)";
        g.fillRect(x, y, w, 26);
        g.fillStyle = C.dark;
        g.font = `700 34px ${fonts.display}`;
        g.textBaseline = "top";
        g.fillText(f.sticky.id.toUpperCase(), x + 18, y + 62);
        g.strokeStyle = "rgba(16,37,46,.55)";
        g.lineWidth = 3;
        for (let i = 0; i < 3; i++) {
            g.beginPath();
            g.moveTo(x + 18, y + 128 + i * 30);
            g.lineTo(x + 18 + (w - 50) * (1 - i * 0.22), y + 128 + i * 30);
            g.stroke();
        }
        g.strokeStyle = C.coral;
        g.lineWidth = 5;
        g.beginPath();
        g.arc(x + w - 40, y + h - 40, 18, 0, Math.PI * 1.7);
        g.stroke();
    }

    /* spreadsheet */
    {
        const { x, y, w, h } = CELLS.sheet;
        g.fillStyle = C.paper;
        rr(g, x, y, w, h, 10);
        g.fill();
        g.fillStyle = "#2f6b5a";
        g.fillRect(x, y, w, 34);
        g.fillStyle = C.ink;
        g.font = `700 15px ${fonts.mono}`;
        g.textBaseline = "middle";
        g.fillText(f.sheet.id, x + 14, y + 18);
        g.strokeStyle = "rgba(20,48,59,.18)";
        g.lineWidth = 1.5;
        const cols = 5;
        const rows = 6;
        for (let c = 1; c < cols; c++) {
            g.beginPath();
            g.moveTo(x + (w / cols) * c, y + 34);
            g.lineTo(x + (w / cols) * c, y + h);
            g.stroke();
        }
        for (let r = 1; r <= rows; r++) {
            g.beginPath();
            g.moveTo(x, y + 34 + ((h - 34) / rows) * r);
            g.lineTo(x + w, y + 34 + ((h - 34) / rows) * r);
            g.stroke();
        }
        g.fillStyle = "rgba(20,48,59,.35)";
        for (let r = 0; r < rows; r++)
            for (let c = 0; c < cols; c++) {
                if ((r * 7 + c * 3) % 5 === 0) continue;
                g.fillRect(x + (w / cols) * c + 10, y + 34 + ((h - 34) / rows) * r + 12, (w / cols) * (0.35 + ((r + c) % 3) * 0.15), 8);
            }
        g.fillStyle = "rgba(255,96,54,.22)";
        g.fillRect(x + (w / cols) * 3 + 1, y + 34 + ((h - 34) / rows) * 3 + 1, w / cols - 2, (h - 34) / rows - 2);
        g.fillStyle = C.coral;
        g.font = `700 14px ${fonts.mono}`;
        g.fillText("#REF!", x + (w / cols) * 3 + 10, y + 34 + ((h - 34) / rows) * 3.5);
    }

    /* grafik naik-turun */
    {
        const { x, y, w, h } = CELLS.chart;
        g.fillStyle = C.raised;
        rr(g, x, y, w, h, 14);
        g.fill();
        g.strokeStyle = "rgba(236,239,220,.16)";
        g.lineWidth = 1.5;
        for (let i = 1; i < 4; i++) {
            g.beginPath();
            g.moveTo(x + 18, y + 40 + i * 40);
            g.lineTo(x + w - 18, y + 40 + i * 40);
            g.stroke();
        }
        const pts = [0.7, 0.35, 0.62, 0.2, 0.75, 0.42, 0.9, 0.3];
        g.strokeStyle = C.coral;
        g.lineWidth = 6;
        g.lineJoin = "round";
        g.beginPath();
        pts.forEach((v, i) => {
            const px = x + 22 + ((w - 44) / (pts.length - 1)) * i;
            const py = y + 44 + v * (h - 90);
            if (i) g.lineTo(px, py);
            else g.moveTo(px, py);
        });
        g.stroke();
        g.fillStyle = C.muted;
        g.font = `700 13px ${fonts.mono}`;
        g.textBaseline = "top";
        g.fillText(f.chart.id.toUpperCase(), x + 18, y + 16);
    }

    /* invoice kertas */
    {
        const { x, y, w, h } = CELLS.invoice;
        g.fillStyle = C.paper;
        g.fillRect(x, y, w, h);
        g.fillStyle = C.dark;
        g.font = `900 24px ${fonts.display}`;
        g.textBaseline = "top";
        g.fillText(f.invoice.id, x + 14, y + 16);
        g.fillStyle = "rgba(16,37,46,.3)";
        for (let i = 0; i < 6; i++) g.fillRect(x + 14, y + 58 + i * 20, w - 28 - (i % 2) * 34, 6);
        g.strokeStyle = C.dark;
        g.lineWidth = 2;
        g.strokeRect(x + 14, y + h - 52, w - 28, 34);
        g.fillStyle = C.coral;
        g.fillRect(x + w - 64, y + h - 44, 40, 18);
    }

    /* toast error */
    {
        const { x, y, w, h } = CELLS.error;
        g.fillStyle = C.coral;
        rr(g, x, y, w, h, 18);
        g.fill();
        g.fillStyle = C.canvas;
        g.beginPath();
        g.arc(x + 46, y + h / 2, 20, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = C.coral;
        g.font = `900 26px ${fonts.display}`;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText("!", x + 46, y + h / 2 + 1);
        g.textAlign = "left";
        g.fillStyle = C.canvas;
        g.font = `700 22px ${fonts.mono}`;
        g.fillText(f.error.id, x + 82, y + h / 2);
        g.font = `700 22px ${fonts.mono}`;
        g.fillText("×", x + w - 36, y + h / 2);
    }

    /* notifikasi chat */
    {
        const { x, y, w, h } = CELLS.chat;
        g.fillStyle = C.ink;
        rr(g, x, y, w, h, 20);
        g.fill();
        g.fillStyle = "#2fa66a";
        rr(g, x + 18, y + 20, 42, 42, 12);
        g.fill();
        g.fillStyle = C.ink;
        g.beginPath();
        g.arc(x + 39, y + 40, 11, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = C.dark;
        g.font = `700 15px ${fonts.mono}`;
        g.textBaseline = "top";
        g.fillText("CHAT · baru saja", x + 74, y + 22);
        g.fillStyle = "rgba(16,37,46,.55)";
        g.fillText("3 pesan belum dibaca", x + 74, y + 44);
        g.fillStyle = C.dark;
        g.font = `600 21px ${fonts.sans}`;
        g.fillText(f.chat.id, x + 18, y + 92);
    }

    /* sisi belakang: blueprint — identik dengan .flip-front di CSS */
    {
        const { x, y, w, h } = CELLS.back;
        g.fillStyle = C.deep;
        g.fillRect(x, y, w, h);
        g.strokeStyle = "rgba(236,239,220,.08)";
        g.lineWidth = 1;
        for (let gx = x + 14; gx < x + w; gx += 14) {
            g.beginPath();
            g.moveTo(gx + 0.5, y);
            g.lineTo(gx + 0.5, y + h);
            g.stroke();
        }
        for (let gy = y + 14; gy < y + h; gy += 14) {
            g.beginPath();
            g.moveTo(x, gy + 0.5);
            g.lineTo(x + w, gy + 0.5);
            g.stroke();
        }
        g.strokeStyle = "rgba(236,239,220,.32)";
        g.lineWidth = 2;
        g.strokeRect(x + 1, y + 1, w - 2, h - 2);
        g.strokeStyle = "rgba(236,239,220,.22)";
        g.setLineDash([6, 6]);
        g.strokeRect(x + 26, y + 70, w - 52, h - 130);
        g.beginPath();
        g.moveTo(x + 26, y + 70);
        g.lineTo(x + w - 26, y + h - 60);
        g.stroke();
        g.setLineDash([]);
        g.strokeStyle = C.sun;
        g.lineWidth = 3;
        const t = 16;
        for (const [cx, cy, sx, sy] of [
            [x + 10, y + 10, 1, 1],
            [x + w - 10, y + 10, -1, 1],
            [x + 10, y + h - 10, 1, -1],
            [x + w - 10, y + h - 10, -1, -1],
        ]) {
            g.beginPath();
            g.moveTo(cx, cy + sy * t);
            g.lineTo(cx, cy);
            g.lineTo(cx + sx * t, cy);
            g.stroke();
        }
    }
    return cv;
}

/** rect piksel → uv (canvas flipY=true di three: v dihitung dari bawah) */
export const uvOf = (c: Cell): [number, number, number, number] => [c.x / ATLAS_W, 1 - (c.y + c.h) / ATLAS_H, c.w / ATLAS_W, c.h / ATLAS_H];

/** cahaya membulat untuk layar laptop (additive) */
export function drawGlow(color = C.sun): HTMLCanvasElement {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 128;
    const g = cv.getContext("2d")!;
    const grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    grd.addColorStop(0, color);
    grd.addColorStop(0.45, color + "aa");
    grd.addColorStop(1, color + "00");
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    return cv;
}
