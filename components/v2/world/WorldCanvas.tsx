"use client";
/**
 * Dunia DIBALIK — SATU <Canvas> full-screen di belakang seluruh halaman (chunk dinamis, ssr:false).
 * Scroll → worldStore.w (posisi di rute) → kamera terbang (diredam eksponensial = mulus walau input
 * scroll kasar) + parallax mouse halus. Tiap adegan hanya dirender saat kamera dekat (visible=false di luar).
 */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { worldStore } from "@/lib/v2/store";
import { FOV, LAST, camCurve, fog, lookCurve, sm } from "./route";
import Thread from "./Thread";
import Dust from "./Dust";
import Fragments from "./Fragments";
import City from "./City";
import Constellation from "./Constellation";
import Layar from "./Layar";
import Horizon from "./Horizon";

export const WORLD = {
    /** redaman kamera (lebih besar = lebih cepat menyusul scroll) */
    follow: 3.4,
    /** parallax mouse (unit world) */
    parallax: 0.35,
    dpr: [1, 1.5] as [number, number],
};

function Rig() {
    const cur = useRef(worldStore.get().w);
    const prevW = useRef(worldStore.get().w);
    const speed = useRef(0);
    const mouse = useRef(new THREE.Vector2());
    const sm2 = useRef(new THREE.Vector2());
    const tmp = useMemo(() => ({ p: new THREE.Vector3(), l: new THREE.Vector3(), bg: new THREE.Color() }), []);
    const { scene } = useThree();
    useEffect(() => {
        const fine = window.matchMedia("(pointer: fine)").matches;
        if (!fine) return;
        const on = (e: PointerEvent) => mouse.current.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
        window.addEventListener("pointermove", on, { passive: true });
        return () => window.removeEventListener("pointermove", on);
    }, []);
    useFrame((s, dt) => {
        const { w, p } = worldStore.get();
        const k = 1 - Math.exp(-Math.min(dt, 0.05) * WORLD.follow);
        cur.current += (w - cur.current) * k;
        const t = Math.min(1, Math.max(0, cur.current / LAST));
        camCurve.getPoint(t, tmp.p);
        lookCurve.getPoint(t, tmp.l);
        // parallax: nol saat fragmen dipetakan ke kartu DOM (proyeksi harus presisi)
        const lock = Math.abs(cur.current - 1) < 0.08 ? sm(0.6, 0.72, p[1]) : 0;
        sm2.current.lerp(mouse.current, k);
        const amt = WORLD.parallax * (1 - lock);
        tmp.p.x += sm2.current.x * amt;
        tmp.p.y -= sm2.current.y * amt * 0.6;
        // napas halus saat diam
        tmp.p.y += Math.sin(s.clock.elapsedTime * 0.5) * 0.06 * (1 - lock);
        s.camera.position.copy(tmp.p);
        s.camera.lookAt(tmp.l);
        // terbang: FOV melebar & kamera miring sesuai kecepatan (nol saat terkunci ke kartu DOM)
        const vel = (cur.current - prevW.current) / Math.max(dt, 1e-3);
        prevW.current = cur.current;
        speed.current += (vel - speed.current) * k;
        const free = 1 - lock;
        const cam = s.camera as THREE.PerspectiveCamera;
        const fov = FOV + Math.min(14, Math.abs(speed.current) * 9) * free;
        if (Math.abs(cam.fov - fov) > 0.01) {
            cam.fov = fov;
            cam.updateProjectionMatrix();
        }
        cam.rotateZ(Math.max(-0.16, Math.min(0.16, speed.current * 0.11)) * free * Math.sin(cur.current * Math.PI));
        // kabut menyesuaikan adegan: kota & layar lebih dalam, cakrawala lebih jauh
        fog.uFogFar.value = 42 + sm(1.4, 2, cur.current) * 10 - sm(3.6, 4, cur.current) * 6 + sm(4.2, 5, cur.current) * 40;
        tmp.bg.set("#14303b").lerp(new THREE.Color("#0f2a33"), sm(3.5, 4.2, cur.current) * (1 - sm(4.4, 5, cur.current)));
        fog.uFogColor.value.copy(tmp.bg);
        (scene.background as THREE.Color | null)?.copy(tmp.bg);
    });
    return null;
}

export default function WorldCanvas() {
    const coarse = worldStore.get().coarse;
    const bg = useMemo(() => new THREE.Color("#14303b"), []);
    return (
        <Canvas
            flat
            dpr={coarse ? 1 : WORLD.dpr}
            gl={{ antialias: !coarse, alpha: false, powerPreference: "high-performance" }}
            camera={{ fov: FOV, position: [0, 0, 10], near: 0.1, far: 400 }}
            scene={{ background: bg }}
            style={{ position: "absolute", inset: 0 }}
        >
            <Rig />
            <Dust coarse={coarse} />
            <Thread coarse={coarse} />
            <Fragments coarse={coarse} />
            <City coarse={coarse} />
            <Constellation />
            <Layar coarse={coarse} />
            <Horizon />
        </Canvas>
    );
}
