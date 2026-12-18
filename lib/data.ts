import projectsData from "@/content/projects";
import type { PortfolioItem, TechGroup } from "@/content/types";
import type { BrandKey } from "@/lib/brand-icons";

/** Urutan tampil. Judul yang tidak tercantum tetap ikut, di belakang. */
const CURATED = [
    "FloodWatch — Dashboard & Analytics",
    "PayTo — Sistem Kasir Toko",
    "MAGNET — Sistem Informasi Magang",
    "FloodWatch — Simulator Digital Twin",
    "FloodWatch — ESP32 Firmware",
    "Invoice & Kwitansi Generator",
    "DiscipLink V2 — Secure MVC Refactor",
    "DiscipLink — Sistem Informasi Tata Tertib",
    "IHSG LSTM Forecasting",
    "Streamlytics Netflix — User Segmentation",
    "Oi!Kerjain — Daily Task Scheduler",
    "Simple TikTok Post Text Mining",
    "Uninformed Search Algorithms Comparison",
    "Sistem Kasir Cafe (CASS)",
];

/** Tiga proyek di galeri utama. */
const FEATURED_COUNT = 3;

/** samakan U+2013/2014 vs "-" dan spasi, supaya kurasi tidak patah karena salin-tempel tanda pisah */
const norm = (s: string) => s.replace(/[–—]/g, "-").replace(/\s+/g, " ").trim().toLowerCase();

export type Work = PortfolioItem & { id: string; short: string; tagline: string };

const slug = (s: string) => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function getWorks(): Work[] {
    const byTitle = new Map(projectsData.map((p) => [norm(p.title), p]));
    const picked = CURATED.map((t) => byTitle.get(norm(t))).filter((p): p is PortfolioItem => !!p);
    const rest = projectsData.filter((p) => !picked.includes(p));
    return [...picked, ...rest].map((p) => ({
        ...p,
        id: slug(p.short ?? p.title),
        short: p.short ?? p.title.split(/\s[—-]\s/)[0],
        tagline: p.tagline ?? p.category ?? "",
    }));
}

export function getWorksSplit() {
    const all = getWorks();
    return { all, featured: all.slice(0, FEATURED_COUNT) };
}

export type TechCategory = {
    id: TechGroup;
    label: string;
    /** dipakai di tautan "Lihat proyek …" */
    noun: string;
    keys: (BrandKey | "sqlserver")[];
};

export const TECH: TechCategory[] = [
    { id: "web", label: "Web", noun: "web", keys: ["laravel", "react", "nextdotjs", "tailwindcss"] },
    { id: "db", label: "Basis data", noun: "basis data", keys: ["mysql", "sqlserver", "supabase", "sqlite"] },
    { id: "ai", label: "Data & AI", noun: "data & AI", keys: ["python", "tensorflow", "scikitlearn", "pandas"] },
    { id: "iot", label: "IoT", noun: "IoT", keys: ["espressif", "arduino", "mqtt", "platformio"] },
];

/** Jenis proyek untuk daftar "Semua proyek" (dikelompokkan). Diturunkan dari kelompok teknologi pertama. */
export const KINDS = [
    { id: "web", label: "Aplikasi web" },
    { id: "iot", label: "IoT & embedded" },
    { id: "ai", label: "Data & AI" },
    { id: "other", label: "Mobile & CLI" },
] as const;
export type KindId = (typeof KINDS)[number]["id"];

export function kindOf(w: Work): KindId {
    const g = w.groups?.[0];
    return g === "web" || g === "iot" || g === "ai" ? g : "other";
}

/** label teknologi keycap -> nama di data proyek ("Laravel" cocok dengan "Laravel 11", "ESP32" dengan "ESP32-C6") */
export function usesTech(w: PortfolioItem, label: string) {
    const l = label.toLowerCase();
    return w.tech.some((t) => {
        const s = t.toLowerCase();
        return s === l || (s.startsWith(l) && /[\s\-0-9]/.test(s.charAt(l.length)));
    });
}

/** Pesan antarseksi: Teknologi -> arsip proyek (saring kategori / teknologi), dan arsip -> Teknologi (kembali). */
export const FILTER_EVENT = "proyek:filter";
export const TECH_SELECT_EVENT = "teknologi:select";
export type FilterDetail = { group?: TechGroup; tech?: string; from?: TechGroup };

/** Proyek yang memakai teknologi `label`, dalam urutan kurasi (satu sumber dengan arsip). */
export function worksUsing(label: string): Work[] {
    return getWorks().filter((w) => usesTech(w, label));
}
