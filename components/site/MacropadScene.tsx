"use client";
/**
 * Macropad 3D (Three.js): casing akrilik teal, PCB, switch, empat keycap sesuai tema, sekrup, port USB-C.
 * Hanya renderer: tombol HTML asli ada di overlay TechMacropad. Scene memproyeksikan posisi tiap keycap,
 * pad kontak, dan port ke piksel kanvas (onLayout) sehingga tombol HTML, jalur sirkuit, dan mesh selalu
 * berimpit. Canvas tidak menerima pointer (scroll/tap jatuh ke halaman/tombol) dan disembunyikan dari AT.
 * Render on-demand: hanya menggambar saat ada animasi/perubahan; berhenti di luar viewport.
 */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { BrandIcon } from "@/lib/brand-icons";
import { drawGlow, drawLegend, drawPcb, keyCenter, PAD, PAD_FINISH } from "./macropadArt";
import { studioEnvironment } from "./studioEnv";

export type PadRect = { x: number; y: number; w: number; h: number };
export type PadPoint = { x: number; y: number };
export type PadLayout = { keys: PadRect[]; pads: PadPoint[]; port: PadPoint };
export type PadInput = { hover: number | null; hold: number | null; tilt: { x: number; y: number } };

export type MacropadSceneProps = {
    /** 4 slot; null = keycap kosong */
    icons: (BrandIcon | null)[];
    /** berubah saat kategori/grup berganti -> keycap baru turun */
    groupKey: string;
    selected: number | null;
    party: boolean;
    /** tombol yang sedang ditekan lewat pintasan 1–4 */
    pressed: number | null;
    calm: boolean;
    active: boolean;
    paper: boolean;
    compact: boolean;
    showNum: boolean;
    input: RefObject<PadInput>;
    wake: RefObject<(() => void) | null>;
    onLayout: (l: PadLayout) => void;
    onReady: () => void;
    onFail: () => void;
};

const FOV = 30;
const KEY = PAD.key;
const KH = 0.56;
const TAPER = 0.84;
const KEY_Y = 0.5;
const RIM_H = 0.5;
const PCB_Y = 0.262;
const TRAVEL = -0.16;
const SCREWS: [number, number][] = [
    [-1.8, -1.66],
    [1.8, -1.66],
    [-1.8, 1.66],
    [1.8, 1.66],
];
const PORT: [number, number, number] = [0, 0.3, -PAD.d / 2 - 0.02];

/** pose diam: pitch (miring menjauh di atas), yaw (sisi kanan mendekat), roll (searah jarum jam) */
const pose = (compact: boolean) => (compact ? { pitch: Math.PI / 2 - 0.36, yaw: 0, roll: 0 } : { pitch: Math.PI / 2 - 0.41, yaw: -0.16, roll: -0.115 });

export default function MacropadScene(props: MacropadSceneProps) {
    return (
        <Canvas
            frameloop="demand"
            dpr={props.compact ? 1.25 : 1.5}
            gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
            camera={{ fov: FOV, position: [0, 0, 12], near: 1, far: 60 }}
            style={{ pointerEvents: "none" }}
            onCreated={({ gl }) => {
                gl.outputColorSpace = THREE.SRGBColorSpace;
                gl.toneMapping = THREE.NoToneMapping;
                gl.domElement.addEventListener("webglcontextlost", (e) => {
                    e.preventDefault();
                    props.onFail();
                });
            }}
        >
            <Stage {...props} />
        </Canvas>
    );
}

function roundedRect<T extends THREE.Path>(w: number, h: number, r: number, path: T): T {
    path.moveTo(-w / 2 + r, -h / 2);
    path.lineTo(w / 2 - r, -h / 2);
    path.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
    path.lineTo(w / 2, h / 2 - r);
    path.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
    path.lineTo(-w / 2 + r, h / 2);
    path.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
    path.lineTo(-w / 2, -h / 2 + r);
    path.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    return path;
}

/** ekstrusi bentuk XY sepanjang +y dunia (papan berbaring di bidang XZ) */
function extrudeUp(shape: THREE.Shape, depth: number, bevel: number) {
    const g = new THREE.ExtrudeGeometry(shape, {
        depth: depth - bevel * 2,
        bevelEnabled: bevel > 0,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 3,
        curveSegments: 14,
    });
    g.translate(0, 0, bevel);
    g.rotateX(-Math.PI / 2);
    return g;
}

