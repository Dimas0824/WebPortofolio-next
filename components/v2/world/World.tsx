"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useWorldMode } from "@/lib/v2/store";

/**
 * Lapisan dunia 3D (fixed, di belakang semua section). three/R3F di-load DINAMIS hanya saat
 * StoryRuntime menyalakan mode "on" — tidak pernah untuk reduced-motion / tanpa WebGL / tanpa JS.
 * Canvas muncul dengan fade setelah frame pertama siap.
 */
const WorldCanvas = dynamic(() => import("./WorldCanvas"), { ssr: false });

export default function World() {
    const mode = useWorldMode();
    const [ready, setReady] = useState(false);
    useEffect(() => {
        if (mode !== "on") return;
        const id = window.setTimeout(() => setReady(true), 350);
        return () => window.clearTimeout(id);
    }, [mode]);
    if (mode !== "on") return null;
    return (
        <div className={`v2-world ${ready ? "is-ready" : ""}`} aria-hidden="true">
            <WorldCanvas />
            <div className="v2-world-vignette" />
        </div>
    );
}
