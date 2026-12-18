/**
 * Riwayat singkat untuk seksi Pengalaman. Satu sumber untuk teks HTML dan isi dua sisi kartu ID.
 * Sengaja tanpa nomor identitas, tahun, atau nama perusahaan yang belum dikonfirmasi.
 */
export type BadgeSide = "magang" | "pendidikan";

export type ExperienceEntry = {
    side: BadgeSide;
    kicker: string;
    title: string;
    sub: string;
    text: string;
    /** baris peran di kartu ID */
    role: string;
    /** baris kecil di bawah peran (opsional) */
    note?: string;
};

export const EXPERIENCE: readonly ExperienceEntry[] = [
    {
        side: "magang",
        kicker: "Magang",
        title: "MIS Intern",
        sub: "Perusahaan manufaktur",
        text: "Ikut mengembangkan sistem pembelian dan persediaan untuk kebutuhan operasional.",
        role: "MIS Intern",
    },
    {
        side: "pendidikan",
        kicker: "Pendidikan",
        title: "Teknik Informatika",
        sub: "Politeknik Negeri Malang",
        text: "Fokus pada aplikasi web, pengolahan data, dan IoT.",
        role: "Mahasiswa",
        note: "Teknik Informatika · Polinema",
    },
] as const;

export const BADGE_NAME = ["Irsyad", "Dimas"] as const;

/** foto per sisi (aset asli): magang = setengah badan menoleh (seperti referensi), mahasiswa = potret depan */
export const BADGE_PHOTO: Record<BadgeSide, string> = {
    magang: "/media/samid-polaroid.webp",
    pendidikan: "/media/samid-badge.webp",
};
