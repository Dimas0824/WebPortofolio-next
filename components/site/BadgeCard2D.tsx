import Image from "next/image";
import type { CSSProperties } from "react";
import { BADGE_NAME, BADGE_PHOTO, type BadgeSide, EXPERIENCE } from "@/content/experience";

/**
 * Kartu ID 2D: poster sebelum WebGL siap, dan fallback (tanpa WebGL, mode statis, konteks hilang).
 * Geometri memakai satuan dunia yang sama dengan LanyardScene (kotak rig 3.2 x hv unit): pita dua utas,
 * pengait lurus, dan kartu yang menggantung miring di engsel slot, supaya penyilangan 2D -> 3D tidak melompat.
 */
const RIG_W = 3.2;
const REST_Y = -0.78;
const HOLDER = { w: 2.0, h: 3.22 };
const SLOT_Y = HOLDER.h / 2 - 0.17;
const PIVOT_X = 0.17;
/** = LanyardScene: lipatan 0.55 melilit batang D-ring di -0.55 (lengkung s/d -0.81), mata swivel -0.855, laras -0.896..-0.991, clasp x1.12 */
const CLIP_LEN = 1.452;
/** sudut diam akibat engsel di kanan tengah: atan(0.17 / 1.44) */
const TILT = -6.7;
const STRAP_BG =
    "repeating-linear-gradient(0deg, rgb(255 226 206 / 0.1) 0 2px, rgb(90 24 6 / 0.1) 2px 4px), linear-gradient(90deg, #a8401a, #e2602a 12%, #e8692f 50%, #e2602a 88%, #a8401a)";

function box(hv: number, x0: number, x1: number, yTop: number, yBottom: number): CSSProperties {
    return {
        left: `${((x0 + RIG_W / 2) / RIG_W) * 100}%`,
        width: `${((x1 - x0) / RIG_W) * 100}%`,
        top: `${((hv / 2 - yTop) / hv) * 100}%`,
        height: `${((yTop - yBottom) / hv) * 100}%`,
    };
}

export default function BadgeCard2D({ side, hv, shift, onFlip, hidden }: { side: BadgeSide; hv: number; shift: number; onFlip: () => void; hidden: boolean }) {
    const pivotY = REST_Y + SLOT_Y;
    const clipTop = pivotY + CLIP_LEN;
    const top = REST_Y + HOLDER.h / 2;
    const px = PIVOT_X;
    const strand = (dx: number, rot: number, text: string, tone: string) => (
        <div
            className="absolute overflow-hidden shadow-[3px_0_8px_rgb(0_0_0/0.25)]"
            style={{ ...box(hv, px - 0.2 + dx, px + 0.2 + dx, hv / 2 + 0.3, clipTop - 0.05), background: STRAP_BG, transform: `rotate(${rot}deg)`, transformOrigin: "50% 100%", filter: tone }}
        >
            <span className="display absolute inset-0 flex items-center justify-center text-[clamp(0.9rem,2.1svh,1.3rem)] text-[#170803]/90 [writing-mode:vertical-rl]">
                {text}
            </span>
        </div>
    );
    return (
        <div
            aria-hidden
            className={`absolute inset-y-0 left-1/2 transition-opacity duration-500 ${hidden ? "pointer-events-none opacity-0" : "opacity-100"}`}
            style={{ aspectRatio: `${RIG_W} / ${hv}`, transform: `translateX(${-50 + (shift / RIG_W) * 100}%)` }}
        >
            {/* dua utas tali dari luar bingkai atas, menyatu di lipatan */}
            {strand(0, 19, "SAMID\u00a0\u00a0ID: SAMID", "brightness(0.82)")}
            {strand(0, -19, "ID: SAMID\u00a0\u00a0ID: SAMID", "none")}
            {/* lipatan jahit melilit batang D-ring, swivel, lobster clasp (y turun dari ujung pita, satuan dunia) */}
            <svg className="absolute overflow-visible" viewBox="-0.3 0 0.6 1.5" style={box(hv, px - 0.3, px + 0.3, clipTop, clipTop - 1.5)}>
                <defs>
                    <linearGradient id="b2d-metal" x1="0" x2="1">
                        <stop offset="0" stopColor="#5d6668" />
                        <stop offset=".4" stopColor="#f4f6f6" />
                        <stop offset=".6" stopColor="#9aa3a5" />
                        <stop offset="1" stopColor="#4f585a" />
                    </linearGradient>
                </defs>
                <path d="M -0.235 0.55 H 0.235 C 0.235 0.75 0.12 0.81 0 0.81 C -0.12 0.81 -0.235 0.75 -0.235 0.55 Z" fill="none" stroke="url(#b2d-metal)" strokeWidth="0.044" />
                <path d="M -0.2 0 H 0.2 V 0.55 Q 0.2 0.588 0.16 0.588 H -0.16 Q -0.2 0.588 -0.2 0.55 Z" fill="#e2602a" />
                <path d="M -0.2 0.5 H 0.2 V 0.55 Q 0.2 0.588 0.16 0.588 H -0.16 Q -0.2 0.588 -0.2 0.55 Z" fill="rgb(40 10 2 / 0.35)" />
                <path d="M -0.2 0 H 0.2 V 0.05 H -0.2 Z" fill="rgb(50 12 3 / 0.4)" />
                <path
                    d="M -0.147 0.091 H 0.147 V 0.325 H -0.147 Z M -0.147 0.091 L 0.147 0.325 M 0.147 0.091 L -0.147 0.325"
                    fill="none"
                    stroke="rgb(110 30 8 / 0.85)"
                    strokeWidth="0.006"
                    strokeDasharray="0.014 0.009"
                />
                <ellipse cx="0" cy="0.855" rx="0.018" ry="0.045" fill="none" stroke="url(#b2d-metal)" strokeWidth="0.03" />
                <path d="M -0.02 0.896 H 0.02 L 0.042 0.92 V 0.97 L 0.02 0.991 H -0.02 L -0.042 0.97 V 0.92 Z" fill="url(#b2d-metal)" />
                <path
                    transform="translate(0 0.991) scale(1.12)"
                    fillRule="evenodd"
                    fill="url(#b2d-metal)"
                    d="M -0.032 0 H 0.032 C 0.058 0.06 0.104 0.2 0.1 0.31 C 0.095 0.47 -0.095 0.47 -0.1 0.31 C -0.106 0.2 -0.058 0.06 -0.032 0 Z M 0.014 0.14 C 0.034 0.17 0.058 0.24 0.056 0.315 C 0.052 0.42 -0.04 0.42 -0.042 0.315 C -0.044 0.24 -0.012 0.17 0.014 0.14 Z"
                />
            </svg>
            {/* holder bening + kartu dua sisi, menggantung miring di engsel slot */}
            <div
                className="flip-scene absolute cursor-pointer rounded-[9%/5.6%] border-2 border-white/40 bg-[rgb(225_242_241/0.06)] shadow-[inset_0_0_0_6px_rgb(230_244_244/0.08),inset_0_1px_0_rgb(255_255_255/0.5),0_30px_50px_-22px_var(--shade)]"
                style={{
                    ...box(hv, -HOLDER.w / 2, HOLDER.w / 2, top, top - HOLDER.h),
                    transform: `rotate(${TILT}deg)`,
                    transformOrigin: `${((px + HOLDER.w / 2) / HOLDER.w) * 100}% ${((top - pivotY) / HOLDER.h) * 100}%`,
                }}
                onClick={onFlip}
            >
                <span className="absolute inset-x-0 top-0 h-[9.3%] rounded-t-[inherit] border-b border-white/40 bg-[rgb(235_246_246/0.12)]" />
                <span className="absolute left-1/2 top-[3.6%] h-[3.4%] w-[28%] -translate-x-1/2 rounded-full border border-white/50 bg-black/45 shadow-[inset_0_1px_2px_rgb(0_0_0/0.6)]" />
                <div className="absolute inset-x-[4%] bottom-[2.5%] top-[9.9%] [container-type:inline-size]">
                    <div className="flip-card relative grid h-full" data-flipped={side === "pendidikan"}>
                        <Face side="magang" />
                        <Face side="pendidikan" back />
                    </div>
                </div>
                <span className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[linear-gradient(118deg,transparent_32%,rgb(255_255_255/0.16)_44%,transparent_56%)]" />
            </div>
        </div>
    );
}

