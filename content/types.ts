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

export type PortfolioItem = {
    title: string;
    description: string;
    tech: string[];
    link: string;
    category?: string;
    image?: string;
    /** kelompok masalah di section 03 (HASIL) */
    group?: WorkGroup;
    /** satu kalimat: masalah yang diselesaikan (bukan klaim angka) */
    problem?: string;
};

export type WorkGroup = "uang" | "data" | "fisik" | "orang";

/** teks dwibahasa: ID utama, EN untuk toggle bahasa (belum ada sistem bahasa di situs) */
export type Copy = { id: string; en: string };

/** headline 2 baris: baris kedua = penekanan (coral) */
export type Headline = [Copy, Copy];

export type Chapter = {
    n: string;
    id: string;
    hud: string;
    nav?: string;
};

export type ExpertiseGroup = {
    category: string;
    items: string[];
};
