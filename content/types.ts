export type ContactInfo = {
    email: string;
    instagram?: string;
    linkedin?: string;
    github?: string;
};

export type Profile = {
    name: string;
    title: string;
    bio: string;
    education?: string;
    passion?: string[];
    philosophy?: string;
    contacts: ContactInfo;
    /** Optional array of image URLs used in hero/profile carousel */
    images?: string[];
};

export type Skills = Record<string, string[]>;

/** Kelompok teknologi, dipakai indeks Teknologi untuk menautkan ke proyek terkait. */
export type TechGroup = "web" | "db" | "ai" | "iot";

/** Gaya pratinjau kartu proyek unggulan (miniatur UI berkode, bukan ilustrasi palsu). */
export type PreviewKind = "flood" | "pos" | "magnet";

export type PortfolioItem = {
    title: string;
    /** Nama pendek untuk kartu, mis. "FloodWatch". */
    short?: string;
    /** Satu frasa ringkas di bawah nama kartu, mis. "Pemantauan banjir". */
    tagline?: string;
    description: string;
    tech: string[];
    link: string;
    category?: string;
    groups?: TechGroup[];
    preview?: PreviewKind;
    /** Screenshot asli (opsional). Bila diisi, menggantikan pratinjau berkode. */
    image?: string;
    /** Beberapa screenshot asli (opsional) -> thumbnail di detail. */
    images?: string[];
    /** Peran di proyek (opsional; baris disembunyikan bila kosong). */
    role?: string;
    /** URL demo publik (opsional; tombol hanya tampil bila valid). */
    demo?: string;
};

export type ExpertiseGroup = {
    category: string;
    items: string[];
};
