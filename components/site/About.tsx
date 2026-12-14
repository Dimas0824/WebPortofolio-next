"use client";
import Image from "next/image";
import { useState } from "react";
import profile from "@/content/profile";
import Split from "./Split";
import { ArrowFlip, ArrowNE, Glint, Rays } from "./ui";

export default function About() {
    const [flipped, setFlipped] = useState(false);

    return (
        <section id="tentang" aria-labelledby="tentang-title" className="relative mx-auto max-w-[1280px] px-5 py-20 md:px-10 md:py-28">
            <div className="grid items-center gap-14 md:grid-cols-[42fr_58fr] md:gap-12 lg:gap-20">
                {/* polaroid: depan = foto, belakang = "Di balik Samid" */}
                <div data-rv="pop" className="relative mx-auto w-[min(78vw,21rem)] md:mx-0 md:ml-auto md:w-full md:max-w-[24rem]">
                    <Rays className="-right-4 -top-9 w-16 md:-right-7 md:-top-10 md:w-[4.5rem]" />
                    <div className="flip-scene relative -rotate-[5deg] transition-transform duration-700 ease-spring hover:-rotate-[3deg]">
                        <button
                            type="button"
                            onClick={() => setFlipped((f) => !f)}
                            aria-pressed={flipped}
                            aria-label={flipped ? "Balik ke foto Samid" : "Balik foto: lihat sisi belakang"}
                            className="block w-full cursor-pointer text-left"
                        >
                            <div className="flip-card relative grid" data-flipped={flipped}>
                                {/* depan */}
                                <div className="flip-face paper relative col-start-1 row-start-1 rounded-[6px] p-[5.5%] pb-[22%]">
                                    <div className="relative aspect-[96/105] overflow-hidden rounded-[2px] bg-petrol-hi shadow-[inset_0_0_0_1px_rgb(0_0_0/0.15)]">
                                        <Image
                                            src="/media/samid-polaroid.webp"
                                            alt="Close-up Samid tersenyum sambil menoleh, bertopi terbalik dan berkacamata"
                                            fill
                                            sizes="(min-width: 768px) 384px, 78vw"
                                            className="object-cover"
                                        />
                                        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(135deg,rgb(255_240_200/0.12),transparent_40%,rgb(0_0_0/0.12))]" />
                                    </div>
                                    <p aria-hidden className="absolute bottom-[5.5%] left-[12%] -rotate-[6deg] font-hand text-[clamp(2rem,3.6vw,2.7rem)] leading-none text-[#1c2a31]">
                                        Samid
                                        <svg viewBox="0 0 200 20" className="-mt-1 ml-[8%] block w-[92%] text-[#1c2a31]" fill="none">
                                            <path d="M2 14 C 50 4, 120 2, 198 9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                                        </svg>
                                    </p>
                                </div>
                                {/* belakang */}
                                <div className="flip-face flip-back paper relative col-start-1 row-start-1 rounded-[6px] p-[5.5%] pb-[22%]">
                                    <div className="relative aspect-[96/105] overflow-hidden rounded-[2px] bg-petrol">
                                        <Image
                                            src="/media/samid-dibalik.webp"
                                            alt="Topi hitam terbalik berlogo D dan kacamata bulat melayang"
                                            fill
                                            sizes="(min-width: 768px) 384px, 78vw"
                                            className="object-cover"
                                            loading="lazy"
                                        />
                                    </div>
                                    <p className="absolute bottom-[6.5%] left-[9%] right-[6%] -rotate-[3deg] font-hand text-[clamp(1.35rem,2.4vw,1.8rem)] leading-none text-[#1c2a31]">
                                        Samid itu Dimas <span className="text-orange">dibalik</span>.
                                    </p>
                                </div>
                            </div>
                        </button>
                        <span aria-hidden className="tape pointer-events-none absolute left-[26%] top-[-3.5%] h-[9%] w-[36%] -rotate-[4deg]" />
                    </div>
                    <Glint className="-bottom-6 right-[12%]" size={26} delay={0.6} />
                    <p className="mt-6 flex items-center justify-center gap-2 text-[0.8rem] font-semibold text-muted md:justify-start md:pl-4" aria-live="polite">
                        <ArrowFlip /> {flipped ? "Ketuk lagi untuk kembali" : "Ketuk foto untuk membalik"}
                    </p>
                </div>

                <div className="relative">
                    <Glint className="-top-6 right-[6%] hidden md:block" size={30} delay={1.4} />
                    <h2 id="tentang-title" className="display h-section text-ivory">
                        <Split text="Panggil aja" />
                        <span className="relative block w-fit">
                            <Split text="Samid." />
                            <svg aria-hidden viewBox="0 0 440 30" preserveAspectRatio="none" className="absolute -bottom-[0.16em] left-0 h-[0.16em] w-[102%] text-orange">
                                <path
                                    d="M3 18 C 60 9, 160 8, 250 11 S 400 16, 437 10 L 436 19 C 380 23, 300 18, 230 19 S 70 25, 5 26 Z"
                                    fill="currentColor"
                                />
                            </svg>
                        </span>
                    </h2>
                    <div data-rv className="mt-9 max-w-[30rem] space-y-4 text-[clamp(1.02rem,1.25vw,1.2rem)] font-medium leading-[1.55] text-ivory/90">
                        <p>Saya Irsyad Dimas, mahasiswa Teknik Informatika di Politeknik Negeri Malang.</p>
                        <p>Saya suka bikin aplikasi web dan bereksperimen dengan data dan IoT.</p>
                    </div>
                    <div data-rv className="mt-8 flex gap-8 text-[clamp(1rem,1.15vw,1.1rem)]">
                        <a href={profile.contacts.github} target="_blank" rel="noopener noreferrer" className="link-u">
                            GitHub <ArrowNE />
                        </a>
                        <a href={profile.contacts.linkedin} target="_blank" rel="noopener noreferrer" className="link-u">
                            LinkedIn <ArrowNE />
                        </a>
                    </div>
                </div>
            </div>
        </section>
    );
}
