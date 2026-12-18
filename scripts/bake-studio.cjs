// Jalankan dari root dengan Playwright Chromium tersedia saat studioEnv.ts atau Three.js berubah.
// Seluruh modul disajikan oleh route lokal Playwright, tanpa server atau unduhan.
const fs = require("node:fs");
const ts = require("typescript");
const { chromium } = require("playwright");

async function bake() {
    const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
    try {
        const page = await browser.newPage();
        const studio = ts.transpile(fs.readFileSync("components/site/studioEnv.ts", "utf8"), {
            module: ts.ModuleKind.ESNext,
            target: ts.ScriptTarget.ES2022,
        });
        await page.route("**/*", (route) => {
            const name = new URL(route.request().url()).pathname;
            if (name === "/") return route.fulfill({ contentType: "text/html", body: '<script type="importmap">{"imports":{"three":"/three.module.js"}}</script>' });
            if (name === "/studio.js") return route.fulfill({ contentType: "text/javascript", body: studio });
            if (["/three.module.js", "/three.core.js"].includes(name)) return route.fulfill({ path: "node_modules/three/build" + name, contentType: "text/javascript" });
            return route.abort();
        });
        await page.goto("http://localhost/");
        const data = await page.evaluate(async () => {
            const THREE = await import("three");
            const { studioEnvironment } = await import("/studio.js");
            const renderer = new THREE.WebGLRenderer();
            const gl = renderer.getContext();
            const studio = studioEnvironment();
            const target = new THREE.PMREMGenerator(renderer).fromScene(studio.scene, 0.02);
            const levels = target.texture.mipmaps;
            if (target.width !== 256 || levels.length !== 6) throw Error("Periksa format PMREM di loader.");
            const chunks = [];
            for (let face = 0; face < 6; face++) {
                for (const { width: size } of levels) {
                    // Tekstur kubus dari file memiliki sumbu X terbalik terhadap render target Three.
                    renderer.setRenderTarget(target, face < 2 ? 1 - face : face, Math.log2(target.width / size));
                    const rgba = new Float32Array(size * size * 4);
                    gl.readPixels(0, 0, size, size, gl.RGBA, gl.FLOAT, rgba);
                    if (gl.getError() || !rgba.some(v => v > 0)) throw Error("Gagal membaca PMREM.");
                    // PMREMGenerator minimal 256. Perkecil tiap level 2x untuk pantulan detail kecil.
                    const pixels = new Uint16Array(rgba.length / 4);
                    for (let y = 0; y < size; y += 2) {
                        for (let x = 0; x < size; x += 2) {
                            const source = 4 * (y * size + size - 2 - x);
                            const dest = y * size + x * 2;
                            for (let c = 0; c < 4; c++) {
                                const a = source + c;
                                const b = a + size * 4;
                                pixels[dest + c] = THREE.DataUtils.toHalfFloat((rgba[a] + rgba[a + 4] + rgba[b] + rgba[b + 4]) / 4);
                            }
                        }
                    }
                    chunks.push(pixels);
                }
            }
            const stream = new Blob(chunks).stream().pipeThrough(new CompressionStream("gzip"));
            const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
            return Array.from(bytes);
        });
        fs.writeFileSync("public/media/studio-pmrem.bin", Buffer.from(data));
        console.log(data.length, "bytes");
    } finally {
        await browser.close();
    }
}

bake().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
