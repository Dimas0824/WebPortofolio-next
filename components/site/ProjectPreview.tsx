import type { PreviewKind, TechGroup } from "@/content/types";
import type { Work } from "@/lib/data";

/**
 * Pratinjau kartu proyek: miniatur UI berkode (SVG) yang meniru struktur layar aslinya.
 * Begitu ada screenshot asli, isi `image` di content/projects.ts -> dipakai otomatis.
 */

export const THEME: Record<PreviewKind, string> = {
    flood: "bg-[radial-gradient(120%_110%_at_10%_0%,#2f8590_0%,#164651_55%,#0f2d36_100%)]",
    pos: "bg-[radial-gradient(120%_110%_at_10%_0%,#f6d4a8_0%,#c98a55_55%,#7a4526_100%)]",
    magnet: "bg-[radial-gradient(120%_110%_at_10%_0%,#ddd1fb_0%,#9c86e0_55%,#5d47a8_100%)]",
};

const GROUP_THEME: Record<TechGroup, string> = {
    web: "bg-[radial-gradient(120%_110%_at_10%_0%,#2f8590,#123844)]",
    db: "bg-[radial-gradient(120%_110%_at_10%_0%,#3a6f8f,#14303b)]",
    ai: "bg-[radial-gradient(120%_110%_at_10%_0%,#5c5aa8,#1d2450)]",
    iot: "bg-[radial-gradient(120%_110%_at_10%_0%,#ff8a5c,#8a2f16)]",
};

export function themeOf(w: Work) {
    if (w.preview) return THEME[w.preview];
    return GROUP_THEME[w.groups?.[0] ?? "web"];
}

function Flood() {
    return (
        <svg viewBox="0 0 400 270" className="h-full w-full" role="img" aria-label="Pratinjau dashboard FloodWatch: peta sungai dan grafik ketinggian air">
            <rect width="400" height="270" rx="16" fill="#0c262e" />
            {/* sidebar */}
            <rect x="0" y="0" width="54" height="270" rx="16" fill="#0f2f38" />
            <rect x="13" y="16" width="28" height="28" rx="9" fill="#ff6035" />
            <path d="M27 23c4 5 6 8 6 10.5a6 6 0 0 1-12 0C21 31 23 28 27 23Z" fill="#fff4e6" />
            {[66, 96, 126, 156].map((y) => (
                <rect key={y} x="19" y={y} width="16" height="16" rx="4" fill="#2c5b66" />
            ))}
            {/* header */}
            <rect x="70" y="18" width="80" height="10" rx="5" fill="#d7e4e1" opacity=".85" />
            <rect x="260" y="14" width="124" height="20" rx="10" fill="#14404b" />
            {/* peta */}
            <rect x="70" y="44" width="200" height="150" rx="12" fill="#123a45" />
            <g stroke="#1d5360" strokeWidth="1">
                {[64, 84, 104, 124, 144, 164, 184].map((y) => (
                    <path key={y} d={`M70 ${y} L270 ${y - 14}`} />
                ))}
                {[100, 140, 180, 220, 250].map((x) => (
                    <path key={x} d={`M${x} 44 L${x - 20} 194`} />
                ))}
            </g>
            <path d="M175 44 C 150 80, 215 100, 190 130 S 150 170, 175 194" stroke="#4ac6cf" strokeWidth="14" fill="none" strokeLinecap="round" opacity=".9" />
            <path d="M120 128 C 140 106, 182 110, 200 126 C 222 146, 196 172, 160 168 C 128 165, 104 150, 120 128 Z" fill="#ff6035" opacity=".55" />
            <path d="M138 134 C 150 122, 176 124, 186 134 C 196 146, 180 158, 160 156 C 142 154, 130 146, 138 134 Z" fill="#ff6035" opacity=".75" />
            <path d="M166 104 a10 10 0 0 1 10 10 c0 8-10 18-10 18 s-10-10-10-18 a10 10 0 0 1 10-10Z" fill="#ffb27a" />
            <circle cx="166" cy="114" r="3.6" fill="#0c262e" />
            {/* grafik */}
            <rect x="282" y="44" width="104" height="96" rx="12" fill="#123a45" />
            <rect x="294" y="56" width="44" height="7" rx="3.5" fill="#d7e4e1" opacity=".7" />
            <path d="M292 122 L308 112 L320 117 L334 96 L348 102 L360 80 L376 88" fill="none" stroke="#ff6035" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M292 122 L308 112 L320 117 L334 96 L348 102 L360 80 L376 88 L376 130 L292 130 Z" fill="#ff6035" opacity=".14" />
            <rect x="282" y="150" width="104" height="44" rx="12" fill="#123a45" />
            <rect x="294" y="162" width="34" height="7" rx="3.5" fill="#d7e4e1" opacity=".6" />
            <rect x="294" y="176" width="80" height="6" rx="3" fill="#1d5360" />
            <rect x="294" y="176" width="52" height="6" rx="3" fill="#ff6035" />
            {/* status bawah */}
            <rect x="70" y="206" width="316" height="48" rx="12" fill="#123a45" />
            <rect x="82" y="216" width="28" height="28" rx="8" fill="#1f6a73" />
            <path d="M88 228 q4-4 8 0 t8 0 M88 234 q4-4 8 0 t8 0" stroke="#bfeff0" strokeWidth="2" fill="none" />
            <rect x="122" y="220" width="70" height="7" rx="3.5" fill="#d7e4e1" opacity=".8" />
            <rect x="122" y="233" width="46" height="6" rx="3" fill="#3b7f89" />
            <rect x="214" y="224" width="70" height="8" rx="4" fill="#1d5360" />
            <rect x="214" y="224" width="36" height="8" rx="4" fill="#ff6035" />
            <rect x="300" y="220" width="70" height="16" rx="8" fill="#1d5360" />
        </svg>
    );
}

