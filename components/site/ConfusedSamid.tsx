"use client";
import { useEffect, useState } from "react";
import { isMotionPaused } from "@/lib/mascot";
import { canPlayMascot, isStaticMode } from "@/lib/media";
import AlphaVideo from "./AlphaVideo";
import Safe from "./Safe";

const STILL = "/media/samid-bingung.webp";

/** Samid garuk kepala sambil memegang laptop (halaman 404). Video loop transparan, fallback gambar diam. */
export default function ConfusedSamid({ className = "" }: { className?: string }) {
    const [video, setVideo] = useState(false);
    useEffect(() => setVideo(!isStaticMode() && canPlayMascot()), []);
    // eslint-disable-next-line @next/next/no-img-element
    const still = <img src={STILL} alt="" className="absolute inset-0 h-full w-full object-contain object-bottom" />;
    return (
        <div aria-hidden className={`relative ${className}`}>
            {video ? (
                <Safe fallback={still}>
                    <AlphaVideo src="/media/samid-bingung.mp4" poster={STILL} autoPlay={!isMotionPaused()} loop className="absolute inset-0" />
                </Safe>
            ) : (
                still
            )}
        </div>
    );
}
