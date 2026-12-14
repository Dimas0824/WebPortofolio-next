import Link from "next/link";
import ConfusedSamid from "@/components/site/ConfusedSamid";

export default function NotFound() {
    return (
        <main className="relative mx-auto grid min-h-[100svh] max-w-[1200px] items-center gap-6 px-6 pb-10 pt-24 md:grid-cols-[1.1fr_1fr] md:pt-0">
            <div className="order-2 text-center md:order-1 md:text-left">
                <h1 className="sr-only">Halaman tidak ditemukan</h1>
                <p aria-hidden className="display text-[clamp(4.5rem,13vw,9rem)] leading-[0.85] text-ivory">
                    Salah
                    <br />
                    jalan<span className="text-orange">?</span>
                </p>
                <p className="mt-5 text-lg font-semibold text-ivory/80">Samid juga bingung. Halaman yang kamu cari tidak ada di sini.</p>
                <Link href="/" className="pill pill-cta mt-8 px-7 py-3 text-base">
                    Kembali ke beranda
                </Link>
            </div>
            <ConfusedSamid className="order-1 mx-auto aspect-[9/16] h-[min(56svh,560px)] md:order-2" />
        </main>
    );
}