function Cup({ x, kind }: { x: number; kind: 0 | 1 | 2 }) {
    return (
        <g transform={`translate(${x} 70)`}>
            <rect width="62" height="96" rx="10" fill="#fbf7f1" stroke="#ece4d8" />
            {kind === 0 && (
                <g>
                    <path d="M18 26 h26 l-3 44 h-20 Z" fill="#8a5233" />
                    <path d="M18 26 h26 l-1 12 h-24 Z" fill="#c99067" />
                    <rect x="22" y="30" width="7" height="7" rx="1.5" fill="#fff" opacity=".7" />
                    <rect x="31" y="36" width="7" height="7" rx="1.5" fill="#fff" opacity=".6" />
                    <rect x="36" y="14" width="3" height="18" rx="1.5" fill="#ff6035" />
                </g>
            )}
            {kind === 1 && (
                <g>
                    <path d="M12 42 h34 a2 2 0 0 1 2 2 c0 14-8 22-19 22 s-19-8-19-22 a2 2 0 0 1 2-2Z" fill="#fff" stroke="#e2d8ca" />
                    <ellipse cx="29" cy="44" rx="15" ry="4.5" fill="#c58a5c" />
                    <path d="M24 44 q5-4 10 0 q-5 3-10 0Z" fill="#f7e6d2" />
                    <path d="M48 48 q8 0 8 6 t-9 6" fill="none" stroke="#e2d8ca" strokeWidth="3" />
                </g>
            )}
            {kind === 2 && (
                <g>
                    <path d="M19 30 h24 l-3 40 h-18 Z" fill="#b57a4e" />
                    <path d="M17 30 q14-18 28 0Z" fill="#fff6ea" />
                    <circle cx="31" cy="15" r="3" fill="#7a3f22" />
                    <path d="M20 42 h22" stroke="#8a5233" strokeWidth="2" />
                </g>
            )}
            <rect x="10" y="78" width="30" height="6" rx="3" fill="#cdbfae" />
            <rect x="10" y="88" width="18" height="4" rx="2" fill="#e2d8ca" />
        </g>
    );
}

