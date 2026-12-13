import projectsData from "@/content/projects";
import skillsData from "@/content/skills";
import type { PortfolioItem, ExpertiseGroup, WorkGroup } from "@/content/types";
import { hasil, alat } from "@/content/story";

const CURATED = [
    "FloodWatch — Dashboard & Analytics",
    "FloodWatch — Simulator Digital Twin",
    "FloodWatch — ESP32 Firmware",
    "Invoice & Kwitansi Generator",
    "PayTo — Sistem Kasir Toko",
    "MAGNET — Sistem Informasi Magang",
    "DiscipLink V2 — Secure MVC Refactor",
    "DiscipLink — Sistem Informasi Tata Tertib",
    "IHSG LSTM Forecasting",
    "Streamlytics Netflix — User Segmentation",
    "Oi!Kerjain — Daily Task Scheduler",
    "Simple TikTok Post Text Mining",
    "Uninformed Search Algorithms Comparison",
    "Sistem Kasir Cafe (CASS)",
];

/** norm(): samakan U+2013/2014 vs "-", rapikan spasi; kurasi anti-roboh akibat copy-paste dash */
const norm = (s: string) => s.replace(/[\u2013\u2014]/g, "-").replace(/\s+/g, " ").trim().toLowerCase();

export function getWorks(): PortfolioItem[] {
    const byT = new Map(projectsData.map((p) => [norm(p.title), p]));
    const picked = CURATED.map((t) => byT.get(norm(t))).filter((p): p is PortfolioItem => !!p);
    const rest = projectsData.filter((p) => !picked.includes(p));
    return [...picked, ...rest];
}

export function getExpertiseGroups(): ExpertiseGroup[] {
    return Object.entries(skillsData).map(([category, items]) => ({ category, items }));
}

/* ───────── DIBALIK: kelompok masalah (section 03) & alat ↔ proyek (section 05) ───────── */

export type StoryWork = PortfolioItem & { did: string; short: string };

/** "Yang saya lakukan" = kalimat pertama deskripsi yang sudah ada (data proyek tidak diubah) */
export function firstSentence(s: string): string {
    const m = s.match(/^.+?[.!?](?=\s|$)/);
    return (m ? m[0] : s).trim();
}

/** nama pendek untuk mini-index: potong di em dash / kurung; kalau awalannya dipakai >1 proyek
 *  (FloodWatch ×3) tambahkan kata pertama sisanya → "FloodWatch Dashboard", "FloodWatch Simulator", … */
const head = (title: string) => title.split(/\s[—–-]\s|\s\(/)[0].trim();
export function shortTitle(title: string): string {
    const h = head(title);
    if (projectsData.filter((p) => head(p.title) === h).length < 2) return h;
    const rest = title.slice(h.length).replace(/^[\s—–-]+/, "").split(/\s/)[0];
    return `${h} ${rest}`;
}

export function getWorkGroups(): { key: WorkGroup; works: StoryWork[] }[] {
    const byT = new Map(projectsData.map((p) => [norm(p.title), p]));
    return hasil.groups.map(({ key }) => {
        const ordered = hasil.order[key].map((t) => byT.get(norm(t))).filter((p): p is PortfolioItem => !!p);
        const extra = projectsData.filter((p) => p.group === key && !ordered.includes(p));
        return {
            key,
            works: [...ordered, ...extra].map((p) => ({ ...p, did: firstSentence(p.description), short: shortTitle(p.title) })),
        };
    });
}

/** alat → judul pendek proyek yang tech-nya diawali nama alat (case-insensitive) */
export function getToolUsage(): Record<string, string[]> {
    const out: Record<string, string[]> = {};
    for (const tool of alat.rules.flatMap((r) => r.tools)) {
        const k = tool.toLowerCase();
        out[tool] = projectsData
            .filter((p) => p.tech.some((x) => x.toLowerCase().startsWith(k)))
            .map((p) => shortTitle(p.title))
            .filter((v, i, a) => a.indexOf(v) === i);
    }
    return out;
}
