"use client";
import { Component, type ReactNode } from "react";

/**
 * Pembatas error per bagian: bila komponen di dalamnya gagal (WebGL, video, animasi),
 * bagian itu saja yang disembunyikan diam-diam (atau diganti `fallback`), halaman tetap utuh.
 */
export default class Safe extends Component<{ children: ReactNode; fallback?: ReactNode }, { failed: boolean }> {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    componentDidCatch(error: unknown) {
        if (process.env.NODE_ENV !== "production") console.warn("[Safe] bagian disembunyikan karena error:", error);
    }

    render() {
        return this.state.failed ? (this.props.fallback ?? null) : this.props.children;
    }
}
