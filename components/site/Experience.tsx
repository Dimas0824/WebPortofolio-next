"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { isStaticMode } from "@/lib/media";
import Split from "./Split";
import { Dot, Rays } from "./ui";

gsap.registerPlugin(ScrollTrigger);

const TIMELINE = [
    {
        kicker: "Magang",
        title: "MIS Intern",
        sub: "Perusahaan manufaktur",
        text: "Ikut mengembangkan sistem pembelian dan persediaan untuk kebutuhan operasional.",
    },
    {
        kicker: "Pendidikan",
        title: "Teknik Informatika",
        sub: "Politeknik Negeri Malang",
        text: "Fokus pada aplikasi web, pengolahan data, dan IoT.",
    },
] as const;

const LANYARD = "M262 92 C 236 30, 150 4, 92 40 C 30 80, 18 220, 70 300 C 110 360, 190 330, 236 180 L 252 96";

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
        const zone = area.current;
        if (!sec || !b || !s || !zone || isStaticMode()) return;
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
            // hanya di area kartu: kartu tidak bergerak saat pengunjung membaca riwayat di kanan
            zone.addEventListener("pointermove", move);
            zone.addEventListener("pointerleave", leave);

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

            return () => {
                zone.removeEventListener("pointermove", move);
                zone.removeEventListener("pointerleave", leave);
            };
        }, sec);
        return () => ctx.revert();
    }, []);

    return (
        <section ref={section} id="pengalaman" aria-labelledby="pengalaman-title" className="relative py-20 md:py-28">
            <div className="wrap">
                <div className="grid items-center gap-10 md:grid-cols-[1.05fr_1fr] md:gap-10">
                    <div ref={area} className="relative">
                        <h2 id="pengalaman-title" className="display h-section relative z-10 text-ivory">
                            <Split text="Pengalaman">
                                <Dot />
                            </Split>
                        </h2>

                        <div data-rv="pop" className="relative mx-auto -mt-1 h-[min(78vw,20rem)] w-full max-w-[20rem] md:-mt-4 md:h-[min(100vw,25rem)] md:max-w-[25rem]">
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
                                        <Image src="/media/samid-badge.webp" alt="Foto kartu identitas Samid" fill sizes="192px" className="object-cover object-top" />
                                    </div>
                                    <Rays className="right-[2%] top-[14%] w-[22%]" />
                                    <p aria-hidden className="display display-wide mt-[8%] text-center text-[clamp(1.6rem,3.2vw,2.3rem)] leading-none text-ivory">
                                        SAMID
                                    </p>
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

                    {/* riwayat: langsung di atas latar, dipisah garis tipis */}
                    <ol className="self-center border-t border-hairline">
                        {TIMELINE.map((t) => (
                            <li key={t.title} data-rv className="border-b border-hairline py-8 md:py-10">
                                <p className="text-[0.78rem] font-extrabold uppercase tracking-[0.2em] text-orange">{t.kicker}</p>
                                <h3 className="mt-2 text-[clamp(1.6rem,2.5vw,2.4rem)] font-extrabold leading-[1.05] tracking-tight text-ivory">{t.title}</h3>
                                <p className="mt-1.5 text-[clamp(1rem,1.2vw,1.15rem)] font-semibold text-ivory/90">{t.sub}</p>
                                <p className="mt-3 max-w-[32rem] text-[1rem] leading-relaxed text-ivory/80">{t.text}</p>
                            </li>
                        ))}
                    </ol>
                </div>
            </div>
        </section>
    );
}
