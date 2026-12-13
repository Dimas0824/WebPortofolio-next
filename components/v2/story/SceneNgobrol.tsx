import profile from "@/content/profile";
import { ngobrol, CHAPTERS, TOTAL } from "@/content/story";
import { V2Maskot } from "../ui";
import CopyButton from "../CopyButton";
import { IconMail, IconGithub, IconLinkedin, IconInstagram } from "../icons";
import Words from "./Words";

const TILES = [
    { href: `mailto:${profile.contacts.email}`, label: "Email", Icon: IconMail },
    { href: profile.contacts.github, label: "GitHub", Icon: IconGithub },
    { href: profile.contacts.linkedin, label: "LinkedIn", Icon: IconLinkedin },
    { href: profile.contacts.instagram, label: "Instagram", Icon: IconInstagram },
];

/** 06 / 06 — NGOBROL. Benang 3D tiba lurus di cakrawala; di DOM ia jadi garis bawah tombol email. */
export default function SceneNgobrol() {
    const c = CHAPTERS[5];
    return (
        <section id="kontak" data-chapter="5" className="relative py-28 md:py-40">
            <div className="v2-glass relative mx-auto max-w-[1180px] overflow-hidden rounded-[24px] border border-v2-hairline px-5 py-9 md:px-10 md:py-12">
                <p className="font-v2-mono text-xs uppercase tracking-[.2em] text-v2-sun">
                    {c.n} / {TOTAL} — {c.hud}
                </p>
                <div className="mt-8 grid items-center gap-10 md:grid-cols-[1.25fr_1fr]">
                    <div>
                        <h2 data-words="" className="font-v2-display text-[clamp(2.2rem,5vw,4rem)] font-black uppercase leading-[.92] text-v2-ink">
                            <Words text={ngobrol.headline[0].id} className="block" />
                            <Words text={ngobrol.headline[1].id} className="block text-v2-coral" />
                        </h2>
                        <p className="mt-5 max-w-lg text-lg leading-relaxed text-v2-muted" data-fade>
                            {ngobrol.body.id}
                        </p>
                        <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
                            <span className="v2-underline relative inline-flex" data-thread-end>
                                <a
                                    href={`mailto:${profile.contacts.email}?subject=${encodeURIComponent(ngobrol.subject)}`}
                                    className="v2-notch relative inline-flex items-center justify-center gap-2 bg-v2-coral px-8 py-3.5 font-v2-display text-lg font-black uppercase text-v2-canvas transition-transform hover:-translate-y-0.5"
                                >
                                    <IconMail className="h-5 w-5" /> {ngobrol.email.id} <span aria-hidden>↗</span>
                                </a>
                            </span>
                            <CopyButton email={profile.contacts.email} />
                        </div>
                    </div>
                    <div className="relative flex flex-col items-center">
                        <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-v2-hairline px-4 py-2 font-v2-mono text-[11px] uppercase text-v2-muted">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden /> {ngobrol.open.id}
                        </span>
                        <V2Maskot flip alt="Maskot Irsyad Dimas (versi cermin) menyapa" className="v2-float v2-wave w-[min(32vw,160px)]" />
                        <div className="mt-5 grid grid-cols-4 gap-3">
                            {TILES.filter((t) => t.href).map(({ href, label, Icon }) => (
                                <a
                                    key={label}
                                    href={href}
                                    target={label === "Email" ? undefined : "_blank"}
                                    rel={label === "Email" ? undefined : "noopener noreferrer"}
                                    aria-label={label}
                                    className="grid h-12 w-12 place-items-center rounded-[12px] border-[1.5px] border-v2-hairline text-v2-ink transition-transform hover:-translate-y-0.5 hover:border-v2-ink/60"
                                >
                                    <Icon className="h-5 w-5" />
                                </a>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
