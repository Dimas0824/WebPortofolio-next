"use client";
/**
 * 05 ORANGNYA — "di balik layar", harfiah. Dinding layar raksasa dari ribuan ubin (1 InstancedBufferGeometry,
 * 1 draw call). Sisi depan = layar LED yang menampilkan DIMAS; sisi belakang = jeroan layar (jalur sirkuit)
 * + SAMID. Tiap ubin berputar di sumbu Y, jadi DIMAS → SAMID = layarnya benar-benar dibalik.
 * - kamera tiba → gelombang balik dari kiri (DIMAS → SAMID); naik lagi → balik ke DIMAS
 * - klik di mana saja di section → gelombang balik dari titik klik (bolak-balik, bisa ditumpuk)
 * - pointer → ubin di dekatnya terangkat & miring
 * - lanjut ke NGOBROL → ubin membuka seperti kerai, cahaya senja tumpah lewat celah, kamera menembus layar
 */
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { worldStore } from "@/lib/v2/store";
import { CENTER, FOG_GLSL, fog, rng, sm } from "./route";

export const WALL = { w: 22, h: 12.4 };
/** gelombang yang dilacak bersamaan (klik beruntun) */
const EV = 4;

/* ── glyph wordmark (geometri sama dengan HeroWordmark, origin tiap huruf di 0) ── */
type G = "D" | "I" | "M" | "A" | "S";
const LAYOUT: Record<"DIMAS" | "SAMID", Record<G, number>> = {
    DIMAS: { D: 0, I: 56, M: 86, A: 158, S: 202 },
    SAMID: { S: 0, A: 66, M: 120, I: 192, D: 224 },
};
/** grow > 0: glyph dimekarkan (untuk garis tepi) */
function glyph(g: CanvasRenderingContext2D, k: G, grow = 0) {
    const shape = (path: Path2D, rule?: CanvasFillRule) => {
        g.fill(path, rule);
        if (grow > 0) {
            g.lineWidth = grow * 2;
            g.stroke(path);
        }
    };
    switch (k) {
        case "D":
            shape(new Path2D("M0 0 H20 V200 H0 Z"));
            shape(new Path2D("M20 0 H28 A16 16 0 0 1 44 16 V184 A16 16 0 0 1 28 200 H20 Z M20 20 H26 A4 4 0 0 1 30 24 V176 A4 4 0 0 1 26 180 H20 Z"), "evenodd");
            break;
        case "I":
            shape(new Path2D("M0 76 H20 V200 H0 Z"));
            break;
        case "M":
            shape(new Path2D("M0 0 H18 V200 H0 Z M44 0 H62 V200 H44 Z"));
            shape(new Path2D("M18 0 L31 90 L44 0 L56 0 L37 115 L25 115 L6 0 Z"));
            break;
        case "A":
            shape(new Path2D("M0 200 V94 A18 18 0 0 1 18 76 H26 A18 18 0 0 1 44 94 V200 H26 V146 H18 V200 H0 Z M18 94 H26 V128 H18 Z"), "evenodd");
            break;
        case "S":
            g.lineWidth = 20 + grow * 2;
            g.lineCap = "butt";
            g.lineJoin = "round";
            g.stroke(new Path2D("M56 10 H28 A18 18 0 0 0 10 28 V72 C10 94 56 114 56 136 V172 A18 18 0 0 1 38 190 H10"));
            break;
    }
}
function word(g: CanvasRenderingContext2D, w: "DIMAS" | "SAMID", x: number, y: number, s: number, grow = 0) {
    (Object.keys(LAYOUT[w]) as G[]).forEach((k) => {
        g.save();
        g.translate(x + LAYOUT[w][k] * s, y);
        g.scale(s, s);
        glyph(g, k, grow);
        g.restore();
    });
}

const CW = 1024;
const CH = Math.round((CW * WALL.h) / WALL.w);

