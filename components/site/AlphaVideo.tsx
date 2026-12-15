"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Video transparan lintas-browser: MP4 H.264 "stacked alpha" (atas = warna, bawah = mask alpha)
 * digabung di WebGL ke canvas transparan. Menggantikan WebM VP9-alpha yang di Chrome (decoder hardware)
 * kadang kehilangan alpha -> kotak hitam, dan tidak didukung Safari/iOS sama sekali.
 */

const VS = `attribute vec2 p;varying vec2 uv;void main(){uv=vec2((p.x+1.)*.5,1.-(p.y+1.)*.5);gl_Position=vec4(p,0.,1.);}`;
// separuh atas = warna, separuh bawah = alpha (kanal hijau dari mask abu-abu); smoothstep menyapu noise kompresi.
// Despill: di piksel tepi (alpha < 1) hijau dibatasi ke max(r,b) supaya halo sisa chroma key tidak tampak di latar terang.
const FS = `precision mediump float;varying vec2 uv;uniform sampler2D t;uniform float h;
void main(){vec3 c=texture2D(t,vec2(uv.x,min(uv.y*.5,.5-h))).rgb;float a=texture2D(t,vec2(uv.x,max(.5+uv.y*.5,.5+h))).g;
a=smoothstep(.04,.96,a);
float s=max(c.r,c.b);c.g=mix(c.g,min(c.g,s),clamp((1.-a)*3.,0.,1.));
gl_FragColor=vec4(c*a,a);}`;

type Props = {
    src: string;
    poster?: string;
    loop?: boolean;
    autoPlay?: boolean;
    preload?: "auto" | "metadata" | "none";
    className?: string;
    videoRef?: (v: HTMLVideoElement | null) => void;
    onPlaying?: () => void;
    onEnded?: () => void;
    /** WebGL tidak tersedia / konteks hilang */
    onFail?: () => void;
};


export default function AlphaVideo({ src, poster, loop, autoPlay, preload = "auto", className = "", videoRef, onPlaying, onEnded, onFail }: Props) {
    const video = useRef<HTMLVideoElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const [ready, setReady] = useState(false);
    const [failed, setFailedState] = useState(false);
    const onFailRef = useRef(onFail);
    onFailRef.current = onFail;
    const setFailed = (v: boolean) => {
        setFailedState(v);
        if (v) onFailRef.current?.();
    };

    useEffect(() => {
        const v = video.current;
        const c = canvas.current;
        if (!v || !c) return;
        const gl = c.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false });
        if (!gl) {
            setFailed(true);
            return;
        }
        const sh = (type: number, src: string) => {
            const s = gl.createShader(type)!;
            gl.shaderSource(s, src);
            gl.compileShader(s);
            return s;
        };
        const prog = gl.createProgram()!;
        gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
        gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            setFailed(true);
            return;
        }
        gl.useProgram(prog);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, "p");
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        const uH = gl.getUniformLocation(prog, "h");
        gl.clearColor(0, 0, 0, 0);

        let alive = true;
        let drawn = false;
        const draw = () => {
            if (!alive || v.readyState < 2 || !v.videoWidth) return;
            const w = v.videoWidth;
            const hh = v.videoHeight / 2;
            if (c.width !== w || c.height !== hh) {
                c.width = w;
                c.height = hh;
                gl.viewport(0, 0, w, hh);
                gl.uniform1f(uH, 0.5 / v.videoHeight); // setengah texel: cegah bocor di sambungan atas/bawah
            }
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v);
            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            if (!drawn) {
                drawn = true;
                setReady(true);
            }
        };

        // gambar hanya saat ada frame baru (rVFC); fallback rAF selama video berputar
        type RVFC = HTMLVideoElement & { requestVideoFrameCallback?: (cb: () => void) => number; cancelVideoFrameCallback?: (h: number) => void };
        const rv = v as RVFC;
        let handle = 0;
        let raf = 0;
        if (rv.requestVideoFrameCallback) {
            const cb = () => {
                draw();
                handle = rv.requestVideoFrameCallback!(cb);
            };
            handle = rv.requestVideoFrameCallback(cb);
        } else {
            const tick = () => {
                draw();
                if (!v.paused && !v.ended) raf = requestAnimationFrame(tick);
            };
            v.addEventListener("play", () => {
                cancelAnimationFrame(raf);
                raf = requestAnimationFrame(tick);
            });
        }
        const onData = () => draw();
        v.addEventListener("loadeddata", onData);
        v.addEventListener("seeked", onData);
        const onLost = (e: Event) => {
            e.preventDefault();
            setFailed(true);
        };
        c.addEventListener("webglcontextlost", onLost);
        if (autoPlay) v.play().catch(() => {});

        return () => {
            alive = false;
            if (handle && rv.cancelVideoFrameCallback) rv.cancelVideoFrameCallback(handle);
            cancelAnimationFrame(raf);
            v.removeEventListener("loadeddata", onData);
            v.removeEventListener("seeked", onData);
            c.removeEventListener("webglcontextlost", onLost);
            gl.deleteTexture(tex);
            gl.deleteBuffer(buf);
            gl.deleteProgram(prog);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div className={`pointer-events-none ${className}`}>
            {/* video asli: tetap di DOM (iOS butuh ini untuk inline), tak terlihat */}
            <video
                ref={(el) => {
                    video.current = el;
                    videoRef?.(el);
                }}
                src={src}
                muted
                playsInline
                loop={loop}
                preload={preload}
                onPlaying={onPlaying}
                onEnded={onEnded}
                aria-hidden
                className="absolute inset-0 h-full w-full opacity-0"
            />
            {poster && (!ready || failed) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={poster} alt="" aria-hidden className="absolute inset-0 h-full w-full object-contain" />
            )}
            {!failed && <canvas ref={canvas} aria-hidden className={`absolute inset-0 h-full w-full ${ready ? "" : "opacity-0"}`} />}
        </div>
    );
}
