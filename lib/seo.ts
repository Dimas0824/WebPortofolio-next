import profile from "@/content/profile";
import skills from "@/content/skills";
import { getWorks } from "@/lib/data";
import { SITE_URL } from "@/lib/site-url";

export const SITE_NAME = "Irsyad Dimas";
export const SITE_TITLE = `${SITE_NAME} · Full-Stack Developer (Web, Data & AIoT)`;
export const SITE_DESCRIPTION =
  "Portofolio Irsyad Dimas, full-stack developer asal Indonesia: aplikasi web Laravel & Next.js, sistem internal, dashboard IoT (FloodWatch), dan machine learning terapan.";

export const SITE_KEYWORDS = [
  "Irsyad Dimas",
  "Muhammad Irsyad Dimas Abdillah",
  "Samid",
  "portofolio developer",
  "full-stack developer Indonesia",
  "web developer Indonesia",
  "Laravel developer",
  "Next.js developer",
  "AIoT",
  "IoT ESP32",
  "machine learning",
  "data science",
  "Informatics Engineering",
];

/** sameAs wajib berisi URL profil, bukan email */
const SAME_AS = [profile.contacts.github, profile.contacts.linkedin, profile.contacts.instagram].filter(
  (u): u is string => !!u && /^https?:\/\//.test(u),
);

const KNOWS_ABOUT = Array.from(new Set([...(profile.passion ?? []), ...Object.values(skills).flat()]));

export function buildJsonLd() {
  const personId = `${SITE_URL}/#person`;
  const works = getWorks();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        inLanguage: "id-ID",
        publisher: { "@id": personId },
      },
      {
        "@type": "Person",
        "@id": personId,
        name: SITE_NAME,
        alternateName: ["Muhammad Irsyad Dimas Abdillah", "Samid"],
        jobTitle: "Full-stack Developer",
        description: profile.bio,
        url: SITE_URL,
        image: `${SITE_URL}/images/profile/IMG_20260109_132330.jpg.webp`,
        email: `mailto:${profile.contacts.email}`,
        nationality: { "@type": "Country", name: "Indonesia" },
        knowsAbout: KNOWS_ABOUT,
        sameAs: SAME_AS,
      },
      {
        "@type": "ProfilePage",
        "@id": `${SITE_URL}/#profilepage`,
        url: SITE_URL,
        name: SITE_TITLE,
        description: SITE_DESCRIPTION,
        inLanguage: "id-ID",
        isPartOf: { "@id": `${SITE_URL}/#website` },
        mainEntity: { "@id": personId },
        hasPart: {
          "@type": "ItemList",
          name: "Proyek pilihan",
          itemListElement: works.map((w, i) => ({
            "@type": "ListItem",
            position: i + 1,
            item: {
              "@type": "SoftwareSourceCode",
              name: w.title,
              description: w.description,
              codeRepository: w.link.replace(/\.git$/, ""),
              programmingLanguage: w.tech,
              author: { "@id": personId },
            },
          })),
        },
      },
    ],
  };
}

/** JSON aman untuk <script>: cegah `</script>` di data menutup tag lebih awal */
export function serializeJsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
