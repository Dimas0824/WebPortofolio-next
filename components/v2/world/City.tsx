"use client";
/**
 * 03 HASIL — "jadi sistem": blueprint berubah jadi kota. Ratusan blok (1 InstancedMesh) tumbuh dari tanah
 * bergrid saat kamera tiba, dari pusat ke luar. 14 menara bermahkota sun = 14 proyek. Garis tepi = blueprint.
 */
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { worldStore } from "@/lib/v2/store";
import { CENTER, FOG_GLSL, fog, rng, sm } from "./route";

export default function City({ coarse }: { coarse: boolean }) {
    const { mesh, ground } = useMemo(() => {
        const n = coarse ? 11 : 16;
        const gap = 1.32;
        const r = rng(80);
        const box = new THREE.BoxGeometry(1, 1, 1);
        box.translate(0, 0.5, 0);
        const N = n * n;
        const hgt = new Float32Array(N);
        const delay = new Float32Array(N);
        const hi = new Float32Array(N);
        const mat = new THREE.ShaderMaterial({
            uniforms: { ...fog, uRise: { value: 0 }, uTime: { value: 0 } },
            vertexShader: /* glsl */ `
                uniform float uRise; attribute float aH; attribute float aDelay; attribute float aHi;
                varying vec2 vUv; varying vec3 vN; varying float vDepth; varying float vHi; varying float vY; varying float vTop;
                void main(){
                  float t = clamp((uRise - aDelay) / .38, 0., 1.);
                  t = t * t * (3. - 2. * t);
                  vec3 p = position; p.y *= max(.001, aH * t);
                  vec4 wp = modelMatrix * instanceMatrix * vec4(p, 1.);
                  vec4 mv = viewMatrix * wp;
                  vDepth = -mv.z; vUv = uv; vN = normalize(mat3(modelMatrix * instanceMatrix) * normal);
                  vHi = aHi; vY = position.y; vTop = step(.5, normal.y);
                  gl_Position = projectionMatrix * mv;
                }`,
            fragmentShader: /* glsl */ `
                ${FOG_GLSL}
                uniform float uTime;
                varying vec2 vUv; varying vec3 vN; varying float vDepth; varying float vHi; varying float vY; varying float vTop;
                void main(){
                  float light = .55 + .45 * max(0., dot(vN, normalize(vec3(.4, .9, .3))));
                  vec3 base = mix(vec3(.07,.17,.21), vec3(.12,.27,.32), light);
                  // garis tepi blueprint
                  float e = min(min(vUv.x, 1. - vUv.x), min(vUv.y, 1. - vUv.y));
                  float edge = 1. - smoothstep(.0, .045, e);
                  // jendela halus (garis horizontal)
                  float win = (1. - vTop) * step(.82, fract(vY * 6.)) * .35;
                  vec3 c = base + vec3(.93,.94,.86) * (edge * .3 + win * .12);
                  // mahkota proyek
                  vec3 crown = mix(vec3(.984,.753,.176), vec3(1.,.376,.212), .35 + .35 * sin(uTime * 1.5 + vHi * 9.));
                  c = mix(c, crown, vTop * step(.5, vHi) * .92);
                  gl_FragColor = vec4(applyFog(c, vDepth * 1.15), 1.);
                }`,
        });
        const mesh = new THREE.InstancedMesh(box, mat, N);
        const m = new THREE.Matrix4();
        const projects = new Set<number>();
        while (projects.size < 14) {
            const i = (r() * N) | 0;
            const x = i % n;
            const z = (i / n) | 0;
            if (Math.abs(x - n / 2) < n * 0.38 && Math.abs(z - n / 2) < n * 0.38) projects.add(i);
        }
        for (let i = 0; i < N; i++) {
            const x = (i % n) - (n - 1) / 2;
            const z = ((i / n) | 0) - (n - 1) / 2;
            const d = Math.hypot(x, z) / (n * 0.71);
            const w = 0.55 + r() * 0.35;
            m.makeScale(w, 1, 0.55 + r() * 0.35).setPosition(x * gap, 0, z * gap);
            mesh.setMatrixAt(i, m);
            const isP = projects.has(i);
            hgt[i] = isP ? 3.6 + r() * 2.4 : 0.35 + Math.pow(r(), 2.2) * 3.2 * (1 - d * 0.6);
            delay[i] = d * 0.62 + r() * 0.05;
            hi[i] = isP ? 1 : 0;
        }
        box.setAttribute("aH", new THREE.InstancedBufferAttribute(hgt, 1));
        box.setAttribute("aDelay", new THREE.InstancedBufferAttribute(delay, 1));
        box.setAttribute("aHi", new THREE.InstancedBufferAttribute(hi, 1));
        mesh.frustumCulled = false;

        const gmat = new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            uniforms: { ...fog, uRise: { value: 0 } },
            vertexShader: /* glsl */ `
                varying vec2 vP; varying float vDepth;
                void main(){ vP = position.xy; vec4 mv = modelViewMatrix * vec4(position,1.); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
            fragmentShader: /* glsl */ `
                ${FOG_GLSL}
                uniform float uRise; varying vec2 vP; varying float vDepth;
                void main(){
                  vec2 g = abs(fract(vP / 1.32 + .5) - .5);
                  float line = 1. - smoothstep(.0, .03, min(g.x, g.y));
                  float r = length(vP);
                  float a = line * .35 * (1. - smoothstep(6., 16., r)) * smoothstep(0., .25, uRise + .1);
                  gl_FragColor = vec4(applyFog(vec3(.93,.94,.86), vDepth), a);
                }`,
        });
        const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), gmat);
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -0.01;
        return { mesh, ground };
    }, [coarse]);
    useEffect(
        () => () => {
            mesh.geometry.dispose();
            (mesh.material as THREE.Material).dispose();
            ground.geometry.dispose();
            (ground.material as THREE.Material).dispose();
        },
        [mesh, ground],
    );
    const group = useRef<THREE.Group>(null);
    useFrame((s) => {
        const { w, p } = worldStore.get();
        const near = w > 1.2 && w < 3.4;
        if (group.current) {
            group.current.visible = near;
            group.current.rotation.y = -0.25 + p[2] * 0.5;
        }
        if (!near) return;
        const rise = Math.min(1.05, sm(1.35, 2, w) * 0.75 + p[2] * 0.4);
        (mesh.material as THREE.ShaderMaterial).uniforms.uRise.value = rise;
        (mesh.material as THREE.ShaderMaterial).uniforms.uTime.value = s.clock.elapsedTime;
        (ground.material as THREE.ShaderMaterial).uniforms.uRise.value = rise;
    });
    return (
        <group ref={group} position={CENTER.city}>
            <primitive object={ground} />
            <primitive object={mesh} />
        </group>
    );
}
