/**
 * Data & knob CinematicSequence. Semua angka progress = 0..1 sepanjang section yang di-pin.
 * Teks: ID utama + EN (dipilih dari <html lang>; repo belum punya toggle bahasa).
 */

// ── KNOB ────────────────────────────────────────────────────────────────
/** panjang scroll section ter-pin, dalam persen tinggi viewport */
export const PIN_VH = { desktop: 560, mobile: 400 };
/** inersia scrub GSAP (detik mengejar posisi scroll) */
export const SCRUB = 0.8;
/** Lenis lerp: makin kecil makin "berat" */
export const LENIS_LERP = 0.09;
/** breakpoint set frame mobile (m/) */
export const MOBILE_MAX = 768;

export type Lang = "id" | "en";
type T = Record<Lang, string>;

export type Hotspot = {
  id: string;
  /** judul proyek persis seperti di content/projects.ts (link diambil dari sana) */
  project: string;
  label: T;
  meta: string;
  /** rentang progress kapan titik tampil */
  from: number;
  to: number;
  /** posisi pada FRAME video (0..1, ikut cover-fit). Mode lite memakai jangkar 3D adegan (lihat liteScene.ts). */
  frame: { x: number; y: number };
  /** id jangkar di adegan lite */
  liteAnchor: "chip" | "dashboard" | "twin";
};

export type Chapter = {
  key: string;
  hud: string;
  start: number;
  end: number;
  side: "left" | "right";
  eyebrow: T;
  line1: T;
  line2: T;
  body: T;
};

export const CHAPTERS: Chapter[] = [
  {
    key: "genesis",
    hud: "GENESIS",
    start: 0,
    end: 0.2,
    side: "left",
    eyebrow: { id: "Halo — saya", en: "Hello — I'm" },
    line1: { id: "Saya", en: "I am" },
    line2: { id: "Irsyad Dimas.", en: "Irsyad Dimas." },
    body: {
      id: "Full-stack developer & AIoT. Scroll untuk masuk ke cara saya membangun.",
      en: "Full-stack developer & AIoT. Scroll to step inside how I build.",
    },
  },
  {
    key: "signal",
    hud: "SIGNAL",
    start: 0.26,
    end: 0.48,
    side: "right",
    eyebrow: { id: "Chapter Two — Signal", en: "Chapter Two — Signal" },
    line1: { id: "Semua berawal", en: "It all starts" },
    line2: { id: "dari satu sinyal.", en: "with one signal." },
    body: {
      id: "Sensor, MQTT, firmware ESP32 — data mentah yang belum punya arti.",
      en: "Sensors, MQTT, ESP32 firmware — raw data that means nothing yet.",
    },
  },
  {
    key: "system",
    hud: "SYSTEM",
    start: 0.54,
    end: 0.76,
    side: "left",
    eyebrow: { id: "Chapter Three — System", en: "Chapter Three — System" },
    line1: { id: "Lalu tumbuh", en: "Then it grows" },
    line2: { id: "jadi sistem.", en: "into a system." },
    body: {
      id: "Dashboard, model prediksi, digital twin. FloodWatch dibangun lapis demi lapis.",
      en: "Dashboards, forecasting models, a digital twin. FloodWatch, built layer by layer.",
    },
  },
  {
    key: "impact",
    hud: "IMPACT",
    start: 0.82,
    end: 1,
    side: "right",
    eyebrow: { id: "Chapter Four — Impact", en: "Chapter Four — Impact" },
    line1: { id: "First, solve", en: "First, solve" },
    line2: { id: "the problem.", en: "the problem." },
    body: { id: "Then, write the code.", en: "Then, write the code." },
  },
];

export const QUOTE = {
  text: { id: "First, solve the problem. Then, write the code.", en: "First, solve the problem. Then, write the code." },
  by: "— Irsyad Dimas",
  from: 0.3,
  to: 0.47,
};

export const HOTSPOTS: Hotspot[] = [
  {
    id: "esp32",
    project: "FloodWatch — ESP32 Firmware",
    label: { id: "FloodWatch ESP32 Firmware", en: "FloodWatch ESP32 Firmware" },
    meta: "C++ / PlatformIO",
    from: 0.36,
    to: 0.49,
    frame: { x: 0.5, y: 0.52 },
    liteAnchor: "chip",
  },
  {
    id: "dashboard",
    project: "FloodWatch — Dashboard & Analytics",
    label: { id: "FloodWatch Dashboard", en: "FloodWatch Dashboard" },
    meta: "Next.js 16 / MQTT / Supabase",
    from: 0.58,
    to: 0.75,
    frame: { x: 0.62, y: 0.38 },
    liteAnchor: "dashboard",
  },
  {
    id: "twin",
    project: "FloodWatch — Simulator Digital Twin",
    label: { id: "Digital Twin Simulator", en: "Digital Twin Simulator" },
    meta: "Django / AWS IoT Core",
    from: 0.6,
    to: 0.75,
    frame: { x: 0.4, y: 0.66 },
    liteAnchor: "twin",
  },
];

export const UI: Record<string, T> = {
  scroll: { id: "Scroll untuk mulai ↓", en: "Scroll to begin ↓" },
  skip: { id: "Lewati intro ↓", en: "Skip intro ↓" },
  works: { id: "Lihat Works ↓", en: "See Works ↓" },
  talk: { id: "Ngobrol ↗", en: "Let's talk ↗" },
  loading: { id: "LOADING SEQUENCE", en: "LOADING SEQUENCE" },
  play: { id: "▶ Putar versi sinematik", en: "▶ Play cinematic version" },
};
