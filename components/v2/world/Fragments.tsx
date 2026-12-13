"use client";
/**
 * 02 DIBALIK — fragmen "masalah" (sticky note, spreadsheet, invoice, toast error, grafik, chat).
 * 1 InstancedBufferGeometry (1 draw call). Progress lokal section 02:
 *   datang (kamera tiba) → melayang & berputar, DoF palsu → berbalik satu per satu (blueprint) → grid →
 *   benang coral menjahit grid → melebur ke rect 4 kartu DOM → kartu DOM mengambil alih.
 */
import { useFrame, useThree } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { worldStore, type Rect } from "@/lib/v2/store";
import { CELLS, KINDS, drawAtlas, uvOf } from "./atlas";
import { CENTER, FOG_GLSL, VIS_H, fog, rng, sm } from "./route";

/** progress section 02 (0..1) → timeline internal fragmen (dulu 0.30..0.95 di jembatan) */
const inner = (p1: number) => 0.3 + p1 * 0.65;

function toWorld(r: Rect, vw: number, vh: number) {
    const h = VIS_H;
    const w = (h * vw) / vh;
    return { x: ((r.x + r.w / 2) / vw) * w - w / 2, y: -(((r.y + r.h / 2) / vh) * h - h / 2), w: (r.w / vw) * w, h: (r.h / vh) * h };
}

const VERT = /* glsl */ `
uniform float uP; uniform float uTime; uniform float uDof; uniform float uAppear; uniform float uFade;
uniform vec4 uCards[4]; uniform vec2 uGridSize;
attribute vec4 aFront; attribute vec2 aSize; attribute vec3 aScatter; attribute vec3 aGrid;
attribute float aCard; attribute float aSeed; attribute float aOrder; attribute float aLead;
varying vec2 vUv; varying vec4 vFront; varying float vAlpha; varying float vBlur; varying float vDepth;
float sm(float a, float b, float x){ float t = clamp((x-a)/(b-a), 0., 1.); return t*t*(3.-2.*t); }
mat3 rX(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
mat3 rY(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
mat3 rZ(float a){ float c=cos(a), s=sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }
void main(){
  float appear = sm(aSeed*.45, .55 + aSeed*.45, uAppear);
  float fs = .45 + aOrder*.2;
  float flip = sm(fs, fs + .05, uP);
  float toGrid = sm(fs - .01, fs + .07, uP);
  float toCard = sm(.755 + aCard*.012, .855 + aCard*.012, uP);
  vec3 wob = vec3(sin(uTime*.5 + aSeed*40.)*.16, cos(uTime*.42 + aSeed*23.)*.13, sin(uTime*.3 + aSeed*11.)*.25);
  vec3 sc = aScatter + wob;
  sc.z -= (1. - appear) * 9.;
  sc.y += (1. - appear) * (aSeed - .5) * 6.;
  vec4 card = uCards[int(aCard + .5)];
  vec3 pos = mix(sc, aGrid, toGrid);
  pos = mix(pos, vec3(card.xy, 0.), toCard);
  vec2 size = mix(aSize, uGridSize, toGrid);
  size = mix(size, card.zw, toCard) * mix(.5, 1., appear);
  float spin = 1. - toGrid;
  float ry = spin * (sin(uTime*.22 + aSeed*7.)*.7 + (1. - appear) * 3.) + flip*3.14159265;
  float rx = spin * cos(uTime*.19 + aSeed*5.)*.4;
  float rz = spin * ((aSeed - .5)*.9 + sin(uTime*.27 + aSeed*3.)*.14);
  vec3 p = rY(ry) * (rX(rx) * (rZ(rz) * vec3(position.xy * size, 0.)));
  vec4 mv = modelViewMatrix * vec4(p + pos, 1.);
  gl_Position = projectionMatrix * mv;
  vUv = uv; vFront = aFront;
  vDepth = -mv.z;
  vBlur = uDof * clamp(abs(vDepth - 10.) * .5, 0., 2.6) * spin;
  vAlpha = appear * uFade * mix(1., aLead, sm(.8, 1., toCard)) * smoothstep(1.2, 3.2, vDepth);
}`;
const FRAG = /* glsl */ `
${FOG_GLSL}
uniform sampler2D uMap; uniform vec4 uBack;
varying vec2 vUv; varying vec4 vFront; varying float vAlpha; varying float vBlur; varying float vDepth;
void main(){
  vec2 uv = gl_FrontFacing ? vFront.xy + vUv*vFront.zw : uBack.xy + vec2(1. - vUv.x, vUv.y)*uBack.zw;
  vec4 c = texture2D(uMap, uv, vBlur);
  c.a *= vAlpha;
  if (c.a < .02) discard;
  gl_FragColor = vec4(applyFog(c.rgb, vDepth * .5), c.a);
}`;

