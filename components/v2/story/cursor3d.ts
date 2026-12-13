/**
 * Kursor 3D: seutas benang coral — saat diam berupa gulungan kusut (torus knot 2,3 + getaran),
 * di atas elemen interaktif terurai jadi cincin rapi (kusut → lurus, cerita DIBALIK dalam 30px).
 * Klik → kursornya dibalik (setengah putaran). Kemiringan mengikuti kecepatan gerak.
 * Seluruh tabung dihitung di vertex shader → morph tanpa membangun ulang geometri.
 * Modul ini di-import dinamis (three tidak masuk first-load).
 */
import * as THREE from "three";

export type CursorFrame = { hover: number; vx: number; vy: number; click: number; visible: boolean };
export type Cursor3D = { frame(dt: number, f: CursorFrame): void; dispose(): void };

const SEG = 260;
const RAD = 12;

const VERT = /* glsl */ `
uniform float uMorph; uniform float uTime; uniform float uSquash;
varying vec3 vN; varying vec3 vP; varying float vT;
vec3 curve(float t){
  float f = t * 6.2831853;
  float m = clamp(uMorph, -.2, 1.2);
  float R = mix(.48, 1.2, m);
  float r = mix(.25, .075, m); // cincin = dua helai terpilin (tetap terasa 3D)
  vec3 c = vec3((R + r * cos(3. * f)) * cos(2. * f), (R + r * cos(3. * f)) * sin(2. * f), r * sin(3. * f) * 1.4);
  // kusut: getaran halus yang hilang saat terurai
  float j = (1. - clamp(m, 0., 1.)) * .035;
  c += j * vec3(sin(11. * f + uTime * 2.), cos(13. * f - uTime * 1.6), sin(7. * f + uTime));
  return c;
}
void main(){
  float t = position.x; float a = position.y;
  vec3 c = curve(t);
  vec3 T = normalize(curve(t + .002) - curve(t - .002));
  vec3 N = normalize(cross(T, vec3(0., 0., 1.)));
  vec3 B = cross(T, N);
  vec3 n = cos(a) * N + sin(a) * B;
  float tube = mix(.12, .075, clamp(uMorph, 0., 1.));
  vec3 p = c + n * tube;
  p.xy *= 1. + uSquash * .25; p.z *= 1. - uSquash * .4;
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  vN = normalize(normalMatrix * n); vP = mv.xyz; vT = t;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
uniform float uMorph; uniform float uTime;
varying vec3 vN; varying vec3 vP; varying float vT;
void main(){
  vec3 N = normalize(vN); vec3 V = normalize(-vP);
  if (!gl_FrontFacing) N = -N;
  vec3 L = normalize(vec3(-.5, .75, .8));
  float dif = max(dot(N, L), 0.);
  float sp = pow(max(dot(N, normalize(L + V)), 0.), 42.);
  float rim = pow(1. - max(dot(N, V), 0.), 2.4);
  vec3 coral = vec3(1., .376, .212); vec3 sun = vec3(.984, .753, .176);
  float m = clamp(uMorph, 0., 1.);
  // cincin: kilau matahari mengalir di sepanjang benang
  vec3 base = mix(coral, mix(coral, sun, .5 + .5 * sin(vT * 25.13 - uTime * 4.)), m * .7);
  vec3 col = base * (.32 + .78 * dif) + vec3(1., .95, .86) * sp * .95 + sun * rim * .5;
  gl_FragColor = vec4(col, 1.);
}`;

export function createCursor3D(canvas: HTMLCanvasElement, size: number): Cursor3D | null {
    let renderer: THREE.WebGLRenderer;
    try {
        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power", premultipliedAlpha: true });
    } catch {
        return null;
    }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(size, size, false);
    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    cam.position.z = 10;

    const n = (SEG + 1) * (RAD + 1);
    const pos = new Float32Array(n * 3);
    for (let i = 0; i <= SEG; i++)
        for (let j = 0; j <= RAD; j++) {
            const k = (i * (RAD + 1) + j) * 3;
            pos[k] = i / SEG;
            pos[k + 1] = (j / RAD) * Math.PI * 2;
        }
    const idx: number[] = [];
    for (let i = 0; i < SEG; i++)
        for (let j = 0; j < RAD; j++) {
            const a = i * (RAD + 1) + j;
            const b = a + RAD + 1;
            idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setIndex(idx);
    const uni = { uMorph: { value: 0 }, uTime: { value: 0 }, uSquash: { value: 0 } };
    const mat = new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);

    const s = { morph: 0, mv: 0, spin: 0, tx: 0, ty: 0, flipCur: 0, flipFrom: 0, flipTo: 0, flipAt: -10, lastClick: 0, time: 0, squash: 0 };
    const backOut = (x: number) => {
        const c = 1.9;
        return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
    };

    return {
        frame(dt, f) {
            if (!f.visible) return;
            dt = Math.min(dt, 0.05);
            s.time += dt;
            // pegas (sedikit memantul) kusut ↔ cincin
            const acc = 210 * (f.hover - s.morph) - 17 * s.mv;
            s.mv += acc * dt;
            s.morph += s.mv * dt;
            const m = Math.min(1, Math.max(0, s.morph));
            const speed = Math.hypot(f.vx, f.vy);
            s.spin += dt * ((1.1 + speed * 0.05) * (1 - m) + 0.35 * m);
            const k = 1 - Math.exp(-dt * 10);
            s.tx += (Math.max(-1, Math.min(1, f.vy * 0.045)) * (1 - m * 0.6) - s.tx) * k;
            s.ty += (Math.max(-1, Math.min(1, f.vx * 0.045)) * (1 - m * 0.6) - s.ty) * k;
            if (f.click !== s.lastClick) {
                s.lastClick = f.click;
                s.flipFrom = s.flipCur;
                s.flipTo += Math.PI;
                s.flipAt = s.time;
                s.squash = 1;
            }
            const fp = Math.min(1, (s.time - s.flipAt) / 0.6);
            s.flipCur = s.flipFrom + (s.flipTo - s.flipFrom) * (fp >= 1 ? 1 : backOut(fp));
            s.squash *= Math.exp(-dt * 7);
            const wob = Math.sin(s.time * 1.5) * 0.3 * m;
            mesh.rotation.set(s.tx + 0.35 + wob, s.ty + s.flipCur + Math.cos(s.time * 1.1) * 0.35 * m, s.spin);
            uni.uMorph.value = s.morph;
            uni.uTime.value = s.time;
            uni.uSquash.value = s.squash;
            renderer.render(scene, cam);
        },
        dispose() {
            geo.dispose();
            mat.dispose();
            renderer.dispose();
        },
    };
}
