"use client";
/**
 * 05 ORANGNYA — kolam koi di garasi, versi realtime. Permukaan air semi-transparan (kaustik + riak),
 * koi (1 InstancedMesh, tubuh bergelombang di vertex shader) berenang melingkar di bawahnya, teratai.
 * Easter egg: klik kolam (lewat DOM → worldStore.click) → riak di titik itu + koi terdekat berbalik arah.
 */
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { worldStore } from "@/lib/v2/store";
import { CENTER, FOG_GLSL, fog, rng } from "./route";

function drawKoi(): HTMLCanvasElement {
    const cv = document.createElement("canvas");
    cv.width = 256;
    cv.height = 100;
    const g = cv.getContext("2d")!;
    // sirip (semi transparan)
    g.fillStyle = "rgba(255,96,54,.55)";
    g.beginPath();
    g.ellipse(150, 22, 26, 12, -0.5, 0, Math.PI * 2);
    g.ellipse(150, 78, 26, 12, 0.5, 0, Math.PI * 2);
    g.fill();
    // ekor
    g.beginPath();
    g.moveTo(52, 50);
    g.bezierCurveTo(30, 30, 14, 14, 4, 10);
    g.bezierCurveTo(14, 40, 14, 60, 4, 90);
    g.bezierCurveTo(14, 86, 30, 70, 52, 50);
    g.fill();
    // badan
    g.fillStyle = "#f3efe2";
    g.beginPath();
    g.moveTo(48, 50);
    g.bezierCurveTo(90, 18, 190, 14, 236, 40);
    g.bezierCurveTo(254, 50, 254, 52, 236, 62);
    g.bezierCurveTo(190, 86, 90, 82, 48, 50);
    g.fill();
    // corak
    g.fillStyle = "#ff6036";
    g.beginPath();
    g.ellipse(170, 44, 30, 16, 0.2, 0, Math.PI * 2);
    g.ellipse(110, 58, 22, 11, -0.3, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#fbc02d";
    g.beginPath();
    g.ellipse(214, 50, 12, 9, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#14303b";
    g.beginPath();
    g.arc(232, 44, 3, 0, Math.PI * 2);
    g.arc(232, 58, 3, 0, Math.PI * 2);
    g.fill();
    return cv;
}

const KOI = 7;
const R = 9.5;

export default function Pond({ coarse }: { coarse: boolean }) {
    const fish = useMemo(() => {
        const r = rng(7);
        return Array.from({ length: KOI }, (_, i) => ({
            rad: 2 + r() * 5.5,
            th: r() * Math.PI * 2,
            om: 0.18 + r() * 0.16,
            dir: (i % 3 === 0 ? -1 : 1) as number,
            cur: (i % 3 === 0 ? -1 : 1) as number,
            ecc: 0.65 + r() * 0.3,
            s: 0.75 + r() * 0.5,
        }));
    }, []);
    const { koi, water, pads, rim } = useMemo(() => {
        const geo = new THREE.PlaneGeometry(1.7, 0.66, 24, 1);
        geo.rotateX(-Math.PI / 2);
        const phase = new Float32Array(KOI).map((_, i) => i * 1.7);
        geo.setAttribute("aPhase", new THREE.InstancedBufferAttribute(phase, 1));
        const tex = new THREE.CanvasTexture(drawKoi());
        tex.colorSpace = THREE.NoColorSpace;
        const kmat = new THREE.ShaderMaterial({
            transparent: true,
            uniforms: { ...fog, uMap: { value: tex }, uTime: { value: 0 } },
            vertexShader: /* glsl */ `
                uniform float uTime; attribute float aPhase; varying vec2 vUv; varying float vDepth;
                void main(){
                  vec3 p = position;
                  float tail = (.85 - p.x) / 1.7;
                  p.z += sin(p.x * 4.5 - uTime * 6. + aPhase) * .12 * tail * tail;
                  vUv = uv;
                  vec4 mv = modelViewMatrix * instanceMatrix * vec4(p, 1.);
                  vDepth = -mv.z; gl_Position = projectionMatrix * mv;
                }`,
            fragmentShader: /* glsl */ `
                ${FOG_GLSL}
                uniform sampler2D uMap; varying vec2 vUv; varying float vDepth;
                void main(){ vec4 c = texture2D(uMap, vUv); if (c.a < .05) discard; gl_FragColor = vec4(applyFog(c.rgb, vDepth), c.a); }`,
        });
        const koi = new THREE.InstancedMesh(geo, kmat, KOI);
        koi.frustumCulled = false;
        koi.position.y = -0.32;

        const wmat = new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            uniforms: { ...fog, uTime: { value: 0 }, uRip: { value: new THREE.Vector4(0, 0, -99, 0) } },
            vertexShader: /* glsl */ `
                varying vec2 vP; varying float vDepth;
                void main(){ vP = position.xy; vec4 mv = modelViewMatrix * vec4(position,1.); vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
            fragmentShader: /* glsl */ `
                ${FOG_GLSL}
                uniform float uTime; uniform vec4 uRip; varying vec2 vP; varying float vDepth;
                void main(){
                  vec2 p = vP * .55;
                  float c1 = sin(p.x * 2.1 + uTime * .6) + sin(p.y * 2.4 - uTime * .5) + sin((p.x + p.y) * 1.6 + uTime * .4);
                  float c2 = sin(p.x * 3.7 - uTime * .7 + 1.3) + sin(p.y * 3.1 + uTime * .55);
                  float caus = pow(1. - abs(sin(c1 * 1.4 + c2 * .6)), 8.) * .5;
                  float t = uTime - uRip.z;
                  float d = length(vP - uRip.xy);
                  float ring = sin(d * 7. - t * 9.) * exp(-t * 1.1) * exp(-d * .25) * smoothstep(t * 3.2 + .5, t * 3.2 - .5, d);
                  float r = length(vP) / ${R.toFixed(1)};
                  vec3 deep = mix(vec3(.04,.13,.16), vec3(.106,.239,.290), smoothstep(1., .2, r));
                  vec3 col = deep + vec3(.93,.94,.86) * (caus + max(0., ring) * .55);
                  float a = .62 + caus * .3;
                  gl_FragColor = vec4(applyFog(col, vDepth), a * smoothstep(1., .97, r));
                }`,
        });
        const water = new THREE.Mesh(new THREE.CircleGeometry(R, 96), wmat);
        water.rotation.x = -Math.PI / 2;
        water.renderOrder = 2;

        const pr = rng(31);
        const padGeo = new THREE.CircleGeometry(0.62, 28, 0.3, Math.PI * 2 - 0.6);
        padGeo.rotateX(-Math.PI / 2);
        const pads = new THREE.InstancedMesh(padGeo, new THREE.MeshBasicMaterial({ color: "#2f6b5a", toneMapped: false }), coarse ? 5 : 9);
        const m = new THREE.Matrix4();
        for (let i = 0; i < pads.count; i++) {
            const a = pr() * Math.PI * 2;
            const rr = 4 + pr() * 4.6;
            const s = 0.7 + pr() * 0.9;
            m.compose(new THREE.Vector3(Math.cos(a) * rr, 0.03, Math.sin(a) * rr), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, pr() * 6, 0)), new THREE.Vector3(s, 1, s));
            pads.setMatrixAt(i, m);
        }
        pads.renderOrder = 3;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(R + 0.15, 0.32, 10, 96), new THREE.MeshBasicMaterial({ color: "#2a5c6d", toneMapped: false }));
        rim.rotation.x = -Math.PI / 2;
        return { koi, water, pads, rim };
    }, [coarse]);
    useEffect(
        () => () => {
            [koi, water, pads, rim].forEach((o) => {
                o.geometry.dispose();
                const mm = o.material as THREE.ShaderMaterial;
                (mm.uniforms?.uMap?.value as THREE.Texture | undefined)?.dispose();
                mm.dispose();
            });
        },
        [koi, water, pads, rim],
    );
    const group = useRef<THREE.Group>(null);
    const lastClick = useRef(0);
    const ray = useMemo(() => new THREE.Raycaster(), []);
    const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), -CENTER.pond.y), []);
    const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3(), hit: new THREE.Vector3() }), []);
    useFrame((st, dt) => {
        const { w, click } = worldStore.get();
        const near = w > 3.2 && w < 5.6;
        if (group.current) group.current.visible = near;
        if (!near) return;
        const t = st.clock.elapsedTime;
        (koi.material as THREE.ShaderMaterial).uniforms.uTime.value = t;
        const wu = (water.material as THREE.ShaderMaterial).uniforms;
        wu.uTime.value = t;
        // klik kolam
        if (click && click.t !== lastClick.current) {
            lastClick.current = click.t;
            ray.setFromCamera(new THREE.Vector2(click.x, click.y), st.camera);
            if (ray.ray.intersectPlane(plane, tmp.hit)) {
                const lx = tmp.hit.x - CENTER.pond.x;
                const lz = tmp.hit.z - CENTER.pond.z;
                if (Math.hypot(lx, lz) < R) {
                    wu.uRip.value.set(lx, -lz, t, 0);
                    let bi = 0;
                    let bd = Infinity;
                    fish.forEach((f, i) => {
                        const d = Math.hypot(Math.cos(f.th) * f.rad - lx, Math.sin(f.th) * f.rad * f.ecc - lz);
                        if (d < bd) {
                            bd = d;
                            bi = i;
                        }
                    });
                    fish[bi].dir *= -1;
                }
            }
        }
        fish.forEach((f, i) => {
            f.cur += (f.dir - f.cur) * (1 - Math.exp(-dt * 2.2));
            f.th += f.cur * f.om * dt;
            const x = Math.cos(f.th) * f.rad;
            const z = Math.sin(f.th) * f.rad * f.ecc;
            const vx = -Math.sin(f.th) * f.cur;
            const vz = Math.cos(f.th) * f.rad * f.ecc * f.cur / f.rad;
            tmp.e.set(0, Math.atan2(-vz, vx), 0);
            tmp.q.setFromEuler(tmp.e);
            tmp.p.set(x, 0, z);
            tmp.s.setScalar(f.s);
            tmp.m.compose(tmp.p, tmp.q, tmp.s);
            koi.setMatrixAt(i, tmp.m);
        });
        koi.instanceMatrix.needsUpdate = true;
    });
    return (
        <group ref={group} position={CENTER.pond}>
            <primitive object={rim} />
            <primitive object={koi} />
            <primitive object={water} />
            <primitive object={pads} />
        </group>
    );
}