type Cell = { x: number; y: number; card: number; order: number; lead: boolean };
type Grid = { visW: number; cw: number; ch: number; cells: Cell[]; path: THREE.Vector3[] };

function useGrid(coarse: boolean): Grid {
    const size = useThree((s) => s.size);
    const [key, setKey] = useState(() => JSON.stringify(worldStore.get().cards));
    useEffect(
        () =>
            worldStore.subscribe(() => {
                const k = JSON.stringify(worldStore.get().cards);
                setKey((p) => (p === k ? p : k));
            }),
        [],
    );
    return useMemo(() => {
        const visW = (VIS_H * size.width) / size.height;
        const [cols, rows] = coarse ? [4, 3] : [6, 4];
        const aspect = 1 / 0.88;
        const cw = Math.min((visW * 0.74) / cols, (VIS_H * 0.44) / rows / aspect) * 0.8;
        const ch = cw * aspect;
        const gapX = cw * 0.22;
        const gapY = ch * 0.16;
        const gw = cols * cw + (cols - 1) * gapX;
        const gh = rows * ch + (rows - 1) * gapY;
        const cy0 = -VIS_H * 0.13;
        const cards = (JSON.parse(key) as Rect[]).map((r) => toWorld(r, size.width, size.height));
        const cells: Cell[] = [];
        for (let r = 0; r < rows; r++)
            for (let c = 0; c < cols; c++) {
                const x = -gw / 2 + cw / 2 + c * (cw + gapX);
                const y = cy0 + gh / 2 - ch / 2 - r * (ch + gapY);
                let best = ((c * 4) / cols) | 0;
                let bd = Infinity;
                cards.forEach((k, i) => {
                    const d = (k.x - x) ** 2 + (k.y - y) ** 2;
                    if (d < bd) {
                        bd = d;
                        best = i;
                    }
                });
                cells.push({ x, y, card: best, order: (r * cols + (r % 2 ? cols - 1 - c : c)) / (rows * cols - 1), lead: false });
            }
        for (let i = 0; i < 4; i++) {
            const k = cards[i];
            let li = -1;
            let ld = Infinity;
            cells.forEach((c, j) => {
                if (c.card !== i) return;
                const d = k ? (k.x - c.x) ** 2 + (k.y - c.y) ** 2 : j;
                if (d < ld) {
                    ld = d;
                    li = j;
                }
            });
            if (li >= 0) cells[li].lead = true;
        }
        const pts: THREE.Vector3[] = [new THREE.Vector3(-visW * 0.62, cy0 + gh / 2 + ch * 0.2, 0.06)];
        for (let r = 0; r < rows; r++) {
            const row = cells.slice(r * cols, r * cols + cols);
            (r % 2 ? [...row].reverse() : row).forEach((c, j) => pts.push(new THREE.Vector3(c.x, c.y + (j % 2 ? -1 : 1) * ch * 0.18, 0.06)));
        }
        pts.push(new THREE.Vector3(visW * 0.62, cy0 - gh / 2 - ch * 0.2, 0.06));
        const path = new THREE.CatmullRomCurve3(pts, false, "centripetal").getPoints(rows * cols * 10);
        return { visW, cw, ch, cells, path };
    }, [size.width, size.height, coarse, key]);
}