/** sisi depan: luminans layar LED (DIMAS + chrome UI) */
function drawFront(): HTMLCanvasElement {
    const cv = document.createElement("canvas");
    cv.width = CW;
    cv.height = CH;
    const g = cv.getContext("2d")!;
    g.fillStyle = "#000";
    g.fillRect(0, 0, CW, CH);
    const s = (CH * 0.5) / 200;
    g.fillStyle = g.strokeStyle = "#fff";
    word(g, "DIMAS", (CW - 268 * s) / 2, (CH - 200 * s) / 2 + 8, s);
    // chrome: bilah judul + baris "kode"
    const r = rng(11);
    g.fillStyle = "#8a8a8a";
    g.fillRect(48, 40, CW - 96, 6);
    g.fillStyle = "#fff";
    g.fillRect(48, 64, 120, 16);
    g.fillStyle = "#6a6a6a";
    for (let i = 0; i < 4; i++) g.fillRect(CW - 48 - 22 * (i + 1), 64, 12, 16);
    for (let row = 0; row < 3; row++) {
        let x = 48;
        const y = CH - 92 + row * 22;
        while (x < CW - 80) {
            const w = 24 + r() * 110;
            g.fillStyle = r() > 0.8 ? "#d0d0d0" : "#555";
            g.fillRect(x, y, Math.min(w, CW - 48 - x), 10);
            x += w + 14;
        }
    }
    return cv;
}

/** sisi belakang: jeroan layar — jalur sirkuit, chip, dan SAMID */
function drawBack(): HTMLCanvasElement {
    const cv = document.createElement("canvas");
    cv.width = CW;
    cv.height = CH;
    const g = cv.getContext("2d")!;
    const bg = g.createRadialGradient(CW / 2, CH / 2, 40, CW / 2, CH / 2, CW * 0.62);
    bg.addColorStop(0, "#1d4350");
    bg.addColorStop(1, "#0d232b");
    g.fillStyle = bg;
    g.fillRect(0, 0, CW, CH);
    const r = rng(5);
    const snap = (v: number) => Math.round(v / 16) * 16;
    // jalur sirkuit ortogonal
    g.lineCap = "round";
    g.lineJoin = "round";
    for (let i = 0; i < 60; i++) {
        let x = snap(r() * CW);
        let y = snap(r() * CH);
        g.strokeStyle = r() > 0.88 ? "rgba(255,96,54,.35)" : "rgba(64,128,146,.42)";
        g.lineWidth = r() > 0.7 ? 4 : 2.5;
        g.beginPath();
        g.moveTo(x, y);
        const n = 2 + Math.floor(r() * 4);
        for (let k = 0; k < n; k++) {
            const len = snap(32 + r() * 150);
            if (k % 2 === 0) x += r() > 0.5 ? len : -len;
            else y += r() > 0.5 ? len : -len;
            g.lineTo(x, y);
        }
        g.stroke();
        g.fillStyle = "rgba(251,192,45,.7)";
        g.beginPath();
        g.arc(x, y, 3.5, 0, Math.PI * 2);
        g.fill();
    }
    // chip
    for (let i = 0; i < 5; i++) {
        const w = 60 + r() * 70;
        const h = 40 + r() * 40;
        const x = snap(r() * (CW - w));
        const y = snap(r() * (CH - h));
        g.fillStyle = "#0a1c22";
        g.fillRect(x, y, w, h);
        g.strokeStyle = "rgba(157,182,188,.5)";
        g.lineWidth = 2;
        g.strokeRect(x, y, w, h);
        g.fillStyle = "rgba(157,182,188,.6)";
        for (let px = x + 8; px < x + w - 6; px += 10) {
            g.fillRect(px, y - 6, 4, 6);
            g.fillRect(px, y + h, 4, 6);
        }
    }
    // SAMID — pelat teal timbul bergaris tepi coral (tidak bertabrakan dgn headline coral di depannya)
    const s = (CH * 0.5) / 200;
    const x0 = (CW - 268 * s) / 2;
    const y0 = (CH - 200 * s) / 2 + 8;
    g.shadowColor = "rgba(255,96,54,.55)";
    g.shadowBlur = 22;
    g.lineJoin = "miter";
    g.fillStyle = g.strokeStyle = "#ff6036";
    word(g, "SAMID", x0, y0, s, 2.6);
    g.shadowBlur = 0;
    g.fillStyle = g.strokeStyle = "#235566";
    word(g, "SAMID", x0, y0, s);
    g.fillStyle = "#fbc02d";
    g.font = "bold 20px ui-monospace, Menlo, Consolas, monospace";
    g.fillText("// DI BALIK LAYAR", 48, 72);
    return cv;
}

