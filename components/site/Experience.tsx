"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { isStaticMode } from "@/lib/media";
import Split from "./Split";
import { Dot, Glint, Rays } from "./ui";

gsap.registerPlugin(ScrollTrigger);

const TIMELINE = [
    {
        kicker: "Magang",
        title: "MIS Intern",
        sub: "Perusahaan manufaktur",
        text: "Ikut membangun sistem pembelian dan persediaan.",
        chips: ["Sistem pembelian", "Persediaan", "Sistem internal"],
        icon: "work",
    },
    {
        kicker: "Pendidikan",
        title: "Teknik Informatika",
        sub: "Politeknik Negeri Malang",
        text: "Fokus di aplikasi web, eksperimen data, dan IoT.",
        chips: ["Aplikasi web", "Data", "IoT"],
        icon: "study",
    },
] as const;

const LANYARD = "M262 92 C 236 30, 150 4, 92 40 C 30 80, 18 220, 70 300 C 110 360, 190 330, 236 180 L 252 96";

function Icon({ kind }: { kind: "work" | "study" }) {
    return kind === "work" ? (
        <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="7" width="18" height="13" rx="2.5" />
            <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18" />
        </svg>
    ) : (
        <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m2 9 10-5 10 5-10 5Z" />
            <path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v5" />
        </svg>
    );
}