export default function Fragments({ coarse }: { coarse: boolean }) {
    const grid = useGrid(coarse);
    const { geo, material } = useMemo(() => {
        const N = grid.cells.length;
        const plane = new THREE.PlaneGeometry(1, 1);
        const geo = new THREE.InstancedBufferGeometry();
        geo.index = plane.index;
        geo.setAttribute("position", plane.getAttribute("position"));
        geo.setAttribute("uv", plane.getAttribute("uv"));
        geo.instanceCount = N;
        const r = rng(824);
        const sizes: Record<string, [number, number]> = {
            sticky: [0.9, 0.9],
            sheet: [1.45, 0.88],
            chart: [0.9, 0.9],
            invoice: [0.62, 0.9],
            error: [1.5, 0.36],
            chat: [1.45, 0.52],
        };
        const k = coarse ? 0.72 : 1;
        const items = grid.cells.map((cell, i) => ({
            kind: KINDS[i % KINDS.length],
            scatter: [(r() - 0.5) * grid.visW * 1.05, (r() - 0.5) * VIS_H * 0.86, -4.5 + r() * 6] as [number, number, number],
            cell,
            seed: r(),
        }));
        items.sort((a, b) => a.scatter[2] - b.scatter[2]);
        const A = (n: number) => new Float32Array(N * n);
        const front = A(4), size = A(2), scatter = A(3), gridP = A(3), card = A(1), seed = A(1), order = A(1), lead = A(1);
        items.forEach((it, i) => {
            front.set(uvOf(CELLS[it.kind]), i * 4);
            size.set([sizes[it.kind][0] * k, sizes[it.kind][1] * k], i * 2);
            scatter.set(it.scatter, i * 3);
            gridP.set([it.cell.x, it.cell.y, 0], i * 3);
            card[i] = it.cell.card;
            seed[i] = it.seed;
            order[i] = it.cell.order;
            lead[i] = it.cell.lead ? 1 : 0;
        });
        const I = (arr: Float32Array, n: number) => new THREE.InstancedBufferAttribute(arr, n);
        geo.setAttribute("aFront", I(front, 4));
        geo.setAttribute("aSize", I(size, 2));
        geo.setAttribute("aScatter", I(scatter, 3));
        geo.setAttribute("aGrid", I(gridP, 3));
        geo.setAttribute("aCard", I(card, 1));
        geo.setAttribute("aSeed", I(seed, 1));
        geo.setAttribute("aOrder", I(order, 1));
        geo.setAttribute("aLead", I(lead, 1));
        const tex = new THREE.CanvasTexture(drawAtlas());
        tex.anisotropy = 4;
        tex.colorSpace = THREE.NoColorSpace;
        const material = new THREE.ShaderMaterial({
            vertexShader: VERT,
            fragmentShader: FRAG,
            transparent: true,
            side: THREE.DoubleSide,
            uniforms: {
                ...fog,
                uP: { value: 0 },
                uTime: { value: 0 },
                uDof: { value: coarse ? 0 : 1 },
                uAppear: { value: 0 },
                uFade: { value: 1 },
                uMap: { value: tex },
                uBack: { value: new THREE.Vector4(...uvOf(CELLS.back)) },
                uCards: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 1, 1)) },
                uGridSize: { value: new THREE.Vector2(grid.cw, grid.ch) },
            },
        });
        return { geo, material };
    }, [coarse, grid]);
    useEffect(
        () => () => {
            geo.dispose();
            (material.uniforms.uMap.value as THREE.Texture).dispose();
            material.dispose();
        },
        [geo, material],
    );
    const group = useRef<THREE.Group>(null);
    const line = useRef<{ geometry: THREE.InstancedBufferGeometry; material: THREE.Material & { opacity: number } } | null>(null);
    useFrame((s) => {
        const st = worldStore.get();
        const near = st.w > 0.35 && st.w < 1.9;
        if (group.current) group.current.visible = near;
        if (!near) return;
        const P = inner(st.p[1]);
        const u = material.uniforms;
        u.uP.value = P;
        u.uTime.value = s.clock.elapsedTime;
        u.uAppear.value = sm(0.45, 1, st.w);
        u.uFade.value = (1 - sm(0.86, 0.92, P)) * (1 - sm(1.15, 1.6, st.w));
        u.uGridSize.value.set(grid.cw, grid.ch);
        st.cards.slice(0, 4).forEach((r, i) => {
            const w = toWorld(r, s.size.width, s.size.height);
            (u.uCards.value as THREE.Vector4[])[i].set(w.x, w.y, w.w, w.h);
        });
        const l = line.current;
        if (l) {
            l.geometry.instanceCount = Math.max(0, Math.floor((grid.path.length - 1) * sm(0.56, 0.74, P)));
            l.material.opacity = 1 - sm(0.76, 0.82, P);
        }
    });
    return (
        <group ref={group} position={CENTER.cara}>
            <mesh geometry={geo} material={material} frustumCulled={false} />
            <Line ref={line as never} points={grid.path} color="#ff6036" lineWidth={2.6} transparent opacity={1} toneMapped={false} />
        </group>
    );
}
