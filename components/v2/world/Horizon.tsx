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
                    void main(){
                      float x = abs(vUv.x - .5);
                      float lane = smoothstep(.08 + (1. - vUv.y) * .1, .0, x);
                      float wav = step(.62, fract(vUv.y * 60. + sin(vUv.x * 80. + uTime) * .2 - uTime * .4));
                      vec3 c = vec3(.04,.11,.14) + vec3(.984,.753,.176) * lane * wav * vUv.y * .9;
                      gl_FragColor = vec4(c, uOn);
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
            sun.current.position.y = -1.2 + on * 3.2;
            (sun.current.material as THREE.MeshBasicMaterial).opacity = on;
        }
    });
    return (
        <group ref={group} position={CENTER.sun}>
            <primitive object={sky} position={[0, 8, -14]} />
            <mesh ref={sun} position={[0, 2, -12]}>
                <circleGeometry args={[5.5, 64]} />
                <meshBasicMaterial color="#ffd27a" transparent toneMapped={false} />
            </mesh>
            <primitive object={sea} position={[0, -1.2, 22]} />
        </group>
    );
}