function Pos() {
    return (
        <svg viewBox="0 0 400 270" className="h-full w-full" role="img" aria-label="Pratinjau aplikasi kasir PayTo: menu kopi dan tombol checkout">
            <rect width="400" height="270" rx="16" fill="#f4f1ec" />
            <rect x="0" y="0" width="52" height="270" rx="16" fill="#ece7df" />
            {[18, 108, 150, 192].map((y) => (
                <rect key={y} x="16" y={y} width="20" height="20" rx="5" fill="#cfc6b9" />
            ))}
            <rect x="11" y="56" width="30" height="30" rx="9" fill="#ff6035" />
            <path d="M18 64 h3 l3 10 h10 l2-7 h-13" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="66" y="18" width="160" height="26" rx="13" fill="#e7e1d7" />
            <circle cx="82" cy="31" r="5" fill="none" stroke="#a99c8a" strokeWidth="2" />
            <rect x="94" y="28" width="60" height="6" rx="3" fill="#cfc6b9" />
            <Cup x={66} kind={0} />
            <Cup x={136} kind={1} />
            <Cup x={206} kind={2} />
            <rect x="66" y="178" width="202" height="72" rx="12" fill="#ece7df" />
            {[192, 210, 228].map((y, i) => (
                <g key={y}>
                    <rect x="80" y={y} width={[96, 70, 84][i]} height="7" rx="3.5" fill="#cfc6b9" />
                    <rect x="222" y={y} width="32" height="7" rx="3.5" fill="#ddd4c7" />
                </g>
            ))}
            {/* nota */}
            <rect x="282" y="18" width="104" height="234" rx="12" fill="#fbfaf7" stroke="#ece4d8" />
            {[38, 58, 78, 98, 118, 138].map((y, i) => (
                <g key={y}>
                    <rect x="294" y={y} width={[52, 40, 60, 34, 48, 44][i]} height="6" rx="3" fill="#ddd4c7" />
                    <rect x="358" y={y} width="16" height="6" rx="3" fill="#e7dfd3" />
                </g>
            ))}
            <path d="M294 160 h80" stroke="#e2d8ca" strokeDasharray="4 4" />
            <rect x="294" y="172" width="40" height="8" rx="4" fill="#a99c8a" />
            <rect x="346" y="172" width="28" height="8" rx="4" fill="#3b2f25" />
            <rect x="294" y="200" width="80" height="36" rx="12" fill="#ff6035" />
            <path d="M322 212 h3 l3 9 h9 l2-6 h-12" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="330" cy="225" r="1.6" fill="#fff" />
            <circle cx="337" cy="225" r="1.6" fill="#fff" />
        </svg>
    );
}

