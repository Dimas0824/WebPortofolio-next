"use client";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { FOG_GLSL, camCurve, fog, rng } from "./route";
import { worldStore } from "@/lib/v2/store";

/** debu cahaya di sepanjang rute — memberi rasa kedalaman & kecepatan saat kamera terbang */
export default function Dust({ coarse }: { coarse: boolean }) {
    const { geo, mat } = useMemo(() => {
        const N = coarse ? 900 : 2200;
        const r = rng(2026);
        const pos = new Float32Array(N * 3);
        const seed = new Float32Array(N);
        const tmp = new THREE.Vector3();
        for (let i = 0; i < N; i++) {
            camCurve.getPoint(r(), tmp);
            const a = r() * Math.PI * 2;
            const rad = 2 + r() * 13;
            pos.set([tmp.x + Math.cos(a) * rad, tmp.y + Math.sin(a) * rad * 0.7, tmp.z - 4 - r() * 14], i * 3);
            seed[i] = r();
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
        const mat = new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: { ...fog, uTime: { value: 0 }, uPx: { value: 1 }, uSpeed: { value: 0 } },
            vertexShader: /* glsl */ `
                uniform float uTime; uniform float uPx; uniform float uSpeed; attribute float aSeed; varying float vA; varying float vDepth;
                void main(){
                  vec3 p = position;
                  p.y += sin(uTime * .25 + aSeed * 30.) * .35;
                  p.x += cos(uTime * .2 + aSeed * 17.) * .3;
                  vec4 mv = modelViewMatrix * vec4(p, 1.);
                  vDepth = -mv.z;
                  gl_Position = projectionMatrix * mv;
                  gl_PointSize = uPx * (1.2 + aSeed * 2.6) * (22. / max(1., vDepth)) * (1. + uSpeed * 1.4);
                  vA = (.35 + .65 * aSeed) * (.6 + .4 * sin(uTime * (.8 + aSeed) + aSeed * 50.)) * (1. + uSpeed * 2.);
                }`,
            fragmentShader: /* glsl */ `
                ${FOG_GLSL}
                varying float vA; varying float vDepth;
                void main(){
                  float d = length(gl_PointCoord - .5);
                  float a = smoothstep(.5, .0, d) * vA * (1. - smoothstep(uFogNear, uFogFar * 1.3, vDepth));
                  gl_FragColor = vec4(vec3(.93, .94, .86) * a, a);
                }`,
        });
        return { geo, mat };
    }, [coarse]);
    useEffect(
        () => () => {
            geo.dispose();
            mat.dispose();
        },
        [geo, mat],
    );
    useFrame((s) => {
        mat.uniforms.uTime.value = s.clock.elapsedTime;
        mat.uniforms.uPx.value = s.gl.getPixelRatio();
        const sp = Math.min(1, Math.abs(worldStore.get().v) / 40);
        mat.uniforms.uSpeed.value += (sp - mat.uniforms.uSpeed.value) * 0.08;
    });
    return <points geometry={geo} material={mat} frustumCulled={false} />;
}
