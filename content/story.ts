/**
 * DIBALIK. — satu cerita, 6 section, satu dunia 3D.
 * Samid = Dimas dibalik (boso walikan Malang). Dua arti: urutan dibalik (masalah dulu, baru kode)
 * dan di balik layar (sistem yang tetap jalan besoknya).
 *
 * Semua copy situs ada di sini (ID utama + EN). Komponen tidak boleh hardcode copy.
 */
import type { Copy, Headline, WorkGroup } from "./types";

const t = (id: string, en: string): Copy => ({ id, en });

export { CHAPTERS, TOTAL, hud } from "./chapters";

/* ───────── 01 / 06 — HALO ───────── */
export const halo = {
    eyebrow: t("HALO — SAYA", "HELLO — ME"),
    headline: [t("Saya Dimas.", "I'm Dimas."), t("Di Malang, dibaca Samid.", "In Malang, it reads Samid.")] as Headline,
    body: t(
        "Full-stack developer yang lebih sering mulai dari pertanyaan daripada dari kode.",
        "A full-stack developer who usually starts with questions rather than code.",
    ),
    roleLeft: t("FULL-STACK DEV", "FULL-STACK DEV"),
    roleRight: t("AIoT", "AIoT"),
    ctaTalk: t("Ngobrol", "Let's talk"),
    ctaHow: t("Lihat cara kerja", "See how I work"),
    hint: t("SCROLL — CERITANYA DIMULAI", "SCROLL — THE STORY BEGINS"),
    flipHint: t("arahkan ke DIMAS", "hover DIMAS"),
};

/* ───────── 02 / 06 — DIBALIK ───────── */
export type FlipCard = { q: Copy; a: Copy; ctx: Copy };
export const cara = {
    headline: [t("Kebanyakan orang mulai dari kode.", "Most people start with code."), t("Saya mulai dari ujungnya.", "I start from the other end.")] as Headline,
    body: t(
        "Siapa yang bakal pakai? Bagian mana yang bikin mereka ribet? Angka mana yang benar-benar penting? Setelah itu jelas, kodenya biasanya tinggal ngikut.",
        "Who's going to use it? Which part makes their day harder? Which number actually matters? Once that's clear, the code usually follows.",
    ),
    front: t("PERTANYAAN", "QUESTION"),
    back: t("KEPUTUSAN", "DECISION"),
    hint: t("arahkan / ketuk kartu untuk membalik", "hover / tap a card to flip it"),
    cards: [
        {
            q: t("Fiturnya mau mulai dari mana?", "Where should the features start?"),
            a: t("Blueprint dulu, baru fitur.", "Blueprint first, features second."),
            ctx: t("Sistem pembelian & persediaan — magang di tim MIS perusahaan manufaktur.", "Purchasing & inventory system — internship with a manufacturer's MIS team."),
        },
        {
            q: t("Perlu tampilkan total transaksi di dashboard?", "Should the dashboard show a transaction total?"),
            a: t("Tidak. Datanya multi-mata uang; angka gabungan malah menyesatkan.", "No. The data is multi-currency; one combined number would mislead."),
            ctx: t("Lebih baik tanpa angka daripada angka yang salah arah.", "No number beats a misleading number."),
        },
        {
            q: t("Rekomendasi magang pakai rumus apa?", "Which formula for internship recommendations?"),
            a: t("Metode keputusan dipilih sesuai kasus: ROC + MULTIMOORA.", "A decision method chosen for the case: ROC + MULTIMOORA."),
            ctx: t("MAGNET — Sistem Informasi Magang.", "MAGNET — internship information system."),
        },
        {
            q: t("Hardware belum siap, terus nunggu?", "Hardware isn't ready — so we wait?"),
            a: t("Bikin simulator digital twin dengan threshold yang identik.", "Build a digital-twin simulator with identical thresholds."),
            ctx: t("FloodWatch — Simulator Digital Twin.", "FloodWatch — digital-twin simulator."),
        },
    ] as FlipCard[],
    /** label fragmen "masalah" di jembatan 3D (01→02) — digambar ke tekstur sekali */
    fragments: {
        sticky: t("revisi lagi?", "revise again?"),
        sheet: t("rekap_final_v7.xlsx", "recap_final_v7.xlsx"),
        invoice: t("INVOICE", "INVOICE"),
        error: t("500 · Server Error", "500 · Server Error"),
        chart: t("naik-turun", "up & down"),
        chat: t("“Mas, sistemnya error lagi”", "“Hey, the system's down again”"),
    },
};

