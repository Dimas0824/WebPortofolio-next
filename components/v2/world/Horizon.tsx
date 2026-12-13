"use client";
/**
 * 06 NGOBROL — cakrawala senja: langit bergradasi, matahari v2-sun dengan pendar, laut gelap memantulkan
 * jalur cahaya. Benang coral tiba di sini sebagai garis lurus sempurna.
 */
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { worldStore } from "@/lib/v2/store";
import { CENTER, sm } from "./route";

export default function Horizon() {
    const { sky, sea } = useMemo(() => {
        const sky = new THREE.Mesh(
            new THREE.PlaneGeometry(320, 140),
            new THREE.ShaderMaterial({
                depthWrite: false,
                uniforms: { uTime: { value: 0 }, uOn: { value: 0 } },
                vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
                fragmentShader: /* glsl */ `
                    uniform float uTime; uniform float uOn; varying vec2 vUv;
                    void main(){
                      float y = vUv.y;                       // 0 bawah .. 1 atas; cakrawala ≈ .5
                      vec3 top = vec3(.078,.188,.231);
                      vec3 warm = vec3(1.,.376,.212);
                      vec3 gold = vec3(.984,.753,.176);
                      float h = smoothstep(.62, .5, y) * smoothstep(.36, .5, y);
                      vec3 c = mix(top, warm * .55 + top * .45, smoothstep(.8, .5, y));
                      c = mix(c, gold, h * .55);
                      float d = length((vUv - vec2(.5, .53)) * vec2(2.3, 1.));
                      c += gold * smoothstep(.35, .0, d) * .45;
                      gl_FragColor = vec4(mix(top, c, uOn), 1.);
                    }`,
            }),
        );
        const sea = new THREE.Mesh(
            new THREE.PlaneGeometry(320, 70, 1, 1),
            new THREE.ShaderMaterial({
                transparent: true,
                depthWrite: false,
                uniforms: { uTime: { value: 0 }, uOn: { value: 0 } },
                vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
                fragmentShader: /* glsl */ `
                    uniform float uTime; uniform float uOn; varying vec2 vUv;
                    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
                    void main(){
                      float x = abs(vUv.x - .5);
                      float far = vUv.y;                                   // 1 = cakrawala
                      float lane = smoothstep(.16 * (1.15 - far), .0, x);   // jalur pantulan menyempit ke cakrawala
                      vec2 g = vec2(vUv.x * 220., vUv.y * 90. - uTime * .35);
                      float glint = smoothstep(.93, 1., h(floor(g))) * (.5 + .5 * sin(uTime * 3. + h(floor(g)) * 30.));
                      vec3 deep = mix(vec3(.03,.09,.11), vec3(.10,.16,.17), far);
                      vec3 warm = mix(vec3(1.,.376,.212), vec3(.984,.753,.176), far);
                      vec3 c = deep + warm * (lane * (.25 + glint * .9) * far + smoothstep(.8, 1., far) * .18);
                      gl_FragColor = vec4(c, uOn * smoothstep(0., .12, far + .05));
                    }`,
            }),
        );
        sea.rotation.x = -Math.PI / 2;
        return { sky, sea };
    }, []);
    useEffect(
        () => () => {
            [sky, sea].forEach((o) => {
                o.geometry.dispose();
                (o.material as THREE.Material).dispose();
            });
        },
        [sky, sea],
    );
    const group = useRef<THREE.Group>(null);
    const sun = useRef<THREE.Mesh>(null);
    useFrame((s) => {
        const { w } = worldStore.get();
        const on = sm(4.15, 4.95, w);
        if (group.current) group.current.visible = on > 0.001;
        if (on <= 0.001) return;
        (sky.material as THREE.ShaderMaterial).uniforms.uOn.value = on;
        (sea.material as THREE.ShaderMaterial).uniforms.uOn.value = on;
        (sea.material as THREE.ShaderMaterial).uniforms.uTime.value = s.clock.elapsedTime;
        if (sun.current) {
            sun.current.position.y = -3.2 + on * 4.4;
            const u = (sun.current.material as THREE.ShaderMaterial).uniforms;
            u.uOn.value = on;
            u.uTime.value = s.clock.elapsedTime;
        }
    });
    return (
        <group ref={group} position={CENTER.sun}>
            <primitive object={sky} position={[0, 8, -14]} />
            <mesh ref={sun} position={[13, 2, -12]}>
                <planeGeometry args={[26, 26]} />
                <shaderMaterial
                    transparent
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                    uniforms={{ uOn: { value: 0 }, uTime: { value: 0 } }}
                    vertexShader={`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`}
                    fragmentShader={`
                        uniform float uOn; uniform float uTime; varying vec2 vUv;
                        void main(){
                          float d = length(vUv - .5) * 2.;
                          float disc = smoothstep(.42, .4, d);
                          float halo = pow(max(0., 1. - d), 2.6) * (.75 + .05 * sin(uTime * 1.3));
                          vec3 c = mix(vec3(1., .5, .22), vec3(1., .86, .5), smoothstep(.4, 0., d)) * disc + vec3(1., .55, .25) * halo * .9;
                          gl_FragColor = vec4(c * uOn, 1.);
                        }`}
                />
            </mesh>
            <primitive object={sea} position={[0, -1.2, 22]} />
        </group>
    );
}