export default function Experience() {
    const section = useRef<HTMLElement>(null);
    const area = useRef<HTMLDivElement>(null);
    const badge = useRef<HTMLDivElement>(null);
    const strap = useRef<HTMLDivElement>(null);
    const stamp = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const sec = section.current;
        const b = badge.current;
        const s = strap.current;
        if (!sec || !b || !s || isStaticMode()) return;
        const ctx = gsap.context(() => {
            // badge berayun mengikuti kursor (berporos di klip); tali ikut bergeser sedikit
            gsap.set(b, { transformPerspective: 900, transformOrigin: "55% 0%" });
            const q = {
                rot: gsap.quickTo(b, "rotation", { duration: 1.2, ease: "elastic.out(1, 0.35)" }),
                ry: gsap.quickTo(b, "rotationY", { duration: 0.9, ease: "power3.out" }),
                rx: gsap.quickTo(b, "rotationX", { duration: 0.9, ease: "power3.out" }),
                x: gsap.quickTo(b, "x", { duration: 0.9, ease: "power3.out" }),
                sx: gsap.quickTo(s, "x", { duration: 1.1, ease: "power3.out" }),
            };
            const move = (e: PointerEvent) => {
                const r = area.current?.getBoundingClientRect();
                if (!r) return;
                const nx = gsap.utils.clamp(-1, 1, ((e.clientX - r.left) / r.width) * 2 - 1);
                const ny = gsap.utils.clamp(-1, 1, ((e.clientY - r.top) / r.height) * 2 - 1);
                q.rot(-nx * 8);
                q.ry(nx * 14);
                q.rx(-ny * 9);
                q.x(nx * 12);
                q.sx(nx * 6);
            };
            const leave = () => {
                q.rot(0);
                q.ry(0);
                q.rx(0);
                q.x(0);
                q.sx(0);
            };
            sec.addEventListener("pointermove", move);
            sec.addEventListener("pointerleave", leave);

            // stempel "INTERN" dihentakkan ke badge, badge ikut terguncang
            if (stamp.current) {
                gsap.set(stamp.current, { autoAlpha: 0 });
                ScrollTrigger.create({
                    trigger: area.current,
                    start: "top 55%",
                    once: true,
                    onEnter: () => {
                        gsap.timeline({ delay: 0.5 })
                            .fromTo(stamp.current, { autoAlpha: 0, scale: 2.6, rotate: -34 }, { autoAlpha: 1, scale: 1, rotate: -14, duration: 0.42, ease: "power4.in" })
                            .fromTo(b, { y: 0 }, { y: 7, duration: 0.08, yoyo: true, repeat: 1, ease: "power1.out" })
                            .fromTo(b, { rotation: -6 }, { rotation: 0, duration: 1.2, ease: "elastic.out(1, 0.3)" }, "<");
                    },
                });
            }

            // kartu linimasa: node menyala saat kartu melewati tengah layar
            gsap.utils.toArray<HTMLElement>("[data-tl]").forEach((card) => {
                ScrollTrigger.create({
                    trigger: card,
                    start: "top 62%",
                    end: "bottom 38%",
                    toggleClass: { targets: card, className: "is-on" },
                });
            });

            return () => {
                sec.removeEventListener("pointermove", move);
                sec.removeEventListener("pointerleave", leave);
            };
        }, sec);
        return () => ctx.revert();
    }, []);

    return (
        <section ref={section} id="pengalaman" aria-labelledby="pengalaman-title" className="relative py-20 md:py-28">
            <div aria-hidden className="exp-dots pointer-events-none absolute inset-0 -z-10" />
            <div className="mx-auto max-w-[1440px] px-5 md:px-10">
                <div className="grid gap-12 md:grid-cols-[1.05fr_1fr] md:gap-10">
                    <div ref={area} className="relative">
                        <h2 id="pengalaman-title" className="display h-section relative z-10 text-ivory">
                            <Split text="Pengalaman">
                                <Dot />
                            </Split>
                        </h2>

                        <div data-rv="pop" className="relative mx-auto -mt-1 h-[min(100vw,25rem)] w-full max-w-[25rem] md:-mt-4">
                            <Glint className="left-[8%] top-[34%]" size={22} />
                            <Glint className="bottom-[10%] right-[8%]" size={20} delay={1.5} />
                            <div ref={strap} className="absolute inset-0">
                                <svg aria-hidden viewBox="0 0 400 420" className="absolute inset-0 h-full w-full overflow-visible">
                                    <defs>
                                        <pattern id="weave" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
                                            <rect width="8" height="8" fill="#ff6035" />
                                            <rect width="4" height="8" fill="#f2552b" />
                                        </pattern>
                                    </defs>
                                    <path d={LANYARD} fill="none" stroke="#b8401f" strokeWidth="38" strokeLinecap="round" transform="translate(4 8)" opacity=".45" />
                                    <path d={LANYARD} fill="none" stroke="url(#weave)" strokeWidth="34" strokeLinecap="round" />
                                    <path d={LANYARD} fill="none" stroke="#ffb08f" strokeWidth="2" strokeDasharray="3 5" opacity=".55" transform="translate(-9 -6)" />
                                </svg>
                            </div>

                            <div ref={badge} className="absolute left-[40%] top-[17%] w-[48%] max-w-[12rem]">
                                <div aria-hidden className="relative mx-auto -mb-4 h-12 w-9">
                                    <div className="absolute left-1/2 top-0 h-7 w-9 -translate-x-1/2 rounded-[8px] border-4 border-[#9aa3a5] [border-bottom-color:transparent]" />
                                    <div className="absolute left-1/2 top-5 h-9 w-6 -translate-x-1/2 rounded-[6px] bg-[linear-gradient(90deg,#7c8587,#dfe4e3_45%,#9aa3a5_60%,#6b7476)] shadow-[0_4px_10px_rgb(0_0_0/0.35)]">
                                        <div className="mx-auto mt-2.5 h-2.5 w-2.5 rounded-full bg-[radial-gradient(circle_at_35%_35%,#f2f4f3,#7c8587)]" />
                                    </div>
                                </div>
                                <div className="navcard relative rounded-[18px] p-[9%] pt-[12%]">
                                    <div aria-hidden className="mx-auto -mt-[6%] mb-[8%] h-2.5 w-[30%] rounded-full bg-black/40 shadow-[inset_0_2px_3px_rgb(0_0_0/0.6)]" />
                                    <div className="relative aspect-[448/470] overflow-hidden rounded-[14px] bg-[radial-gradient(circle_at_50%_30%,#fff6e1,#efdcb8)]">
                                        <Image src="/media/samid-badge.webp" alt="Foto badge Samid" fill sizes="192px" className="object-cover object-top" />
                                    </div>
                                    <Rays className="right-[2%] top-[14%] w-[22%]" />
                                    <p className="display display-wide mt-[8%] text-center text-[clamp(1.6rem,3.2vw,2.3rem)] leading-none text-ivory">SAMID</p>
                                    <div aria-hidden className="barcode mx-auto mt-[6%] h-7 w-[86%] text-ivory opacity-90" />
                                    <div aria-hidden className="pointer-events-none absolute inset-0 rounded-[18px] bg-[linear-gradient(115deg,transparent_30%,rgb(255_255_255/0.12)_45%,transparent_60%)]" />
                                    {/* stempel */}
                                    <div
                                        ref={stamp}
                                        aria-hidden
                                        className="stamp display display-wide pointer-events-none absolute -right-[22%] top-[48%] z-10 rotate-[-14deg] rounded-[8px] border-[3px] border-orange px-2.5 py-1 text-[clamp(1rem,2vw,1.4rem)] leading-none text-orange"
                                    >
                                        Intern ✓
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <ol className="relative self-center md:pl-4">
                        <span aria-hidden className="absolute bottom-8 left-[19px] top-8 w-px bg-ivory/15 md:left-[35px]" />
                        <span aria-hidden data-draw className="absolute bottom-8 left-[19px] top-8 w-px bg-orange/80 md:left-[35px]" />
                        {TIMELINE.map((t) => (
                            <li key={t.title} data-rv className="relative pb-6 pl-14 last:pb-0 md:pl-16">
                                <div data-tl className="tl-card group relative rounded-[20px] border border-hairline bg-petrol-hi/35 p-5 backdrop-blur-[2px] transition-[border-color,background-color,transform] duration-500 ease-out-expo hover:-translate-y-1 md:p-6">
                                    <span aria-hidden className="tl-node absolute -left-[56.5px] top-6 grid h-10 w-10 place-items-center rounded-full border-2 border-orange bg-petrol text-orange md:-left-[64.5px]">
                                        <Icon kind={t.icon} />
                                    </span>
                                    <p className="text-[0.78rem] font-extrabold uppercase tracking-[0.2em] text-orange">{t.kicker}</p>
                                    <h3 className="mt-1 text-[clamp(1.6rem,2.5vw,2.4rem)] font-extrabold leading-[1.05] tracking-tight text-ivory">{t.title}</h3>
                                    <p className="mt-1 text-[clamp(1rem,1.2vw,1.15rem)] font-semibold text-ivory/90">{t.sub}</p>
                                    <p className="mt-2 max-w-[30rem] text-[0.95rem] text-ivory/70">{t.text}</p>
                                    <ul className="mt-4 flex flex-wrap gap-2" aria-label="Fokus">
                                        {t.chips.map((c) => (
                                            <li key={c} className="rounded-full border border-hairline bg-petrol/50 px-3 py-1 text-[0.78rem] font-bold text-ivory/85">
                                                {c}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </li>
                        ))}
                    </ol>
                </div>
            </div>

        </section>
    );
}
