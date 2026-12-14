"use client";
import { useEffect } from "react";

/**
 * Error tingkat halaman: TIDAK menampilkan apa pun ke pengunjung (keputusan pemilik situs).
 * Coba pulihkan sekali (reset), lalu muat ulang halaman sekali; galat dicatat ke konsol saja.
 */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    useEffect(() => {
        console.error(error);
        const key = "samid-error-retry";
        let n = 0;
        try {
            n = Number(sessionStorage.getItem(key) || "0");
            sessionStorage.setItem(key, String(n + 1));
            setTimeout(() => sessionStorage.removeItem(key), 10000);
        } catch {}
        if (n === 0) reset();
        else if (n === 1) location.reload();
    }, [error, reset]);

    return null;
}