function useGeometries() {
    const g = useMemo(() => {
        const rim = roundedRect(PAD.w, PAD.d, 0.42, new THREE.Shape());
        rim.holes.push(roundedRect(PAD.inW, PAD.inD, 0.26, new THREE.Path()));
        const keycap = new RoundedBoxGeometry(KEY, KH, KEY, 5, 0.15);
        keycap.translate(0, KH / 2, 0);
        // Sisi bawah lebih gelap, permukaan atas menangkap cahaya di bevel.
        const shade = new THREE.BufferAttribute(new Float32Array(keycap.attributes.position.count * 3), 3);
        keycap.setAttribute("color", shade);
        const p = keycap.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < p.count; i++) {
            const height = p.getY(i) / KH;
            const s = 1 - (1 - TAPER) * height;
            const value = 0.18 + 0.82 * height;
            shade.setXYZ(i, value, value, value);
            p.setX(i, p.getX(i) * s);
            p.setZ(i, p.getZ(i) * s);
        }
        return {
            rim: extrudeUp(rim, RIM_H, 0.035),
            plate: extrudeUp(roundedRect(PAD.w - 0.04, PAD.d - 0.04, 0.4, new THREE.Shape()), 0.22, 0.02),
            keycap,
            diffuser: extrudeUp(roundedRect(KEY - 0.08, KEY - 0.08, 0.14, new THREE.Shape()), 0.05, 0.008),
            sw: new RoundedBoxGeometry(1.02, 0.2, 1.02, 2, 0.04),
            screw: new THREE.CylinderGeometry(0.1, 0.1, 0.05, 24),
            slot: new THREE.BoxGeometry(0.16, 0.012, 0.03),
            pad: new THREE.TorusGeometry(0.055, 0.02, 10, 28),
            port: new RoundedBoxGeometry(0.42, 0.13, 0.06, 2, 0.05),
            portHole: new RoundedBoxGeometry(0.32, 0.06, 0.02, 2, 0.028),
        };
    }, []);
    useEffect(() => () => Object.values(g).forEach((x) => x.dispose()), [g]);
    return g;
}

