import { useThree } from "@react-three/fiber";
import { use, useLayoutEffect } from "react";
import * as THREE from "three";
import { studioEnvironment } from "./studioEnv";

// scripts/bake-studio.cjs menyimpan enam sisi kubus RGBA16F, tiap sisi 128² sampai 4².
async function loadStudio() {
    const response = await fetch("/media/studio-pmrem.bin");
    if (!response.ok || !response.body) throw Error("Pantulan studio tidak tersedia");
    const stream = response.body.pipeThrough(new DecompressionStream("gzip"));
    const buffer = await new Response(stream).arrayBuffer();
    let offset = 0;
    const faces = Array.from({ length: 6 }, () => {
        const mipmaps = [];
        for (let size = 128; size >= 4; size /= 2) {
            const data = new Uint16Array(buffer, offset, size * size * 4);
            offset += data.byteLength;
            mipmaps.push({ width: size, height: size, data });
        }
        return { width: 128, height: 128, mipmaps };
    });
    if (offset !== buffer.byteLength) throw Error("Format pantulan studio tidak sesuai");
    return faces;
}

// Satu unduhan dibagi per halaman; tekstur GPU dibuat per konteks WebGL.
let studioData: Promise<Awaited<ReturnType<typeof loadStudio>> | null> | undefined;

export function useStudioEnvironment() {
    const { gl, scene, invalidate } = useThree();
    const faces = use(studioData ??= loadStudio().catch(() => null));

    useLayoutEffect(() => {
        let resource: THREE.CompressedCubeTexture | THREE.WebGLCubeRenderTarget;
        if (faces) {
            const texture = new THREE.CompressedCubeTexture(faces, undefined, THREE.HalfFloatType);
            texture.colorSpace = THREE.LinearSRGBColorSpace;
            texture.isPMREMTexture = true;
            texture.needsUpdate = true;
            resource = texture;
            scene.environment = texture;
        } else {
            // Jalur lama untuk browser tanpa DecompressionStream atau jika aset gagal dimuat.
            const pm = new THREE.PMREMGenerator(gl);
            const studio = studioEnvironment();
            resource = pm.fromScene(studio.scene, 0.02);
            scene.environment = resource.texture;
            studio.dispose();
            pm.dispose();
        }
        invalidate();
        return () => {
            scene.environment = null;
            resource.dispose();
        };
    }, [faces, gl, scene, invalidate]);
}
