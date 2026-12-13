"use client";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { worldStore } from "@/lib/v2/store";
import { FOG_GLSL, LAST, fog, threadPoints } from "./route";

/**
 * Benang merah 3D: satu TubeGeometry sepanjang rute, tergambar (drawRange) sampai sedikit di depan kamera.
 * Kusut di HALO → lurus di cakrawala. Ujungnya punya titik cahaya.
 */
const RADIAL = 6;

export default function Thread({ coarse }: { coarse: boolean }) {
    const { geo, mat, frac, curve, segs } = useMemo(() => {
        const { pts, u } = threadPoints(coarse);
        const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.5);
        const segs = coarse ? 1600 : 2600;
        const geo = new THREE.TubeGeometry(curve, segs, 0.03, RADIAL, false);
        // u (posisi rute) → fraksi panjang busur, lewat panjang polyline titik
        const cum = [0];
        for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
        const total = cum[cum.length - 1];
        const frac = (target: number) => {
            if (target <= u[0]) return 0;
            for (let i = 1; i < u.length; i++)
                if (u[i] >= target) {
                    const t = (target - u[i - 1]) / Math.max(1e-6, u[i] - u[i - 1]);
                    return (cum[i - 1] + (cum[i] - cum[i - 1]) * t) / total;
                }
            return 1;
        };
        const mat = new THREE.ShaderMaterial({
            uniforms: { ...fog, uTime: { value: 0 } },
            vertexShader: /* glsl */ `
                varying float vDepth; varying vec2 vUv;
                void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
            fragmentShader: /* glsl */ `
                ${FOG_GLSL}
                uniform float uTime; varying float vDepth; varying vec2 vUv;
                void main(){
                  float pulse = .85 + .15 * sin(vUv.x * 900. - uTime * 3.);
                  vec3 c = vec3(1., .376, .212) * (1.15 * pulse);
                  gl_FragColor = vec4(applyFog(c, vDepth * .55), 1.);
                }`,
        });
        return { geo, mat, frac, curve, segs };
    }, [coarse]);
    useEffect(
        () => () => {
            geo.dispose();
            mat.dispose();
        },
        [geo, mat],
    );
    const tip = useRef<THREE.Mesh>(null);
    const shown = useRef(0);
    const tmp = useMemo(() => new THREE.Vector3(), []);
    useFrame((s, dt) => {
        const { w } = worldStore.get();
        // di hero (w≈0) hanya gulungan kusut; benang memanjang begitu scroll dimulai
        const lead = Math.min(1, w / 0.15);
        const target = frac(Math.min(LAST + 0.2, 0.08 + lead * (w + 0.5)));
        shown.current += (target - shown.current) * (1 - Math.exp(-dt * 3.2));
        const n = Math.floor(shown.current * segs);
        geo.setDrawRange(0, n * RADIAL * 6);
        mat.uniforms.uTime.value = s.clock.elapsedTime;
        if (tip.current) {
            curve.getPointAt(Math.min(1, shown.current), tmp);
            tip.current.position.copy(tmp);
            tip.current.visible = shown.current < 0.995;
            const k = 1 + Math.sin(s.clock.elapsedTime * 4) * 0.18;
            tip.current.scale.setScalar(k);
        }
    });
    return (
        <>
            <mesh geometry={geo} material={mat} frustumCulled={false} />
            <mesh ref={tip}>
                <sphereGeometry args={[0.11, 12, 12]} />
                <meshBasicMaterial color="#ffd27a" toneMapped={false} />
            </mesh>
        </>
    );
}
