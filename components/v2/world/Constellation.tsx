"use client";
/**
 * 04 ALAT — 14 proyek sebagai bintang. Proyek yang berbagi alat terhubung garis tipis.
 * Hover satu alat di DOM (worldStore.tool) → inti menyala, garis coral menjulur ke proyek pemakainya.
 */
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { worldStore } from "@/lib/v2/store";
import { getToolUsage, getWorkGroups } from "@/lib/v2/data";
import { CENTER, FOG_GLSL, fog } from "./route";

export default function Constellation() {
    const { names, usage, pts, nodes, edges, rays, rayPos } = useMemo(() => {
        const names = getWorkGroups().flatMap((g) => g.works.map((w) => w.short));
        const usage = getToolUsage();
        const N = names.length;
        const pts: THREE.Vector3[] = [];
        const ga = Math.PI * (3 - Math.sqrt(5));
        for (let i = 0; i < N; i++) {
            const y = 1 - (i / (N - 1)) * 2;
            const rr = Math.sqrt(1 - y * y);
            pts.push(new THREE.Vector3(Math.cos(ga * i) * rr * 3.6, y * 2.6, Math.sin(ga * i) * rr * 3.6));
        }
        // node: Points dgn atribut lit (diperbarui per frame)
        const g = new THREE.BufferGeometry().setFromPoints(pts);
        g.setAttribute("aLit", new THREE.BufferAttribute(new Float32Array(N), 1));
        const nm = new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: { ...fog, uPx: { value: 1 }, uTime: { value: 0 } },
            vertexShader: /* glsl */ `
                uniform float uPx; uniform float uTime; attribute float aLit; varying float vLit; varying float vDepth;
                void main(){ vLit = aLit; vec4 mv = modelViewMatrix * vec4(position,1.); vDepth = -mv.z;
                  gl_Position = projectionMatrix * mv;
                  gl_PointSize = uPx * (14. + aLit * 22. + sin(uTime * 2. + position.x * 3.) * 2.) * (12. / vDepth); }`,
            fragmentShader: /* glsl */ `
                ${FOG_GLSL}
                varying float vLit; varying float vDepth;
                void main(){ float d = length(gl_PointCoord - .5);
                  float core = smoothstep(.18, .0, d); float halo = smoothstep(.5, .0, d) * .55;
                  vec3 c = mix(vec3(.93,.94,.86), vec3(1.,.376,.212), vLit);
                  float a = (core + halo) * (.55 + .45 * vLit);
                  gl_FragColor = vec4(c * a, a); }`,
        });
        const nodes = new THREE.Points(g, nm);
        // tepi: proyek yang berbagi alat
        const pairs: number[] = [];
        Object.values(usage).forEach((list) => {
            const idx = list.map((n) => names.indexOf(n)).filter((i) => i >= 0);
            for (let a = 0; a < idx.length; a++) for (let b = a + 1; b < idx.length; b++) pairs.push(idx[a], idx[b]);
        });
        const ep: number[] = [];
        pairs.forEach((i) => ep.push(pts[i].x, pts[i].y, pts[i].z));
        const eg = new THREE.BufferGeometry();
        eg.setAttribute("position", new THREE.Float32BufferAttribute(ep, 3));
        const edges = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: "#9db6bc", transparent: true, opacity: 0.16, depthWrite: false }));
        // sinar dari inti ke proyek pemakai alat aktif
        const rayPos = new Float32Array(N * 6);
        const rg = new THREE.BufferGeometry();
        rg.setAttribute("position", new THREE.BufferAttribute(rayPos, 3));
        rg.setDrawRange(0, 0);
        const rays = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: "#ff6036", transparent: true, opacity: 0.95, depthWrite: false }));
        return { names, usage, pts, nodes, edges, rays, rayPos };
    }, []);
    useEffect(
        () => () => {
            [nodes, edges, rays].forEach((o) => {
                o.geometry.dispose();
                (o.material as THREE.Material).dispose();
            });
        },
        [nodes, edges, rays],
    );
    const group = useRef<THREE.Group>(null);
    const core = useRef<THREE.Mesh>(null);
    const lit = useRef(new Float32Array(names.length));
    useFrame((s, dt) => {
        const { w, tool } = worldStore.get();
        const near = w > 2.2 && w < 4.4;
        if (group.current) {
            group.current.visible = near;
            group.current.rotation.y += dt * 0.08;
            group.current.rotation.x = Math.sin(s.clock.elapsedTime * 0.2) * 0.12;
        }
        if (!near) return;
        const on = new Set(tool ? usage[tool] ?? [] : []);
        const attr = nodes.geometry.getAttribute("aLit") as THREE.BufferAttribute;
        let k = 0;
        names.forEach((n, i) => {
            const target = on.has(n) ? 1 : 0;
            lit.current[i] += (target - lit.current[i]) * (1 - Math.exp(-dt * 8));
            attr.setX(i, lit.current[i]);
            if (target) {
                rayPos.set([0, 0, 0, pts[i].x, pts[i].y, pts[i].z], k * 6);
                k++;
            }
        });
        attr.needsUpdate = true;
        rays.geometry.setDrawRange(0, k * 2);
        rays.geometry.getAttribute("position").needsUpdate = true;
        const m = nodes.material as THREE.ShaderMaterial;
        m.uniforms.uPx.value = s.gl.getPixelRatio();
        m.uniforms.uTime.value = s.clock.elapsedTime;
        if (core.current) {
            const t = tool ? 1.35 : 1;
            core.current.scale.lerp(new THREE.Vector3(t, t, t), 1 - Math.exp(-dt * 6));
        }
    });
    return (
        <group ref={group} position={CENTER.stars}>
            <primitive object={edges} />
            <primitive object={rays} />
            <primitive object={nodes} />
            <mesh ref={core}>
                <icosahedronGeometry args={[0.42, 1]} />
                <meshBasicMaterial color="#fbc02d" wireframe toneMapped={false} />
            </mesh>
        </group>
    );
}
