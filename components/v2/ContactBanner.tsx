import profile from "@/content/profile";
import { V2Maskot } from "./ui";
import CopyButton from "./CopyButton";
import CineSection from "@/components/cinematic/CineSection";
import Words from "@/components/cinematic/Words";
import { IconMail, IconGithub, IconLinkedin, IconInstagram } from "./icons";

const TILES = [
  { href: `mailto:${profile.contacts.email}`, label: "Email", Icon: IconMail },
  { href: profile.contacts.github, label: "GitHub", Icon: IconGithub },
  { href: profile.contacts.linkedin, label: "LinkedIn", Icon: IconLinkedin },
  { href: profile.contacts.instagram, label: "Instagram", Icon: IconInstagram },
];

export default function ContactBanner() {
  return (
    <CineSection id="kontak" chapter={7} scene="dusk" pin={1} className="flex min-h-screen flex-col justify-center px-4 py-24">
      <div
        className="cine-glass relative mx-auto w-full max-w-[1180px] overflow-hidden rounded-[24px] px-5 py-8 md:px-8"
      >
        <p className="font-v2-mono text-[11px] uppercase tracking-[.28em] text-v2-sun">Chapter Eight — Contact</p>
        <div className="mt-8 grid items-center gap-8 md:grid-cols-[1.2fr_1fr]">
          <div>
            <h2 className="font-v2-display text-[clamp(2.2rem,4.8vw,3.8rem)] font-black uppercase leading-[.92] text-v2-ink">
              <span className="block"><Words text="Terima kasih" /></span>
              <span className="block"><Words text="sudah mampir." accent /></span>
            </h2>
            <p data-step="1" className="mt-5 max-w-lg leading-relaxed text-v2-muted">
              Salam kenal, saya Irsyad — terbuka untuk kolaborasi, kerja, atau
              sekadar ngobrol teknis.
            </p>
            <p className="mt-4 font-v2-mono text-[11px] italic text-v2-muted">
              &ldquo;{profile.philosophy}&rdquo;
            </p>
            <div data-step="2" className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <a
                data-magnetic
                href={`mailto:${profile.contacts.email}?subject=Halo%20dari%20portofolio`}
                className="v2-notch inline-flex items-center gap-2 bg-v2-coral px-8 py-3.5 font-v2-display text-lg font-black uppercase text-v2-canvas transition-transform hover:-translate-y-0.5"
              >
                <IconMail className="h-5 w-5" /> Kirim email{" "}
                <span aria-hidden>↗</span>
              </a>
              <CopyButton email={profile.contacts.email} />
            </div>
          </div>
          <div data-reveal="section" data-step="2" className="relative flex flex-col items-center">
            <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-v2-hairline px-4 py-2 font-v2-mono text-[11px] uppercase text-v2-muted">
              Open for collaboration
            </span>
            <span className="v2-sm-wave">
              <V2Maskot
                flip
                alt="Maskot Irsyad Dimas melambaikan tangan"
                className="w-[min(30vw,150px)] v2-float"
              />
            </span>
            <div className="mt-4 grid grid-cols-4 gap-3">
              {TILES.filter((t) => t.href).map(({ href, label, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target={label === "Email" ? undefined : "_blank"}
                  rel={label === "Email" ? undefined : "noopener noreferrer"}
                  aria-label={label}
                  data-magnetic
                  className="grid h-12 w-12 place-items-center rounded-[12px] border-[1.5px] border-v2-hairline text-v2-ink transition-transform hover:-translate-y-0.5 hover:border-v2-ink/60"
                >
                  <Icon className="h-5 w-5" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </CineSection>
  );
}