function useCanvasTex(make: () => HTMLCanvasElement, deps: unknown[], color = true) {
    const t = useMemo(() => {
        const tex = new THREE.CanvasTexture(make());
        tex.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        tex.anisotropy = 8;
        return tex;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);
    useEffect(() => () => t.dispose(), [t]);
    return t;
}

function Stage(p: MacropadSceneProps) {
    const { camera, size, gl, scene, setFrameloop, invalidate } = useThree();
    const roll = useRef<THREE.Group>(null!);
    const yaw = useRef<THREE.Group>(null!);
    const pitch = useRef<THREE.Group>(null!);
    const slots = useRef<(THREE.Group | null)[]>([]);
    const caps = useRef<(THREE.Group | null)[]>([]);
    const glows = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
    const diffusers = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
    const padMats = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
    const portRef = useRef<THREE.Mesh>(null!);
    const shadowMat = useRef<THREE.MeshBasicMaterial>(null!);
    const geo = useGeometries();

    const anim = useRef(
        Array.from({ length: 4 }, () => ({ y: 0, v: 0, at: 0, glow: 0 })),
    );
    const tilt = useRef({ x: 0, y: 0 });
    const last = useRef("");
    const cb = useRef(p);
    cb.current = p;

    // tekstur
    const finish = p.paper ? PAD_FINISH.paper : PAD_FINISH.dark;
    const legends = useMemo(() => p.icons.map((ic, i) => drawLegend(ic, i + 1, p.showNum, finish)), [p.icons, p.showNum, finish]);
    const legendTex = useMemo(
        () =>
            legends.map((c) => {
                const t = new THREE.CanvasTexture(c);
                t.colorSpace = THREE.SRGBColorSpace;
                t.anisotropy = 8;
                return t;
            }),
        [legends],
    );
    useEffect(() => () => legendTex.forEach((t) => t.dispose()), [legendTex]);
    const pcb = useCanvasTex(() => drawPcb(p.selected, p.party, finish), [p.selected, p.party, finish]);
    const glowTex = useCanvasTex(() => drawGlow("255,96,53"), []);
    const shadowTex = useCanvasTex(() => drawGlow("0,0,0", 1), []);

    const mats = useMemo(
        () => ({
            // Akrilik satin, dengan pantulan studio lembut pada bevel.
            rim: new THREE.MeshPhysicalMaterial({
                color: finish.rim,
                transparent: true,
                opacity: 0.94,
                roughness: 0.48,
                specularIntensity: 0.19,
                clearcoat: 0.08,
                clearcoatRoughness: 0.36,
                envMapIntensity: 0.46,
            }),
            plate: new THREE.MeshStandardMaterial({ color: finish.base, roughness: 0.55, envMapIntensity: 0.35 }),
            cap: new THREE.MeshPhysicalMaterial({
                color: finish.cap,
                vertexColors: true,
                roughness: 0.52,
                specularIntensity: 0.31,
                envMapIntensity: 0.42,
            }),
            sw: new THREE.MeshStandardMaterial({ color: "#0d1112", roughness: 0.6 }),
            chrome: new THREE.MeshStandardMaterial({ color: "#7a9296", metalness: 0.85, roughness: 0.42, envMapIntensity: 0.45 }),
            dark: new THREE.MeshStandardMaterial({ color: "#0b161a", metalness: 0.6, roughness: 0.45 }),
            hole: new THREE.MeshBasicMaterial({ color: "#050808" }),
        }),
        [finish],
    );
    useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);

    // kamera: papan mengisi ±72% kanvas berapa pun rasionya
    useLayoutEffect(() => {
        const aspect = size.width / Math.max(1, size.height);
        const t = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
        const d = Math.max(PAD.w / (0.74 * t * aspect), 3.9 / (0.74 * t));
        camera.position.set(0, -0.1, d);
        camera.lookAt(0, -0.1, 0);
        (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
        last.current = "";
        invalidate();
    }, [size.width, size.height, camera, invalidate]);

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

    useEffect(() => {
        p.wake.current = invalidate;
        return () => {
            p.wake.current = null;
        };
    }, [p.wake, invalidate]);

    useEffect(() => {
        setFrameloop(p.active ? "demand" : "never");
        if (p.active) invalidate();
    }, [p.active, setFrameloop, invalidate]);

    // kategori/grup baru: keycap turun dari arah penonton, berurutan
    const firstGroup = useRef(true);
    useEffect(() => {
        if (firstGroup.current) {
            firstGroup.current = false;
            return;
        }
        if (cb.current.calm) return;
        const now = performance.now() / 1000;
        anim.current.forEach((a, i) => {
            a.y = 1.1;
            a.v = 0;
            a.at = now + i * 0.05;
        });
        invalidate();
    }, [p.groupKey, invalidate]);

    useEffect(() => {
        if (shadowMat.current) shadowMat.current.opacity = p.paper ? 0.34 : 0.85;
        invalidate();
    }, [p.paper, invalidate]);

    // perubahan props lain -> gambar ulang
    useEffect(() => invalidate(), [p.selected, p.party, p.pressed, p.calm, p.icons, invalidate]);

    // siap setelah frame pertama tergambar
    useEffect(() => {
        let a = 0;
        let b = 0;
        a = requestAnimationFrame(() => {
            b = requestAnimationFrame(() => cb.current.onReady());
        });
        return () => {
            cancelAnimationFrame(a);
            cancelAnimationFrame(b);
        };
    }, []);

    const v3 = useMemo(() => new THREE.Vector3(), []);
    const corners = useMemo(() => {
        const h = KEY / 2;
        const t = (KEY * TAPER) / 2;
        return [
            [-h, 0, -h],
            [h, 0, -h],
            [-h, 0, h],
            [h, 0, h],
            [-t, KH, -t],
            [t, KH, -t],
            [-t, KH, t],
            [t, KH, t],
        ] as const;
    }, []);

    useFrame((_, delta) => {
        const q = cb.current;
        const dt = Math.min(delta, 1 / 30);
        const now = performance.now() / 1000;
        const inp = q.input.current;
        let moving = false;

        // pose + putaran drag (pegas)
        const base = pose(q.compact);
        const tx = inp?.tilt.x ?? 0;
        const ty = inp?.tilt.y ?? 0;
        if (q.calm) {
            tilt.current.x = tx;
            tilt.current.y = ty;
        } else {
            tilt.current.x = THREE.MathUtils.damp(tilt.current.x, tx, 12, dt);
            tilt.current.y = THREE.MathUtils.damp(tilt.current.y, ty, 12, dt);
            if (Math.abs(tilt.current.x - tx) > 1e-4 || Math.abs(tilt.current.y - ty) > 1e-4) moving = true;
            else {
                tilt.current.x = tx;
                tilt.current.y = ty;
            }
        }
        roll.current.rotation.z = base.roll;
        yaw.current.rotation.y = base.yaw + THREE.MathUtils.degToRad(tilt.current.y);
        pitch.current.rotation.x = base.pitch - THREE.MathUtils.degToRad(tilt.current.x);

        // keycap: pegas tekan/hover/jatuh, pendar aktif
        anim.current.forEach((a, i) => {
            const down = q.pressed === i || inp?.hold === i;
            const target = down ? TRAVEL : inp?.hover === i ? -0.03 : 0;
            const on = q.party || q.selected === i ? 1 : 0;
            if (q.calm) {
                a.y = target;
                a.v = 0;
                a.glow = on;
            } else {
                if (now >= a.at) {
                    // pegas sedikit memantul; tekan lebih kaku agar terasa "klik"
                    const k = down ? 1400 : 520;
                    const c = down ? 60 : 24;
                    for (let s = 0; s < 2; s++) {
                        const h = dt / 2;
                        a.v += (k * (target - a.y) - c * a.v) * h;
                        a.y += a.v * h;
                    }
                    if (Math.abs(a.y - target) < 5e-4 && Math.abs(a.v) < 5e-3) {
                        a.y = target;
                        a.v = 0;
                    } else moving = true;
                } else moving = true;
                a.glow = THREE.MathUtils.damp(a.glow, on, 10, dt);
                if (Math.abs(a.glow - on) < 0.004) a.glow = on;
                else moving = true;
            }
            const cap = caps.current[i];
            if (cap) cap.position.y = a.y;
            const g = glows.current[i];
            if (g) g.opacity = a.glow * (q.paper ? 0.5 : 0.82);
            const led = diffusers.current[i];
            if (led) led.opacity = a.glow;
            const pm = padMats.current[i];
            if (pm) {
                pm.emissiveIntensity = a.glow * 2.2;
                pm.color.setRGB(0.79 + 0.21 * a.glow, 0.63 - 0.25 * a.glow, 0.36 - 0.15 * a.glow);
            }
        });

        // proyeksi ke piksel kanvas untuk overlay HTML & jalur sirkuit
        roll.current.updateMatrixWorld(true);
        const project = (m: THREE.Matrix4, x: number, y: number, z: number) => {
            v3.set(x, y, z).applyMatrix4(m).project(camera);
            return { x: ((v3.x + 1) / 2) * size.width, y: ((1 - v3.y) / 2) * size.height };
        };
        const keys = slots.current.map((s) => {
            if (!s) return { x: 0, y: 0, w: 0, h: 0 };
            let x0 = Infinity;
            let y0 = Infinity;
            let x1 = -Infinity;
            let y1 = -Infinity;
            for (const [cx, cy, cz] of corners) {
                const pt = project(s.matrixWorld, cx, cy, cz);
                x0 = Math.min(x0, pt.x);
                y0 = Math.min(y0, pt.y);
                x1 = Math.max(x1, pt.x);
                y1 = Math.max(y1, pt.y);
            }
            return { x: Math.round(x0), y: Math.round(y0), w: Math.round(x1 - x0), h: Math.round(y1 - y0) };
        });
        const pm = pitch.current.matrixWorld;
        const pads = PAD.padZ.map((z) => project(pm, PAD.padX, PCB_Y + 0.02, z));
        const port = project(pm, PORT[0], PORT[1] + 0.07, PORT[2]);
        const round = (pt: PadPoint) => ({ x: Math.round(pt.x), y: Math.round(pt.y) });
        const layout: PadLayout = { keys, pads: pads.map(round), port: round(port) };
        const sig = JSON.stringify(layout);
        if (sig !== last.current) {
            last.current = sig;
            q.onLayout(layout);
        }

        if (moving) invalidate();
    });

    return (
        <>
            {/* gelap seperti tema Darkroom: ambient rendah, satu key light kiri-atas, rim dingin, pantulan hangat tipis */}
            <hemisphereLight args={["#8fb9b6", "#03090a", 0.16]} />
            <directionalLight position={[-4, 6, 6]} intensity={p.paper ? 1.85 : 2.25} color={p.paper ? "#fff9eb" : "#f4faf7"} />
            <directionalLight position={[6, 3, -4]} intensity={1.3} color="#7fd4d0" />
            <directionalLight position={[2, -5, 4]} intensity={0.12} color="#ff9a6b" />
            <group ref={roll}>
                <group ref={yaw}>
                    <group ref={pitch} position={[0, 0, -0.35]}>
                        {/* bayangan lembut di belakang casing */}
                        <mesh position={[0.18, -0.05, 0.3]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={-1}>
                            <planeGeometry args={[PAD.w * 1.5, PAD.d * 1.5]} />
                            <meshBasicMaterial ref={shadowMat} map={shadowTex} color="#000" transparent opacity={0.85} depthWrite={false} />
                        </mesh>
                        {/* casing: pelat dasar + bingkai akrilik teal */}
                        <mesh geometry={geo.plate} material={mats.plate} />
                        <mesh geometry={geo.rim} material={mats.rim} />
                        {/* PCB */}
                        <mesh position={[0, PCB_Y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                            <planeGeometry args={[PAD.inW, PAD.inD]} />
                            <meshBasicMaterial map={pcb} />
                        </mesh>
                        {/* pad kontak di tepi kiri (titik akhir jalur sirkuit) */}
                        {PAD.padZ.map((z, i) => (
                            <mesh key={i} geometry={geo.pad} position={[PAD.padX, PCB_Y + 0.012, z]} rotation={[Math.PI / 2, 0, 0]}>
                                <meshStandardMaterial
                                    ref={(m) => {
                                        padMats.current[i] = m;
                                    }}
                                    color="#c9a05c"
                                    metalness={0.9}
                                    roughness={0.3}
                                    emissive="#ff6035"
                                    emissiveIntensity={0}
                                />
                            </mesh>
                        ))}
                        {/* sekrup Phillips di sudut bingkai */}
                        {SCREWS.map(([x, z], i) => (
                            <group key={i} position={[x, RIM_H + 0.02, z]} rotation={[0, i * 0.7 + 0.3, 0]}>
                                <mesh geometry={geo.screw} material={mats.chrome} />
                                <mesh geometry={geo.slot} material={mats.dark} position={[0, 0.026, 0]} />
                                <mesh geometry={geo.slot} material={mats.dark} position={[0, 0.026, 0]} rotation={[0, Math.PI / 2, 0]} />
                            </group>
                        ))}
                        {/* port USB-C di tepi atas */}
                        <mesh ref={portRef} geometry={geo.port} material={mats.chrome} position={PORT} />
                        <mesh geometry={geo.portHole} material={mats.hole} position={[PORT[0], PORT[1], PORT[2] - 0.025]} />
                        {/* switch + keycap */}
                        {[0, 1, 2, 3].map((i) => {
                            const [x, z] = keyCenter(i);
                            const icon = p.icons[i];
                            return (
                                <group key={i} position={[x, 0, z]}>
                                    <mesh position={[0, PCB_Y + 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
                                        <planeGeometry args={[2.5, 2.5]} />
                                        <meshBasicMaterial
                                            color={[1.7, 1.7, 1.7]}
                                            ref={(m) => {
                                                glows.current[i] = m;
                                            }}
                                            map={glowTex}
                                            transparent
                                            opacity={0}
                                            blending={THREE.AdditiveBlending}
                                            depthWrite={false}
                                            toneMapped={false}
                                        />
                                    </mesh>
                                    <mesh geometry={geo.sw} material={mats.sw} position={[0, 0.36, 0]} />
                                    <group
                                        position={[0, KEY_Y, 0]}
                                        ref={(g) => {
                                            slots.current[i] = g;
                                        }}
                                    >
                                        <group
                                            ref={(g) => {
                                                caps.current[i] = g;
                                            }}
                                        >
                                            <mesh geometry={geo.diffuser} position={[0, -0.045, 0]}>
                                                <meshBasicMaterial
                                                    ref={(m) => { diffusers.current[i] = m; }}
                                                    color="#ff6035"
                                                    transparent
                                                    opacity={0}
                                                    depthWrite={false}
                                                />
                                            </mesh>
                                            <mesh geometry={geo.keycap} material={mats.cap} />
                                            <mesh position={[0, KH + 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                                                <planeGeometry args={[KEY * TAPER * 0.9, KEY * TAPER * 0.9]} />
                                                <meshBasicMaterial
                                                    map={legendTex[i]}
                                                    transparent
                                                    depthWrite={false}
                                                    polygonOffset
                                                    polygonOffsetFactor={-2}
                                                    opacity={icon ? 1 : 0.9}
                                                />
                                            </mesh>
                                        </group>
                                    </group>
                                </group>
                            );
                        })}
                    </group>
                </group>
            </group>
        </>
    );
}