const VERT = /* glsl */ `
uniform float uTime; uniform float uK; uniform float uOpen; uniform float uTS; uniform vec2 uWall;
uniform vec3 uEv[${EV}]; uniform vec3 uHover;
attribute vec2 aCell; attribute float aRnd;
varying vec2 vFrontUv; varying vec2 vBackUv; varying vec2 vQ; varying float vFace; varying vec3 vN;
varying float vDepth; varying float vRnd; varying float vWob;
mat3 rot(vec3 a, float t){
  float c = cos(t), s = sin(t), C = 1. - c;
  return mat3(c + a.x*a.x*C, a.x*a.y*C + a.z*s, a.x*a.z*C - a.y*s,
              a.x*a.y*C - a.z*s, c + a.y*a.y*C, a.y*a.z*C + a.x*s,
              a.x*a.z*C + a.y*s, a.y*a.z*C - a.x*s, c + a.z*a.z*C);
}
float ease(float x){ x = clamp(x, 0., 1.); return x * x * (3. - 2. * x); }
void main(){
  // gelombang balik: tiap event menambah setengah putaran (π) di sumbu Y, merambat dari titik asalnya
  float flips = 0.; float wob = 0.; vec2 wdir = vec2(1., 0.);
  for (int i = 0; i < ${EV}; i++) {
    vec2 d = aCell - uEv[i].xy; float dist = length(d);
    float pr = ease((uTime - uEv[i].z - dist * .055 - aRnd * .12) / .7);
    flips += pr;
    float b = sin(pr * 3.14159265);
    if (b > wob) { wob = b; wdir = dist > .001 ? d / dist : vec2(1., 0.); }
  }
  float ang = 3.14159265 * (uK - ${EV}. + flips);
  // keluar: kerai membuka dari tengah
  float rc = length(aCell / (uWall * .5));
  float e = ease(uOpen * 2.2 - rc * 1.1 - aRnd * .15);
  ang += e * 1.5707963;
  // pointer
  vec2 hd = aCell - uHover.xy; float hk = uHover.z * exp(-dot(hd, hd) * .42);
  vec2 tdir = wob > .02 ? wdir : normalize(hd + vec2(1e-4));
  float tilt = wob * .55 + hk * .5;
  mat3 R = rot(normalize(vec3(-tdir.y, tdir.x, 0.)), tilt) * rot(vec3(0., 1., 0.), ang);
  vec3 p = R * (position * (1. - e));
  vec3 n = R * normal;
  p.xy += aCell * (1. + e * .9);
  p.z += wob * .9 + hk * .75 + sin(uTime * 1.1 + aCell.x * .5 + aCell.y * .35) * .04 - e * (3. + aRnd * 3.);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  vDepth = -mv.z;
  vN = normalize(normalMatrix * n);
  vFace = normal.z;
  vQ = position.xy / (uTS * .93) + .5;
  vFrontUv = (aCell + position.xy) / uWall + .5;
  vBackUv = (aCell + vec2(-position.x, position.y)) / uWall + .5;
  vRnd = aRnd; vWob = wob + hk * .6;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
${FOG_GLSL}
uniform sampler2D uFront; uniform sampler2D uBack; uniform float uTime; uniform float uN; uniform float uTS; uniform vec2 uWall;
varying vec2 vFrontUv; varying vec2 vBackUv; varying vec2 vQ; varying float vFace; varying vec3 vN;
varying float vDepth; varying float vRnd; varying float vWob;
void main(){
  vec3 col;
  if (vFace > .5) {
    // layar LED: titik-titik per ubin, sampel di pusat titik
    vec2 c = (floor(vQ * uN) + .5) / uN;
    float lum = texture2D(uFront, vFrontUv + (c - vQ) * uTS * .93 / uWall).r;
    float dotm = smoothstep(.44, .26, length(fract(vQ * uN) - .5));
    float scan = exp(-pow((fract(vFrontUv.y * .8 - uTime * .07) - .5) * 8., 2.));
    float fl = .86 + .14 * sin(uTime * 2.7 + vRnd * 40.);
    vec3 on = mix(vec3(.93, .94, .86), vec3(1., .62, .45), scan * .55);
    col = vec3(.03, .075, .09) + dotm * mix(vec3(.07, .16, .19), on * fl, lum) + dotm * scan * .1;
  } else if (vFace < -.5) {
    col = texture2D(uBack, vBackUv).rgb;
  } else {
    col = vec3(1., .38, .21) * .6; // sisi ubin: kilatan coral saat berbalik
  }
  vec3 L = normalize(vec3(-.35, .55, .9));
  float dif = .62 + .38 * max(0., dot(vN, L));
  float sp = pow(max(0., dot(vN, normalize(L + vec3(0., 0., 1.)))), 30.);
  col = col * dif + vec3(1., .86, .7) * sp * .3 + vec3(1., .45, .25) * vWob * .1;
  gl_FragColor = vec4(applyFog(col, vDepth), 1.);
}`;