/** tata letak = kanvas 600 x 920 di lanyardTextures (persentase dari lebar/tinggi kartu) */
function Face({ side, back = false }: { side: BadgeSide; back?: boolean }) {
    const e = EXPERIENCE.find((x) => x.side === side)!;
    return (
        <div
            className={`flip-face col-start-1 row-start-1 relative overflow-hidden rounded-[5cqw] bg-[linear-gradient(160deg,#f7f3e4,#e9e3cc)] text-[#102b33] ${back ? "flip-back" : ""}`}
        >
            <div className="absolute left-[6%] right-[6%] top-[3.9%] h-[51.1%] overflow-hidden rounded-[3.7cqw] bg-[radial-gradient(circle_at_50%_35%,#2f7f88,#1d5a63_55%,#143e46)]">
                <Image src={BADGE_PHOTO[side]} alt="" fill sizes="220px" className="object-cover object-top" />
            </div>
            <p className="display absolute left-[6.3%] top-[57.4%] text-[17.3cqw] leading-[0.85]">
                {BADGE_NAME[0]}
                <br />
                {BADGE_NAME[1]}
            </p>
            <p className="absolute left-[7%] top-[77.6%] text-[6.4cqw] font-extrabold leading-none">
                {e.role} <span className="text-[#c7401b]">*</span>
            </p>
            {e.note && <p className="absolute left-[7%] top-[82.6%] text-[3.7cqw] font-bold leading-none text-[#3b5359]">{e.note}</p>}
            <div className={`barcode absolute left-[7%] w-[63%] text-[#102b33] ${e.note ? "top-[86.5%] h-[4.6%]" : "top-[83.9%] h-[5.9%]"}`} />
            <p className="absolute left-[9%] top-[91%] -rotate-[7deg] font-hand text-[10.6cqw] leading-none text-[#1c2a31]">Samid</p>
            <span className="absolute left-[74.7%] top-[89.1%] h-[8.3%] w-[17.3%] rounded-[2cqw] bg-[linear-gradient(120deg,#f6c4d8,#c9d8ff,#bff1e3,#fbf3b5)] opacity-90" />
        </div>
    );
}