/* ───────── 03 / 06 — HASIL ───────── */
export const hasil = {
    headline: [t("Yang sudah saya balik", "Things I've turned"), t("jadi sistem.", "into systems.")] as Headline,
    body: t(
        "Dikelompokkan berdasarkan masalah yang diselesaikan, bukan bahasa pemrogramannya.",
        "Grouped by the problem they solve, not by programming language.",
    ),
    problem: t("Masalahnya", "The problem"),
    did: t("Yang saya lakukan", "What I did"),
    repo: t("Lihat repo", "View repo"),
    scrollHint: t("← geser / drag →", "← scroll / drag →"),
    groups: [
        { key: "uang", label: t("Uang & transaksi", "Money & transactions") },
        { key: "data", label: t("Data yang bicara", "Data that talks") },
        { key: "fisik", label: t("Dunia fisik", "The physical world") },
        { key: "orang", label: t("Orang & proses", "People & process") },
    ] as { key: WorkGroup; label: Copy }[],
    /** urutan tampil per kelompok (judul persis dari content/projects.ts) */
    order: {
        uang: ["PayTo — Sistem Kasir Toko", "Invoice & Kwitansi Generator", "Sistem Kasir Cafe (CASS)"],
        data: ["IHSG LSTM Forecasting", "Streamlytics Netflix — User Segmentation", "Simple TikTok Post Text Mining", "Uninformed Search Algorithms Comparison"],
        fisik: ["FloodWatch — Dashboard & Analytics", "FloodWatch — Simulator Digital Twin", "FloodWatch — ESP32 Firmware"],
        orang: ["MAGNET — Sistem Informasi Magang", "DiscipLink — Sistem Informasi Tata Tertib", "DiscipLink V2 — Secure MVC Refactor", "Oi!Kerjain — Daily Task Scheduler"],
    } as Record<WorkGroup, string[]>,
};

/* ───────── 04 / 06 — ALAT ───────── */
export type ToolRule = { when: Copy; tools: string[] };
export const alat = {
    headline: [t("Alatnya ikut masalah,", "The tools follow the problem,"), t("bukan sebaliknya.", "not the other way around.")] as Headline,
    body: t(
        "Arahkan ke satu alat untuk melihat di proyek mana ia benar-benar dipakai.",
        "Point at a tool to see which projects actually use it.",
    ),
    usedIn: t("dipakai di", "used in"),
    none: t("arahkan ke satu alat ←", "point at a tool ←"),
    /** nama alat dicocokkan ke field `tech` proyek (awalan, tanpa beda huruf besar) */
    rules: [
        { when: t("Kalau butuh sistem internal yang cepat dan rapi", "When an internal system has to be fast and tidy"), tools: ["Laravel", "Livewire", "MySQL"] },
        { when: t("Kalau UI-nya harus interaktif", "When the UI has to be interactive"), tools: ["Next.js", "React", "Inertia", "Tailwind"] },
        { when: t("Kalau datanya harus bicara", "When the data has to talk"), tools: ["Python", "Pandas", "Scikit-learn", "TensorFlow", "Keras"] },
        { when: t("Kalau menyentuh dunia nyata", "When it touches the real world"), tools: ["ESP32", "PlatformIO", "MQTT"] },
        { when: t("Kalau harus ada di HP", "When it has to live on a phone"), tools: ["Flutter"] },
    ] as ToolRule[],
};

/* ───────── 05 / 06 — ORANGNYA ───────── */
export const orang = {
    headline: [t("Di balik layar,", "Behind the screen,"), t("ada orang Malang biasa.", "just a regular guy from Malang.")] as Headline,
    body: t(
        "Mahasiswa Teknik Informatika di Politeknik Negeri Malang. Sekarang magang di tim MIS sebuah perusahaan manufaktur, ikut membangun sistem pembelian dan persediaan. Skripsi saya memprediksi harga Bitcoin.",
        "Informatics Engineering student at Politeknik Negeri Malang. Currently interning with a manufacturer's MIS team, helping build the purchasing and inventory system. My thesis predicts the price of Bitcoin.",
    ),
    hobby: t(
        "Di luar layar: akuarium koi komet & goldfish di garasi, plus kolam koi. Ternyata kolam juga sistem — airnya dijaga tiap hari, bukan cuma waktu ikannya sakit.",
        "Off screen: a comet-koi & goldfish tank in the garage, plus a koi pond. Turns out a pond is a system too — you look after the water every day, not only when the fish get sick.",
    ),
    card: {
        alias: "SAMID (walikan)",
        status: "MAGANG — MIS",
        role: "INFORMATICS ENG.",
        focus: "WEB & AIoT",
        base: "MALANG [UTC+7]",
    },
    koi: t("Koi — klik untuk membalik arah", "Koi — click to turn it around"),
    pondHint: t("klik kolamnya — koinya balik arah", "click the pond — the koi turn around"),
};

/* ───────── 06 / 06 — NGOBROL ───────── */
export const ngobrol = {
    headline: [t("Punya proses yang ribet?", "Got a messy process?"), t("Ceritakan masalahnya dulu.", "Tell me the problem first.")] as Headline,
    body: t("Kodenya belakangan. Itu urutan yang saya suka.", "The code comes later. That's the order I like."),
    email: t("Kirim email", "Send an email"),
    subject: "Halo Samid — ada masalah yang mau saya ceritakan",
    open: t("Open for collaboration", "Open for collaboration"),
    footer: "Open for collaboration · © 2026 Irsyad Dimas",
};

/** walikan: balik urutan huruf (dipakai easter egg & flip DIMAS→SAMID) */
export const walik = (s: string) => Array.from(s).reverse().join("");