export default function Layar({ coarse }: { coarse: boolean }) {
    const { wall, glow, ev } = useMemo(() => {
        const TS = coarse ? 0.62 : 0.4;
        const N = coarse ? 4 : 3;
        const cols = Math.round(WALL.w / TS);
        const rows = Math.round(WALL.h / TS);
        const box = new THREE.BoxGeometry(TS * 0.93, TS * 0.93, 0.05);
        const geo = new THREE.InstancedBufferGeometry();
        geo.index = box.index;
        geo.setAttribute("position", box.getAttribute("position"));
        geo.setAttribute("normal", box.getAttribute("normal"));
        const count = cols * rows;
        const cell = new Float32Array(count * 2);
        const rnd = new Float32Array(count);
        const r = rng(23);
        for (let y = 0; y < rows; y++)
            for (let x = 0; x < cols; x++) {
                const i = y * cols + x;
                cell[i * 2] = (x + 0.5) * TS - (cols * TS) / 2;
                cell[i * 2 + 1] = (y + 0.5) * TS - (rows * TS) / 2;
                rnd[i] = r();
            }
        geo.setAttribute("aCell", new THREE.InstancedBufferAttribute(cell, 2));
        geo.setAttribute("aRnd", new THREE.InstancedBufferAttribute(rnd, 1));
        geo.instanceCount = count;
        const tex = (c: HTMLCanvasElement) => {
            const t = new THREE.CanvasTexture(c);
            t.colorSpace = THREE.NoColorSpace;
            t.anisotropy = 4;
            return t;
        };
        const ev = Array.from({ length: EV }, () => new THREE.Vector3(0, 0, -100));
        const mat = new THREE.ShaderMaterial({
            uniforms: {
                ...fog,
                uFront: { value: tex(drawFront()) },
                uBack: { value: tex(drawBack()) },
                uTime: { value: 0 },
                uK: { value: EV },
                uOpen: { value: 0 },
                uTS: { value: TS },
                uN: { value: N },
                uWall: { value: new THREE.Vector2(cols * TS, rows * TS) },
                uEv: { value: ev },
                uHover: { value: new THREE.Vector3(0, 0, 0) },
            },
            vertexShader: VERT,
            fragmentShader: FRAG,
        });
        const wall = new THREE.Mesh(geo, mat);
        wall.frustumCulled = false;
        // cahaya di balik layar: terlihat lewat celah antar-ubin & tumpah saat kerai membuka
        const gmat = new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: { uI: { value: 0.3 } },
            vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
            fragmentShader: /* glsl */ `
                uniform float uI; varying vec2 vUv;
                void main(){
                  vec2 d = (vUv - .5) * vec2(1., .62); float g = exp(-dot(d, d) * 9.) * uI;
                  gl_FragColor = vec4(vec3(1., .42, .22) * g + vec3(.98, .75, .18) * g * g * .6, 1.);
                }`,
        });
        const glow = new THREE.Mesh(new THREE.PlaneGeometry(WALL.w * 1.5, WALL.h * 1.6), gmat);
        glow.position.z = -0.7;
        return { wall, glow, ev };
    }, [coarse]);
    useEffect(
        () => () => {
            [wall, glow].forEach((o) => {
                o.geometry.dispose();
                const m = o.material as THREE.ShaderMaterial;
                (m.uniforms.uFront?.value as THREE.Texture | undefined)?.dispose();
                (m.uniforms.uBack?.value as THREE.Texture | undefined)?.dispose();
                m.dispose();
            });
        },
        [wall, glow],
    );

    // pointer (NDC) untuk ubin yang terangkat
    const ptr = useRef({ x: 0, y: 0, at: -1 });
    useEffect(() => {
        if (!window.matchMedia("(pointer: fine)").matches) return;
        const on = (e: PointerEvent) => {
            ptr.current.x = (e.clientX / window.innerWidth) * 2 - 1;
            ptr.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
            ptr.current.at = performance.now();
        };
        window.addEventListener("pointermove", on, { passive: true });
        return () => window.removeEventListener("pointermove", on);
    }, []);

    const group = useRef<THREE.Group>(null);
    const st = useRef({ k: EV, zone: "out" as "in" | "out", lastClick: 0, glow: 0.3, pulse: 0 });
    const tmp = useMemo(
        () => ({ ray: new THREE.Raycaster(), plane: new THREE.Plane(new THREE.Vector3(0, 0, 1), -CENTER.layar.z), hit: new THREE.Vector3(), ndc: new THREE.Vector2(), hov: new THREE.Vector3() }),
        [],
    );
    useFrame((s, dt) => {
        const { w, click } = worldStore.get();
        const near = w > 3.15 && w < 4.7;
        if (group.current) group.current.visible = near;
        if (!near) return;
        const t = s.clock.elapsedTime;
        const u = (wall.material as THREE.ShaderMaterial).uniforms;
        const S = st.current;
        const push = (x: number, y: number) => {
            for (let i = 0; i < EV - 1; i++) ev[i].copy(ev[i + 1]);
            ev[EV - 1].set(x, y, t);
            S.k += 1;
            S.pulse = 1;
            u.uK.value = S.k;
        };
        const samid = (S.k - EV) % 2 === 1;
        // tiba → balik ke SAMID dari kiri; mundur → balik lagi ke DIMAS dari kanan
        const zone = w > 3.8 ? "in" : w < 3.5 ? "out" : S.zone;
        if (zone !== S.zone) {
            S.zone = zone;
            if (zone === "in" && !samid) push(-WALL.w / 2 - 1, 0);
            if (zone === "out" && samid) push(WALL.w / 2 + 1, 0);
        }
        const toLocal = (x: number, y: number) => {
            tmp.ndc.set(x, y);
            tmp.ray.setFromCamera(tmp.ndc, s.camera);
            return tmp.ray.ray.intersectPlane(tmp.plane, tmp.hit) ? tmp.hit.sub(CENTER.layar) : null;
        };
        if (click && click.t !== S.lastClick) {
            S.lastClick = click.t;
            const h = toLocal(click.x, click.y);
            if (h && w < 4.2) push(THREE.MathUtils.clamp(h.x, -WALL.w / 2, WALL.w / 2), THREE.MathUtils.clamp(h.y, -WALL.h / 2, WALL.h / 2));
        }
        // pointer: aktif ±1.5 dtk setelah bergerak
        const p = ptr.current;
        const live = p.at > 0 && performance.now() - p.at < 1500;
        const hv = u.uHover.value as THREE.Vector3;
        const h = live ? toLocal(p.x, p.y) : null;
        const k = 1 - Math.exp(-dt * 8);
        if (h) {
            hv.x += (h.x - hv.x) * k;
            hv.y += (h.y - hv.y) * k;
        }
        hv.z += ((h ? 1 : 0) - hv.z) * (1 - Math.exp(-dt * 3));
        const open = sm(3.97, 4.24, w);
        u.uTime.value = t;
        u.uOpen.value = open;
        S.pulse *= Math.exp(-dt * 1.6);
        const gTarget = 0.15 + (samid ? 0.06 : 0) + S.pulse * 0.3 + open * 0.9;
        S.glow += (gTarget - S.glow) * (1 - Math.exp(-dt * 4));
        (glow.material as THREE.ShaderMaterial).uniforms.uI.value = S.glow;
    });
    return (
        <group ref={group} position={CENTER.layar}>
            <primitive object={glow} />
            <primitive object={wall} />
        </group>
    );
}