function Magnet() {
    return (
        <svg viewBox="0 0 400 270" className="h-full w-full" role="img" aria-label="Pratinjau aplikasi MAGNET: pencarian dan rekomendasi tempat magang">
            <rect width="400" height="270" rx="16" fill="#efeafd" />
            <rect x="0" y="0" width="52" height="270" rx="16" fill="#e4dcfb" />
            <rect x="11" y="14" width="30" height="30" rx="9" fill="#fff" />
            <path d="M16 27 l10-5 10 5 -10 5Z M20 29 v5 q6 4 12 0 v-5" fill="#6a52c4" />
            {[62, 96, 130].map((y) => (
                <rect key={y} x="17" y={y} width="18" height="18" rx="5" fill="#b7a8ee" />
            ))}
            {/* banner kampus */}
            <defs>
                <linearGradient id="mg-sky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#bba9f2" />
                    <stop offset="1" stopColor="#e9e2fd" />
                </linearGradient>
                <clipPath id="mg-ban">
                    <rect x="64" y="14" width="322" height="112" rx="14" />
                </clipPath>
            </defs>
            <g clipPath="url(#mg-ban)">
                <rect x="64" y="14" width="322" height="112" fill="url(#mg-sky)" />
                <circle cx="330" cy="40" r="16" fill="#fff6e6" opacity=".9" />
                <rect x="180" y="58" width="110" height="60" fill="#d9c4a0" />
                <rect x="222" y="30" width="26" height="40" fill="#e3cfab" />
                <path d="M218 30 l17-14 17 14Z" fill="#8c6bd1" />
                <path d="M176 60 l59-18 59 18Z" fill="#a487e0" />
                {[192, 210, 252, 270].map((x) => (
                    <rect key={x} x={x} y="72" width="10" height="14" rx="2" fill="#7b5fc4" opacity=".65" />
                ))}
                <rect x="228" y="90" width="14" height="28" rx="3" fill="#6a52c4" />
                {[[100, 84, 30], [140, 92, 22], [326, 88, 28], [360, 94, 20]].map(([cx, cy, r]) => (
                    <g key={cx}>
                        <rect x={cx - 2} y={cy} width="4" height="30" fill="#7a5d98" />
                        <circle cx={cx} cy={cy} r={r} fill="#b48fe6" />
                        <circle cx={cx - r / 3} cy={cy - r / 3} r={r / 2} fill="#d2b7f6" />
                    </g>
                ))}
                <rect x="64" y="114" width="322" height="12" fill="#cbbdf3" />
            </g>
            {/* cari */}
            <rect x="96" y="112" width="258" height="26" rx="13" fill="#fff" stroke="#e0d8fa" />
            <circle cx="112" cy="125" r="5" fill="none" stroke="#9b8ad8" strokeWidth="2" />
            <rect x="124" y="122" width="80" height="6" rx="3" fill="#dcd4f7" />
            {[96, 158, 220].map((x) => (
                <rect key={x} x={x} y="150" width="54" height="16" rx="8" fill="#d9cff9" />
            ))}
            {/* kartu lowongan */}
            {[64, 172, 280].map((x, i) => (
                <g key={x}>
                    <rect x={x} y="180" width="100" height="72" rx="12" fill="#fff" stroke="#e7e0fb" />
                    <rect x={x + 12} y="194" width="22" height="18" rx="4" fill={i === 0 ? "#ff6035" : "#6a52c4"} />
                    <rect x={x + 18} y="190" width="10" height="5" rx="2" fill="none" stroke={i === 0 ? "#ff6035" : "#6a52c4"} strokeWidth="2" />
                    <rect x={x + 42} y="196" width="44" height="6" rx="3" fill="#cfc5f3" />
                    <rect x={x + 42} y="208" width="30" height="5" rx="2.5" fill="#e3ddf9" />
                    <rect x={x + 12} y="226" width="76" height="5" rx="2.5" fill="#ece7fb" />
                    <rect x={x + 12} y="226" width={[64, 50, 38][i]} height="5" rx="2.5" fill={i === 0 ? "#ff6035" : "#9b8ad8"} />
                </g>
            ))}
        </svg>
    );
}

const VIEW: Record<PreviewKind, () => React.JSX.Element> = { flood: Flood, pos: Pos, magnet: Magnet };

/** Isi area pratinjau (tanpa bingkai luar). `tilt` = gaya miring art-directed di kartu. */
export function PreviewArt({ work, tilt = true }: { work: Work; tilt?: boolean }) {
    if (work.image) {
        return (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={work.image} alt={`Screenshot ${work.short}`} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
        );
    }
    if (work.preview) {
        const V = VIEW[work.preview];
        return (
            <div className={`absolute left-[7%] top-[11%] w-[100%] overflow-hidden rounded-[16px] ${tilt ? "shot" : "!left-[6%] !top-[8%] w-[88%] shadow-[0_30px_60px_-20px_rgb(0_0_0/0.55)]"}`}>
                <V />
            </div>
        );
    }
    // sampul tipografis untuk proyek tanpa pratinjau
    return (
        <div className="absolute inset-0 flex items-end p-[7%]">
            <span aria-hidden className="display display-wide break-words text-[clamp(2.4rem,5vw,4.4rem)] leading-[0.85] text-ivory/90">
                {work.short}
            </span>
        </div>
    );
}
