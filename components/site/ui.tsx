/** Glint bintang empat-sudut krem. */
export function Glint({ className = "", size = 22, delay = 0 }: { className?: string; size?: number; delay?: number }) {
    return (
        <svg
            aria-hidden
            viewBox="0 0 24 24"
            width={size}
            height={size}
            className={`glint pointer-events-none absolute text-ivory ${className}`}
            style={{ animationDelay: `${delay}s` }}
        >
            <path fill="currentColor" d="M12 0c.6 6.4 5.6 11.4 12 12-6.4.6-11.4 5.6-12 12-.6-6.4-5.6-11.4-12-12C6.4 11.4 11.4 6.4 12 0Z" />
        </svg>
    );
}

/** Tiga goresan pena oranye ("rays"). */
export function Rays({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
    return (
        <svg aria-hidden viewBox="0 0 60 60" className={`pointer-events-none absolute text-orange ${className}`} style={style}>
            <g fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round">
                <path d="M12 26 L22 8" />
                <path d="M24 34 L44 20" />
                <path d="M28 48 L52 46" />
            </g>
        </svg>
    );
}

type IconProps = { className?: string };
const base = "inline-block h-[0.9em] w-[0.9em] shrink-0";

export function ArrowNE({ className = "" }: IconProps) {
    return (
        <svg aria-hidden viewBox="0 0 24 24" className={`arrow-ne ${base} ${className}`} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 17 17 7M8 7h9v9" />
        </svg>
    );
}
export function ArrowDown({ className = "" }: IconProps) {
    return (
        <svg aria-hidden viewBox="0 0 24 24" className={`${base} ${className}`} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 4v16M5 13l7 7 7-7" />
        </svg>
    );
}
export function ArrowUp({ className = "" }: IconProps) {
    return (
        <svg aria-hidden viewBox="0 0 24 24" className={`${base} ${className}`} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 20V4M5 11l7-7 7 7" />
        </svg>
    );
}
export function ArrowRight({ className = "" }: IconProps) {
    return (
        <svg aria-hidden viewBox="0 0 24 24" className={`${base} ${className}`} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 12h16M13 5l7 7-7 7" />
        </svg>
    );
}
export function ArrowFlip({ className = "" }: IconProps) {
    return (
        <svg aria-hidden viewBox="0 0 24 24" className={`${base} ${className}`} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4" />
        </svg>
    );
}

/** Titik oranye bulat di akhir judul (titik bawaan Archivo persegi). */
export function Dot() {
    return (
        <>
            <span aria-hidden className="ml-[0.05em] inline-block h-[0.19em] w-[0.19em] rounded-full bg-orange" />
            <span className="sr-only">.</span>
        </>
    );
}

/** Silang tutup: SVG simetris (glyph "×" teks tidak pernah benar-benar di tengah lingkaran). */
export function IconX({ className = "h-4 w-4" }: IconProps) {
    return (
        <svg aria-hidden viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
            <path d="M6 6l12 12M18 6 6 18" />
        </svg>
    );
}
