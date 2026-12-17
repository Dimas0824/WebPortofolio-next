"use client";
/**
 * Lanyard fisik (Three.js + Rapier). Hanya dimuat di klien lewat dynamic import dari Experience.
 *
 * Rangka: jangkar tetap di luar bingkai atas -> 3 segmen dinamis (rope joint) -> sendi bola ke kartu.
 * Pita = ribbon geometry selebar nyata yang mengikuti spline titik simulasi.
 * Isi kartu + holder diputar RELATIF terhadap body kartu (flip), jadi simulasi tali tidak terganggu.
 *
 * Gestur: tarik setelah ambang (mouse 6px; sentuh 8px & dominan horizontal). Gulir vertikal / pinch
 * membatalkan tarikan (touch-action: pan-y pinch-zoom di canvas). Ketuk tanpa tarik = balik kartu.
 * Render berhenti di luar viewport / tab tersembunyi, dan beralih ke render-on-demand saat semua body tidur.
 */
import { Canvas, type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import {
    BallCollider,
    CuboidCollider,
    Physics,
    type RapierRigidBody,
    RigidBody,
    interactionGroups,
    useRapier,
    useRopeJoint,
    useSphericalJoint,
} from "@react-three/rapier";
import { type RefObject, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { BadgeSide } from "@/content/experience";
import { CARD_PX, FOIL_PX, FOLD_PX, POCKET_TOP, SLOT, type BadgeArt } from "./lanyardTextures";
import { shiftX, viewHeight } from "./lanyardLayout";
import { studioEnvironment } from "./studioEnv";

const FOV = 22;
/** holder (plastik) & kartu di dalamnya, satuan dunia */
const HOLDER = { w: 2.0, h: 3.22, r: 0.18, d: 0.06 };
const CARD = { w: 1.84, h: 1.84 * (CARD_PX.h / CARD_PX.w) };
const CARD_Y = HOLDER.h / 2 - POCKET_TOP - 0.02 - CARD.h / 2;
const SLOT_Y = HOLDER.h / 2 - SLOT.fromTop;
/** engsel kartu di slot, sedikit kanan dari tengah -> kartu diam miring ±6° seperti referensi */
const PIVOT: [number, number, number] = [0.17, SLOT_Y, 0];
const BAND_W = 0.4;
/**
 * Rangkaian pengait (lokal pengait, y turun): ujung pita (0) -> lipatan jahit -> O-ring -> mata swivel
 * -> laras swivel -> lobster clasp, yang kaitnya menembus slot holder di -CLIP_LEN.
 */
const FOLD_H = BAND_W * (FOLD_PX.h / FOLD_PX.w);
/** D-ring: batang atas lurus (dililit pita) di ujung lipatan, lengkung bawah tempat mata swivel mengait */
const DRING = { top: -FOLD_H, half: 0.235, depth: 0.26, t: 0.022 };
const WRAP_R = 0.038;
const EYE = { y: DRING.top - DRING.depth - 0.035, r: 0.045, t: 0.016 };
const SWIVEL_TOP = EYE.y - EYE.r + 0.004;
const CLASP = { top: SWIVEL_TOP - 0.095, s: 1.12 };
/** tengah dinding bawah kait (lihat useClaspGeometry: dalam -0.394, luar -0.43) */
const CLIP_LEN = -CLASP.top + 0.412 * CLASP.s;
const SEG = 0.8;
const REACH = (SEG * 3 + CLIP_LEN) * 0.985;
const REST_Y = -0.78;
const ANCHOR = new THREE.Vector3(PIVOT[0], REST_Y + SLOT_Y + CLIP_LEN + SEG * 3, 0);
/** putaran Y diam (quaternion y): kartu sedikit menyerong, tebal holder terlihat */
const Y_BIAS = -0.07;
const BAND_N = 48;
const NO_COLLIDE = interactionGroups(15, []);

export type SceneProps = {
    art: BadgeArt;
    side: BadgeSide;
    /** terlihat & tab aktif */
    active: boolean;
    /** "Jeda animasi": physics berhenti, flip instan, tanpa tarik */
    calm: boolean;
    compact: boolean;
    paper: boolean;
    onFlip: () => void;
    onInteract: () => void;
    onReady: () => void;
    onFail: () => void;
};

type View = { hv: number; wv: number; cx: number };

export default function LanyardScene(props: SceneProps) {
    const wrap = useRef<HTMLDivElement>(null);
    return (
        <div ref={wrap} className="absolute inset-0 select-none" style={{ touchAction: "pan-y pinch-zoom" }}>
            <Canvas
                dpr={[1, props.compact ? 1.25 : 1.5]}
                gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
                camera={{ fov: FOV, position: [0, 0, 14], near: 0.5, far: 60 }}
                style={{ touchAction: "pan-y pinch-zoom" }}
                onCreated={({ gl }) => {
                    gl.outputColorSpace = THREE.SRGBColorSpace;
                    gl.toneMapping = THREE.NoToneMapping;
                    gl.domElement.addEventListener("webglcontextlost", (e) => {
                        e.preventDefault();
                        props.onFail();
                    });
                }}
            >
                <Stage {...props} wrap={wrap} />
            </Canvas>
        </div>
    );
}

function Stage(props: SceneProps & { wrap: RefObject<HTMLDivElement | null> }) {
    const { camera, size, gl, scene, setFrameloop, invalidate } = useThree();
    const view = useRef<View>({ hv: 5.4, wv: 3.6, cx: 0 });

    // kamera: seluruh kartu + sebagian pita selalu muat, berapa pun rasio canvas
    useLayoutEffect(() => {
        const aspect = size.width / Math.max(1, size.height);
        const hv = viewHeight(aspect, props.compact);
        const cam = camera as THREE.PerspectiveCamera;
        const cx = -shiftX(props.compact);
        cam.position.set(cx, 0, hv / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
        cam.lookAt(cx, 0, 0);
        cam.updateProjectionMatrix();
        view.current = { hv, wv: hv * aspect, cx };
        invalidate();
    }, [size.width, size.height, props.compact, camera, invalidate]);

    // studio gelap dengan softbox (lokal, tanpa unduhan HDR): krom kontras, plastik menangkap kilau di tepi
    useEffect(() => {
        const pm = new THREE.PMREMGenerator(gl);
        const studio = studioEnvironment();
        const rt = pm.fromScene(studio.scene, 0.02);
        scene.environment = rt.texture;
        studio.dispose();
        pm.dispose();
        invalidate();
        return () => {
            scene.environment = null;
            rt.dispose();
        };
    }, [gl, scene, invalidate]);

    // di luar viewport / tab tersembunyi: berhenti total
    useEffect(() => {
        setFrameloop(props.active ? "always" : "never");
        if (props.active) invalidate();
    }, [props.active, setFrameloop, invalidate]);

    // satu frame sudah tergambar -> induk boleh menyilangkan dari kartu 2D
    useEffect(() => {
        let a = 0;
        let b = 0;
        a = requestAnimationFrame(() => {
            b = requestAnimationFrame(() => props.onReady());
        });
        return () => {
            cancelAnimationFrame(a);
            cancelAnimationFrame(b);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <>
            <ambientLight intensity={0.2} />
            <directionalLight position={[3, 5, 7]} intensity={0.5} />
            <directionalLight position={[-5, 1, 4]} intensity={0.1} color="#bfe3e6" />
            <Physics gravity={[0, -40, 0]} timeStep={1 / 120} interpolate={false} numSolverIterations={8} paused={!props.active || props.calm}>
                <Lanyard {...props} view={view} />
            </Physics>
        </>
    );
}

function useTex(c: HTMLCanvasElement, opts?: (t: THREE.CanvasTexture) => void) {
    const t = useMemo(() => {
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        opts?.(tex);
        return tex;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [c]);
    useEffect(() => () => t.dispose(), [t]);
    return t;
}

function useHolderGeometry() {
    const g = useMemo(() => {
        const { w, h, r } = HOLDER;
        const s = new THREE.Shape();
        s.moveTo(-w / 2 + r, -h / 2);
        s.lineTo(w / 2 - r, -h / 2);
        s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
        s.lineTo(w / 2, h / 2 - r);
        s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
        s.lineTo(-w / 2 + r, h / 2);
        s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
        s.lineTo(-w / 2, -h / 2 + r);
        s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
        // slot untuk pengait
        const sw = SLOT.w;
        const sh = SLOT.h;
        const sy = h / 2 - SLOT.fromTop;
        const hole = new THREE.Path();
        hole.absarc(-sw / 2 + sh / 2, sy, sh / 2, Math.PI / 2, (Math.PI * 3) / 2, false);
        hole.lineTo(sw / 2 - sh / 2, sy - sh / 2);
        hole.absarc(sw / 2 - sh / 2, sy, sh / 2, -Math.PI / 2, Math.PI / 2, false);
        hole.lineTo(-sw / 2 + sh / 2, sy + sh / 2);
        s.holes.push(hole);
        const geo = new THREE.ExtrudeGeometry(s, {
            depth: HOLDER.d,
            bevelEnabled: true,
            bevelThickness: 0.02,
            bevelSize: 0.022,
            bevelSegments: 4,
            curveSegments: 12,
        });
        geo.translate(0, 0, -HOLDER.d / 2);
        return geo;
    }, []);
    useEffect(() => () => g.dispose(), [g]);
    return g;
}

function roundRect(s: THREE.Shape | THREE.Path, w: number, h: number, r: number) {
    s.moveTo(-w / 2 + r, -h / 2);
    s.lineTo(w / 2 - r, -h / 2);
    s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    s.lineTo(w / 2, h / 2 - r);
    s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    s.lineTo(-w / 2 + r, h / 2);
    s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    s.lineTo(-w / 2, -h / 2 + r);
    s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
}

function useRibbon() {
    const g = useMemo(() => {
        const geo = new THREE.BufferGeometry();
        const n = (BAND_N + 1) * 2;
        geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
        geo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
        geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage));
        geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage));
        const idx: number[] = [];
        for (let i = 0; i < BAND_N; i++) {
            const a = i * 2;
            idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
        geo.setIndex(idx);
        return geo;
    }, []);
    useEffect(() => () => g.dispose(), [g]);
    return g;
}

type Drag = {
    id: number;
    type: string;
    x0: number;
    y0: number;
    started: boolean;
    offset: THREE.Vector3;
    ndc: THREE.Vector2;
    prev: THREE.Vector3 | null;
    vel: THREE.Vector3;
};

function Lanyard({ art, side, calm, onFlip, onInteract, paper, view, wrap }: SceneProps & { view: RefObject<View>; wrap: RefObject<HTMLDivElement | null> }) {
    const { gl, camera, setFrameloop, invalidate } = useThree();
    const { rapier } = useRapier();
    const fixed = useRef<RapierRigidBody>(null!);
    const j1 = useRef<RapierRigidBody>(null!);
    const j2 = useRef<RapierRigidBody>(null!);
    const clip = useRef<RapierRigidBody>(null!);
    const card = useRef<RapierRigidBody>(null!);
    const flip = useRef<THREE.Group>(null!);
    const band = useRef<THREE.Mesh>(null!);
    const foilMat = useRef<THREE.MeshStandardMaterial>(null!);
    const shadowMat = useRef<THREE.MeshBasicMaterial>(null!);
    const frontMat = useRef<THREE.MeshBasicMaterial>(null!);
    const backMat = useRef<THREE.MeshBasicMaterial>(null!);

    useRopeJoint(fixed, j1, [[0, 0, 0], [0, 0, 0], SEG]);
    useRopeJoint(j1, j2, [[0, 0, 0], [0, 0, 0], SEG]);
    useRopeJoint(j2, clip, [[0, 0, 0], [0, 0, 0], SEG]);
    useSphericalJoint(clip, card, [[0, -CLIP_LEN, 0], PIVOT]);

    const front = useTex(art.front);
    const back = useTex(art.back);
    const strap = useTex(art.strap, (t) => {
        t.wrapS = THREE.ClampToEdgeWrapping;
        t.wrapT = THREE.RepeatWrapping;
    });
    const fold = useTex(art.fold);
    const foil = useTex(art.foil, (t) => {
        t.wrapS = THREE.RepeatWrapping;
    });
    const shadow = useTex(art.shadow);
    const sleeve = useTex(art.sleeve);
    const holderMask = useTex(art.holderMask, (t) => {
        t.colorSpace = THREE.NoColorSpace;
    });
    const gloss = useTex(art.gloss, (t) => {
        t.wrapS = THREE.RepeatWrapping;
    });
    const holderGeo = useHolderGeometry();
    const ribbonA = useRibbon();
    const ribbonB = useRibbon();

    // kerja per frame tanpa alokasi
    const tmp = useMemo(
        () => ({
            curve: new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], false, "centripetal"),
            lerp: [new THREE.Vector3(), new THREE.Vector3()],
            lerpInit: false,
            v: new THREE.Vector3(),
            w: new THREE.Vector3(),
            q: new THREE.Quaternion(),
            e: new THREE.Euler(),
            p: new THREE.Vector3(),
            t: new THREE.Vector3(),
            s: new THREE.Vector3(),
            n: new THREE.Vector3(),
            z: new THREE.Vector3(0, 0, 1),
            ray: new THREE.Raycaster(),
            plane: new THREE.Plane(new THREE.Vector3(0, 0, 1), 0),
            pts: Array.from({ length: BAND_N + 1 }, () => new THREE.Vector3()),
            sleepy: 0,
        }),
        [],
    );
    const drag = useRef<Drag | null>(null);
    const target = side === "pendidikan" ? Math.PI : 0;
    const calmRef = useRef(calm);
    calmRef.current = calm;
    const cb = useRef({ onFlip, onInteract });
    cb.current = { onFlip, onInteract };

    const wake = () => {
        tmp.sleepy = 0;
        setFrameloop("always");
        invalidate();
    };

    // sisi berubah (dari kartu atau tombol HTML) -> bangunkan render untuk animasi flip
    useEffect(() => {
        if (calm && flip.current) flip.current.rotation.y = target;
        wake();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [target, calm]);

    // warna bayangan mengikuti tema
    useEffect(() => {
        if (!shadowMat.current) return;
        shadowMat.current.color.set(paper ? "#4a3d1e" : "#000000");
        shadowMat.current.opacity = paper ? 0.32 : 0.6;
        invalidate();
    }, [paper, invalidate]);

    const setKinematic = (on: boolean) => {
        const c = card.current;
        if (!c) return;
        c.setBodyType(on ? rapier.RigidBodyType.KinematicPositionBased : rapier.RigidBodyType.Dynamic, true);
    };

    const toNdc = (x: number, y: number, out: THREE.Vector2) => {
        const r = gl.domElement.getBoundingClientRect();
        out.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    };

    const end = (asTap: boolean) => {
        const d = drag.current;
        if (!d) return;
        drag.current = null;
        if (wrap.current) wrap.current.style.cursor = "";
        try {
            if (gl.domElement.hasPointerCapture(d.id)) gl.domElement.releasePointerCapture(d.id);
        } catch {}
        if (d.started) {
            setKinematic(false);
            // lepas dengan momentum terbatas
            const v = d.vel.clampLength(0, 9);
            card.current?.setLinvel({ x: v.x, y: v.y, z: 0 }, true);
        } else if (asTap) {
            cb.current.onInteract();
            cb.current.onFlip();
        }
        wake();
    };

    // pointer global: lanjutkan/hentikan tarikan yang dimulai di kartu
    useEffect(() => {
        const move = (e: PointerEvent) => {
            const d = drag.current;
            if (!d || e.pointerId !== d.id) return;
            const dx = e.clientX - d.x0;
            const dy = e.clientY - d.y0;
            if (!d.started) {
                if (calmRef.current) return;
                const go = d.type === "mouse" ? Math.hypot(dx, dy) > 6 : Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2;
                if (go) {
                    d.started = true;
                    setKinematic(true);
                    cb.current.onInteract();
                    try {
                        gl.domElement.setPointerCapture(d.id);
                    } catch {}
                    if (wrap.current) wrap.current.style.cursor = "grabbing";
                    wake();
                } else if (d.type !== "mouse" && Math.abs(dy) > 10) {
                    // gestur gulir: lepaskan ke browser
                    drag.current = null;
                    return;
                }
            }
            toNdc(e.clientX, e.clientY, d.ndc);
        };
        const up = (e: PointerEvent) => {
            const d = drag.current;
            if (!d || e.pointerId !== d.id) return;
            const moved = Math.hypot(e.clientX - d.x0, e.clientY - d.y0);
            end(!d.started && moved < 8);
        };
        const cancel = (e: PointerEvent) => {
            if (drag.current && e.pointerId === drag.current.id) end(false);
        };
        const down = (e: PointerEvent) => {
            // jari kedua (pinch) membatalkan
            if (drag.current && e.pointerId !== drag.current.id) end(false);
        };
        const blur = () => end(false);
        const el = gl.domElement;
        window.addEventListener("pointermove", move, { passive: true });
        window.addEventListener("pointerup", up);
        window.addEventListener("pointercancel", cancel);
        window.addEventListener("pointerdown", down, true);
        el.addEventListener("lostpointercapture", cancel);
        window.addEventListener("blur", blur);
        return () => {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", up);
            window.removeEventListener("pointercancel", cancel);
            window.removeEventListener("pointerdown", down, true);
            el.removeEventListener("lostpointercapture", cancel);
            window.removeEventListener("blur", blur);
            if (drag.current?.started) setKinematic(false);
            drag.current = null;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [gl]);

    const onDown = (e: ThreeEvent<PointerEvent>) => {
        const ne = e.nativeEvent;
        if (ne.button > 0 || drag.current) return;
        e.stopPropagation();
        const c = card.current;
        if (!c) return;
        const t = c.translation();
        drag.current = {
            id: ne.pointerId,
            type: ne.pointerType,
            x0: ne.clientX,
            y0: ne.clientY,
            started: false,
            offset: new THREE.Vector3(e.point.x - t.x, e.point.y - t.y, 0),
            ndc: new THREE.Vector2(),
            prev: null,
            vel: new THREE.Vector3(),
        };
        toNdc(ne.clientX, ne.clientY, drag.current.ndc);
        wake();
    };

    useFrame((_, delta) => {
        const c = card.current;
        if (!c || !fixed.current || !j1.current || !j2.current || !clip.current) return;
        const dt = Math.min(delta, 1 / 20);
        const d = drag.current;

        if (d?.started) {
            tmp.ray.setFromCamera(d.ndc, camera);
            if (tmp.ray.ray.intersectPlane(tmp.plane, tmp.v)) {
                tmp.v.sub(d.offset);
                // batas area visual
                const { hv, wv, cx } = view.current;
                const mx = Math.max(0, wv / 2 - 1.06);
                tmp.v.x = THREE.MathUtils.clamp(tmp.v.x, cx - mx, cx + mx);
                tmp.v.y = THREE.MathUtils.clamp(tmp.v.y, -hv / 2 + 1.2, hv / 2 - 0.6);
                tmp.v.z = 0;
                // batas jangkauan tali: titik sambung tidak boleh lebih jauh dari panjang tali
                const r = c.rotation();
                tmp.q.set(r.x, r.y, r.z, r.w);
                tmp.w.set(PIVOT[0], PIVOT[1], 0).applyQuaternion(tmp.q);
                tmp.p.copy(tmp.v).add(tmp.w).sub(ANCHOR);
                if (tmp.p.length() > REACH) {
                    tmp.p.setLength(REACH).add(ANCHOR).sub(tmp.w);
                    tmp.v.copy(tmp.p);
                }
                if (d.prev) {
                    tmp.p.copy(tmp.v).sub(d.prev).divideScalar(Math.max(dt, 1 / 240));
                    d.vel.lerp(tmp.p, 0.35);
                    d.prev.copy(tmp.v);
                } else d.prev = tmp.v.clone();
                [j1, j2, clip].forEach((b) => b.current?.wakeUp());
                c.setNextKinematicTranslation({ x: tmp.v.x, y: tmp.v.y, z: 0 });
            }
        }

        // segmen tengah dihaluskan (meredam getar saat tali ditarik penuh)
        const segs = [j1.current, j2.current];
        if (!tmp.lerpInit) {
            segs.forEach((s, i) => tmp.lerp[i].copy(s.translation() as THREE.Vector3));
            tmp.lerpInit = true;
        }
        segs.forEach((s, i) => {
            const tr = s.translation();
            tmp.p.set(tr.x, tr.y, tr.z);
            const k = THREE.MathUtils.clamp(tmp.lerp[i].distanceTo(tmp.p), 0.1, 1);
            tmp.lerp[i].lerp(tmp.p, Math.min(1, dt * (10 + k * 40)));
        });

        // ujung pita = pangkal pengait
        const r = c.rotation();
        tmp.q.set(r.x, r.y, r.z, r.w);
        const ct = clip.current.translation();
        tmp.w.set(ct.x, ct.y, ct.z);
        const f = fixed.current.translation();
        const pts = tmp.curve.points;
        pts[0].copy(tmp.w);
        pts[1].copy(tmp.lerp[1]);
        pts[2].copy(tmp.lerp[0]);
        pts[3].set(f.x, f.y, f.z);
        updateRibbon(ribbonA, tmp, 1);
        updateRibbon(ribbonB, tmp, -1);

        // kartu menghadap kamera (putaran Y diredam); flip visual dilakukan di grup dalam
        if (!c.isSleeping() && c.bodyType() === rapier.RigidBodyType.Dynamic) {
            const av = c.angvel();
            c.setAngvel({ x: av.x * 0.98, y: av.y - (r.y - Y_BIAS) * 0.3, z: av.z }, false);
        }
        // pengait juga menghadap kamera (tidak berputar ke samping)
        const k = clip.current;
        if (!k.isSleeping()) {
            const kr = k.rotation();
            const kv = k.angvel();
            k.setAngvel({ x: kv.x * 0.9, y: kv.y - kr.y * 0.5, z: kv.z }, false);
        }

        // flip relatif terhadap body
        const g = flip.current;
        let flipping = false;
        if (g) {
            if (calmRef.current) g.rotation.y = target;
            else {
                const before = g.rotation.y;
                g.rotation.y = THREE.MathUtils.damp(before, target, 9, dt);
                if (Math.abs(g.rotation.y - target) < 0.002) g.rotation.y = target;
                flipping = g.rotation.y !== target;
            }
        }

        // muka kartu tanpa lampu (warna cetak asli) + bayangan murah dari orientasi
        tmp.n.set(0, 0, 1).applyAxisAngle(tmp.s.set(0, 1, 0), g?.rotation.y ?? 0).applyQuaternion(tmp.q);
        const lum = 0.8 + 0.2 * Math.min(1, Math.abs(tmp.n.z) * 1.05);
        frontMat.current?.color.setScalar(lum);
        backMat.current?.color.setScalar(lum);

        // foil hologram + kilau PVC: geser mengikuti sudut & posisi kartu
        tmp.e.setFromQuaternion(tmp.q);
        const fy = g?.rotation.y ?? 0;
        if (foilMat.current?.map) foilMat.current.map.offset.x = tmp.e.z * 1.6 + tmp.e.x * 0.8 + fy * 0.25;
        gloss.offset.x = 0.18 + tmp.e.z * 0.9 + tmp.e.y * 0.6 + fy * 0.3 + c.translation().x * 0.1;

        // semua tidur & diam -> render sesuai permintaan saja
        const asleep = !d && !flipping && c.isSleeping() && j1.current.isSleeping() && j2.current.isSleeping() && clip.current.isSleeping();
        if (asleep || calmRef.current) {
            if (++tmp.sleepy > 24) setFrameloop("demand");
        } else tmp.sleepy = 0;
    });

    const jointBody = { type: "dynamic" as const, canSleep: true, colliders: false as const, angularDamping: 4, linearDamping: 4, enabledTranslations: [true, true, false] as [boolean, boolean, boolean] };
    const swingFrom = calm ? 0 : 0.55;

    return (
        <>
            <group>
                <RigidBody ref={fixed} type="fixed" position={ANCHOR.toArray()} colliders={false} />
                <RigidBody ref={j1} {...jointBody} position={[ANCHOR.x + swingFrom * 0.2, ANCHOR.y - SEG, 0]}>
                    <BallCollider args={[0.1]} density={3} collisionGroups={NO_COLLIDE} />
                </RigidBody>
                <RigidBody ref={j2} {...jointBody} position={[ANCHOR.x + swingFrom * 0.5, ANCHOR.y - SEG * 2, 0]}>
                    <BallCollider args={[0.1]} density={3} collisionGroups={NO_COLLIDE} />
                </RigidBody>
                {/* pengait: lipatan pita + D-ring + swivel + lobster clasp; menggantung lurus mengikuti pita */}
                <RigidBody
                    ref={clip}
                    type="dynamic"
                    canSleep
                    colliders={false}
                    angularDamping={6}
                    linearDamping={3}
                    enabledTranslations={[true, true, false]}
                    position={[ANCHOR.x + swingFrom * 0.85, ANCHOR.y - SEG * 3, 0]}
                >
                    <BallCollider args={[0.12]} position={[0, -CLIP_LEN * 0.6, 0]} density={8} collisionGroups={NO_COLLIDE} />
                    <Hardware fold={fold} />
                </RigidBody>
                <RigidBody
                    ref={card}
                    type="dynamic"
                    canSleep
                    colliders={false}
                    angularDamping={2.6}
                    linearDamping={1.4}
                    enabledTranslations={[true, true, false]}
                    position={[ANCHOR.x + swingFrom, REST_Y, 0]}
                >
                    <CuboidCollider args={[HOLDER.w / 2, HOLDER.h / 2, 0.01]} collisionGroups={NO_COLLIDE} />
                    {/* bayangan lembut di belakang (tidak ikut flip) */}
                    <mesh position={[0.14, -0.2, -0.45]} renderOrder={-1}>
                        <planeGeometry args={[HOLDER.w * 1.35, HOLDER.h * 1.25]} />
                        <meshBasicMaterial ref={shadowMat} map={shadow} transparent opacity={0.6} depthWrite={false} color="#000" />
                    </mesh>
                    <group
                        ref={flip}
                        onPointerDown={onDown}
                        onPointerOver={() => {
                            if (wrap.current && !drag.current) wrap.current.style.cursor = calm ? "pointer" : "grab";
                        }}
                        onPointerOut={() => {
                            if (wrap.current && !drag.current) wrap.current.style.cursor = "";
                        }}
                    >
                        {/* kartu: dua muka saling membelakangi */}
                        <mesh position={[0, CARD_Y, 0.006]}>
                            <planeGeometry args={[CARD.w, CARD.h]} />
                            <meshBasicMaterial ref={frontMat} map={front} alphaTest={0.5} toneMapped={false} />
                        </mesh>
                        <mesh position={[0, CARD_Y, -0.006]} rotation={[0, Math.PI, 0]}>
                            <planeGeometry args={[CARD.w, CARD.h]} />
                            <meshBasicMaterial ref={backMat} map={back} alphaTest={0.5} toneMapped={false} />
                        </mesh>
                        <Foil foil={foil} matRef={foilMat} z={0.009} />
                        <group rotation={[0, Math.PI, 0]}>
                            <Foil foil={foil} z={0.009} />
                        </group>
                        {/* holder PVC: muka nyaris bening, tepi & bevel memantulkan studio (kesan plastik tebal) */}
                        <mesh geometry={holderGeo} renderOrder={2}>
                            <meshBasicMaterial attach="material-0" color="#eef8f8" transparent opacity={0.035} depthWrite={false} toneMapped={false} />
                            <meshPhysicalMaterial
                                attach="material-1"
                                color="#a9bcbe"
                                transparent
                                opacity={0.62}
                                roughness={0.06}
                                metalness={0}
                                clearcoat={1}
                                clearcoatRoughness={0.05}
                                envMapIntensity={1.6}
                                depthWrite={false}
                            />
                        </mesh>
                        {/* lapisan sleeve (las, bidang atas, bibir kantong) + kilau yang meluncur, depan & belakang */}
                        {[1, -1].map((f) => (
                            <group key={f} rotation={[0, f > 0 ? 0 : Math.PI, 0]}>
                                <mesh position={[0, 0, HOLDER.d / 2 + 0.024]} renderOrder={3}>
                                    <planeGeometry args={[HOLDER.w, HOLDER.h]} />
                                    <meshBasicMaterial map={sleeve} transparent depthWrite={false} toneMapped={false} />
                                </mesh>
                                <mesh position={[0, 0, HOLDER.d / 2 + 0.026]} renderOrder={4}>
                                    <planeGeometry args={[HOLDER.w, HOLDER.h]} />
                                    <meshBasicMaterial
                                        map={gloss}
                                        alphaMap={holderMask}
                                        transparent
                                        blending={THREE.AdditiveBlending}
                                        depthWrite={false}
                                        toneMapped={false}
                                    />
                                </mesh>
                            </group>
                        ))}
                    </group>
                </RigidBody>
            </group>
            {/* dua utas tali yang menyatu di lipatan jahit */}
            <mesh geometry={ribbonB} frustumCulled={false}>
                <meshBasicMaterial map={strap} side={THREE.DoubleSide} vertexColors toneMapped={false} />
            </mesh>
            <mesh ref={band} geometry={ribbonA} frustumCulled={false}>
                <meshBasicMaterial map={strap} side={THREE.DoubleSide} vertexColors toneMapped={false} />
            </mesh>
        </>
    );
}

function Foil({ foil, matRef, z }: { foil: THREE.Texture; matRef?: RefObject<THREE.MeshStandardMaterial>; z: number }) {
    const x = ((FOIL_PX.x + FOIL_PX.w / 2) / CARD_PX.w - 0.5) * CARD.w;
    const y = CARD_Y + (0.5 - (FOIL_PX.y + FOIL_PX.h / 2) / CARD_PX.h) * CARD.h;
    return (
        <mesh position={[x, y, z]}>
            <planeGeometry args={[(FOIL_PX.w / CARD_PX.w) * CARD.w * 0.96, (FOIL_PX.h / CARD_PX.h) * CARD.h * 0.94]} />
            <meshStandardMaterial ref={matRef} map={foil} metalness={0.55} roughness={0.25} envMapIntensity={1.1} />
        </mesh>
    );
}

/** Badan lobster clasp: tetesan memanjang dengan lubang (kait), dinding kiri lebih tebal dari dinding gerbang. */
function useClaspGeometry() {
    const g = useMemo(() => {
        const o = new THREE.Shape();
        o.moveTo(-0.032, 0);
        o.lineTo(0.032, 0);
        o.bezierCurveTo(0.058, -0.06, 0.104, -0.2, 0.1, -0.31);
        o.bezierCurveTo(0.095, -0.47, -0.095, -0.47, -0.1, -0.31);
        o.bezierCurveTo(-0.106, -0.2, -0.058, -0.06, -0.032, 0);
        const h = new THREE.Path();
        h.moveTo(0.014, -0.14);
        h.bezierCurveTo(0.034, -0.17, 0.058, -0.24, 0.056, -0.315);
        h.bezierCurveTo(0.052, -0.42, -0.04, -0.42, -0.042, -0.315);
        h.bezierCurveTo(-0.044, -0.24, -0.012, -0.17, 0.014, -0.14);
        o.holes.push(h);
        const geo = new THREE.ExtrudeGeometry(o, {
            depth: 0.026,
            bevelEnabled: true,
            bevelThickness: 0.014,
            bevelSize: 0.011,
            bevelSegments: 4,
            curveSegments: 28,
        });
        geo.translate(0, 0, -0.013);
        return geo;
    }, []);
    useEffect(() => () => g.dispose(), [g]);
    return g;
}

/** D-ring: batang lurus di y=0 (kiri -> kanan), lalu lengkung setengah elips ke bawah kembali ke kiri. */
function useDRingGeometry() {
    const g = useMemo(() => {
        const { half, depth, t } = DRING;
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i < 6; i++) pts.push(new THREE.Vector3(-half * 0.85 + (i / 5) * half * 1.7, 0, 0));
        for (let i = 1; i < 24; i++) {
            const a = (i / 24) * Math.PI;
            pts.push(new THREE.Vector3(Math.cos(a) * half, -Math.sin(a) * depth, 0));
        }
        const path = new THREE.CatmullRomCurve3(pts, true, "centripetal");
        return new THREE.TubeGeometry(path, 120, t, 12, true);
    }, []);
    useEffect(() => () => g.dispose(), [g]);
    return g;
}

/** Laras swivel (lathe): leher -> cincin -> laras -> bahu, tinggi 0.095 dari y=0 ke bawah. */
function useSwivelGeometry() {
    const g = useMemo(() => {
        const pts = [
            [0, 0],
            [0.018, 0],
            [0.02, -0.012],
            [0.038, -0.018],
            [0.042, -0.026],
            [0.038, -0.033],
            [0.03, -0.036],
            [0.034, -0.044],
            [0.036, -0.075],
            [0.03, -0.088],
            [0.02, -0.095],
            [0, -0.095],
        ].map(([x, y]) => new THREE.Vector2(x, y));
        return new THREE.LatheGeometry(pts, 28);
    }, []);
    useEffect(() => () => g.dispose(), [g]);
    return g;
}

/**
 * Rangkaian pengait dalam koordinat lokal pengait: 0 = ujung pita, -CLIP_LEN = dinding bawah kait di slot.
 * Ujung pita terlipat & dijahit, menyempit melingkari O-ring; mata swivel tegak lurus O-ring; lobster clasp.
 */
function Hardware({ fold }: { fold: THREE.Texture }) {
    const clasp = useClaspGeometry();
    const swivel = useSwivelGeometry();
    const dring = useDRingGeometry();
    const mats = useMemo(
        () => ({
            chrome: new THREE.MeshStandardMaterial({ color: "#f1f4f5", metalness: 1, roughness: 0.2, envMapIntensity: 1.35 }),
            satin: new THREE.MeshStandardMaterial({ color: "#d9dee0", metalness: 1, roughness: 0.32, envMapIntensity: 1.1 }),
            dark: new THREE.MeshStandardMaterial({ color: "#6d7678", metalness: 1, roughness: 0.4 }),
            wrap: new THREE.MeshBasicMaterial({ color: "#b8471b", side: THREE.DoubleSide, toneMapped: false }),
        }),
        [],
    );
    useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
    return (
        <group>
            {/* ujung pita: lapis depan (jahitan) turun ke batang D-ring, melingkar, lalu naik sebagai lapis belakang */}
            <mesh position={[0, -FOLD_H / 2, WRAP_R]} renderOrder={1}>
                <planeGeometry args={[BAND_W, FOLD_H]} />
                <meshBasicMaterial map={fold} side={THREE.FrontSide} color="#f2f2f2" toneMapped={false} />
            </mesh>
            <mesh position={[0, -FOLD_H / 2, -WRAP_R]} rotation={[0, Math.PI, 0]}>
                <planeGeometry args={[BAND_W, FOLD_H]} />
                <meshBasicMaterial map={fold} side={THREE.FrontSide} color="#9a9a9a" toneMapped={false} />
            </mesh>
            {/* lengkung pita di bawah batang (setengah silinder bawah) */}
            <mesh position={[0, DRING.top, 0]} rotation={[0, 0, Math.PI / 2]} material={mats.wrap}>
                <cylinderGeometry args={[WRAP_R, WRAP_R, BAND_W, 18, 1, true, Math.PI, Math.PI]} />
            </mesh>
            {/* D-ring krom: batang tertutup pita, ujung batang & lengkung terlihat */}
            <mesh position={[0, DRING.top, 0]} material={mats.chrome} geometry={dring} />
            {/* mata swivel: tegak lurus O-ring, saling mengait */}
            <mesh position={[0, EYE.y, 0]} rotation={[0, Math.PI / 2 + 0.5, 0]} material={mats.chrome}>
                <torusGeometry args={[EYE.r, EYE.t, 12, 32]} />
            </mesh>
            <mesh position={[0, SWIVEL_TOP, 0]} material={mats.satin} geometry={swivel} />
            {/* lobster clasp: badan, celah gerbang, dan tuas pemicu */}
            <group position={[0, CLASP.top, 0]} scale={CLASP.s} rotation={[0, 0.16, 0]}>
                <mesh geometry={clasp} material={mats.chrome} />
                <mesh position={[0.05, -0.12, 0]} rotation={[0, 0, 0.9]} material={mats.dark}>
                    <boxGeometry args={[0.07, 0.005, 0.058]} />
                </mesh>
                <mesh position={[0.088, -0.155, 0]} rotation={[0, 0, -0.38]} material={mats.satin}>
                    <boxGeometry args={[0.026, 0.085, 0.034]} />
                </mesh>
                {[-0.135, -0.155, -0.175].map((y) => (
                    <mesh key={y} position={[0.101 + (y + 0.155) * 0.4, y, 0]} rotation={[0, 0, -0.38]} material={mats.dark}>
                        <boxGeometry args={[0.01, 0.004, 0.036]} />
                    </mesh>
                ))}
            </group>
        </group>
    );
}

type Tmp = {
    curve: THREE.CatmullRomCurve3;
    pts: THREE.Vector3[];
    t: THREE.Vector3;
    s: THREE.Vector3;
    n: THREE.Vector3;
    z: THREE.Vector3;
    p: THREE.Vector3;
};

const LIGHT = new THREE.Vector3(-0.45, 0.55, 0.7).normalize();
const HALF = LIGHT.clone().add(new THREE.Vector3(0, 0, 1)).normalize();
function smooth(a: number, b: number, x: number) {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
}

/**
 * Satu utas pita selebar BAND_W mengikuti spline. Dua utas (side = 1 / -1) menyatu di lipatan bawah
 * dan merenggang ke atas seperti tali leher; puntiran berlawanan supaya tidak datar sempurna.
 */
function updateRibbon(geo: THREE.BufferGeometry, tmp: Tmp, side: 1 | -1) {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const nor = geo.attributes.normal as THREE.BufferAttribute;
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    const col = geo.attributes.color as THREE.BufferAttribute;
    const len = tmp.curve.getLength();
    tmp.curve.getSpacedPoints(BAND_N).forEach((p, i) => tmp.pts[i].copy(p));
    const half = BAND_W / 2;
    for (let i = 0; i <= BAND_N; i++) {
        const u = i / BAND_N;
        const sArc = u * len;
        tmp.curve.getTangentAt(u, tmp.t);
        tmp.s.crossVectors(tmp.t, tmp.z).normalize();
        // V: dari sambungan jahit kedua utas lurus menuju leher (tali yang digantung tegang tidak melengkung balik);
        // hanya pangkalnya yang dibulatkan sedikit supaya tidak patah tajam
        const r0 = 0.06;
        const spread = side * 0.34 * (sArc < r0 ? (sArc * sArc) / (2 * r0) : sArc - r0 / 2);
        tmp.p.copy(tmp.pts[i]).addScaledVector(tmp.s, spread);
        tmp.p.z += side * 0.014;
        // puntiran kecil & searah per utas (pita rebah mengikuti bahu), tanpa membalik arah
        const twist = side * 0.22 * smooth(0, 0.5, u);
        tmp.n.crossVectors(tmp.t, tmp.s);
        tmp.s.multiplyScalar(Math.cos(twist)).addScaledVector(tmp.n, Math.sin(twist));
        tmp.n.crossVectors(tmp.s, tmp.t).normalize();
        if (tmp.n.z < 0) tmp.n.negate();
        const p = tmp.p;
        pos.setXYZ(i * 2, p.x + tmp.s.x * half, p.y + tmp.s.y * half, p.z + tmp.s.z * half);
        pos.setXYZ(i * 2 + 1, p.x - tmp.s.x * half, p.y - tmp.s.y * half, p.z - tmp.s.z * half);
        nor.setXYZ(i * 2, tmp.n.x, tmp.n.y, tmp.n.z);
        nor.setXYZ(i * 2 + 1, tmp.n.x, tmp.n.y, tmp.n.z);
        // satin: lambert dari softbox kiri-atas + kilau sempit; utas belakang dalam bayangan utas depan
        const diff = Math.max(0, tmp.n.dot(LIGHT));
        const spec = Math.pow(Math.max(0, tmp.n.dot(HALF)), 22) * 0.32;
        const shade = (side < 0 ? 0.78 : 0.96) * (0.5 + 0.56 * diff) + spec;
        col.setXYZ(i * 2, shade, shade, shade);
        col.setXYZ(i * 2 + 1, shade * 0.9, shade * 0.88, shade * 0.88);
        const v = sArc / (BAND_W * 4) + (side < 0 ? 0.45 : 0.1);
        uv.setXY(i * 2, 1, v);
        uv.setXY(i * 2 + 1, 0, v);
    }
    pos.needsUpdate = true;
    nor.needsUpdate = true;
    uv.needsUpdate = true;
    col.needsUpdate = true;
    geo.computeBoundingSphere();
}
