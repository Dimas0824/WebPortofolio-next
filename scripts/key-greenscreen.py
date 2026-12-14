"""Green-screen keyer untuk video maskot Samid -> WebM VP9 + alpha.

Video sumber (render AI) punya halo terang + garis gelap +-3px di tepi karakter; colorkey biasa
meninggalkan tepi kasar/bertitik dan latar sering tidak benar-benar transparan. Skrip ini:
  1. matte lembut dari green-excess (g - max(r,b)) terhadap plate latar lokal,
  2. kontur dihaluskan, speck dibuang, celah hijau sempit (antar jari) tetap dibuka,
  3. choke melewati halo lalu feather (anti-alias),
  4. warna tepi diambil dari interior terdekat + despill,
  5. piksel transparan diisi warna situs (#14303B) agar chroma 4:2:0 tidak bocor hijau.

Butuh: ffmpeg (libvpx-vp9), python: numpy pillow scipy.
Pemakaian:
  python scripts/key-greenscreen.py frame <in.png> <out.png>            # uji satu frame
  python scripts/key-greenscreen.py video <in.webm> <out.mp4> 720 1280  # encode penuh

Keluaran = MP4 H.264 "stacked alpha": separuh atas warna, separuh bawah mask alpha (abu-abu).
Digabung di WebGL oleh components/site/AlphaVideo.tsx. Sengaja bukan WebM VP9-alpha: Chrome dengan
decoder hardware kadang membuang kanal alpha (latar jadi hitam) dan Safari/iOS tidak mendukungnya sama sekali.
Hasil dipakai di public/media/samid-{idle,reaction,wave}.mp4.
"""
import subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

CHOKE = 3.2
FEATHER = 0.9
SITE = np.array([20, 48, 59], np.float32)  # #14303B, warna isi piksel transparan (anti chroma bleed 4:2:0)


def key(rgb: np.ndarray) -> np.ndarray:
    a = rgb.astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    e = g - np.maximum(r, b)  # green excess

    # --- background plate lokal (e & warna) dari piksel layar hijau, interpolasi menembus karakter
    bgm = (e > 45).astype(np.float32)
    s = 8
    small = lambda x: x[::s, ::s]
    m_s = small(bgm)
    def fill(ch):
        num = ndi.gaussian_filter(small(ch) * m_s, 10)
        den = ndi.gaussian_filter(m_s, 10) + 1e-4
        v = num / den
        return ndi.zoom(v, (a.shape[0] / v.shape[0], a.shape[1] / v.shape[1]), order=1)[: a.shape[0], : a.shape[1]]
    e_bg = fill(e)
    bg_rgb = np.stack([fill(a[..., i]) for i in range(3)], -1)

    # --- matte: linear unmix pada green-excess (fisis benar utk campuran fg gelap/terang + hijau)
    lo = 6.0
    hi = np.maximum(e_bg * 0.82, lo + 20)
    alpha = 1.0 - np.clip((e - lo) / (hi - lo), 0, 1)

    # --- kontur: haluskan matte, buang speck & isi lubang KECIL saja (celah lengan-badan tetap transparan)
    m = ndi.gaussian_filter(alpha, 1.2) > 0.5
    lab, n = ndi.label(m)
    if n > 1:
        sizes = ndi.sum(m, lab, range(1, n + 1))
        m = np.isin(lab, 1 + np.where(sizes >= 4000)[0])
    holes = ndi.binary_fill_holes(m) & ~m
    hl, hn = ndi.label(holes)
    if hn:
        hs = ndi.sum(holes, hl, range(1, hn + 1))
        m = m | np.isin(hl, 1 + np.where(hs < 600)[0])
    # celah sempit yang benar-benar hijau (antar jari, balik telinga) tetap dibuka; choke ikut membuang halo di sekitarnya
    m &= ndi.gaussian_filter(alpha, 0.7) > 0.35

    # sumber punya halo terang+garis gelap +-3px -> choke melewatinya, lalu feather AA
    d_in = ndi.distance_transform_edt(m)
    core = d_in > CHOKE
    alpha = ndi.gaussian_filter(core.astype(np.float32), FEATHER)
    alpha = np.clip((alpha - 0.03) / 0.94, 0, 1)

    # --- warna: interior apa adanya; zona tepi ambil warna interior terdekat (halo tak ikut terlihat)
    interior = d_in > CHOKE + 1.5
    _, (iy, ix) = ndi.distance_transform_edt(~interior, return_indices=True)
    fg = np.where(interior[..., None], a, a[iy, ix])
    fr, fgg, fb = fg[..., 0], fg[..., 1], fg[..., 2]
    spill = np.maximum(fgg - np.maximum(fr, fb), 0)
    w = np.clip(1 - (d_in - CHOKE) / 10, 0, 1)
    k = np.maximum(w, np.clip((spill - 4) / 14, 0, 1))
    # piksel campuran (motion blur jari) yang masih hijau: turunkan alpha sedikit
    alpha = np.minimum(alpha, np.clip(ndi.gaussian_filter(1.0 - np.clip((e - lo) / (hi - lo), 0, 1), 0.6) * 1.6, 0, 1))
    fg = np.stack([fr + spill * k * 0.15, fgg - spill * k, fb + spill * k * 0.15], -1)

    t = (alpha > 0.01)[..., None]
    out_rgb = np.where(t, fg, SITE)
    out = np.dstack([np.clip(out_rgb, 0, 255), alpha * 255]).round().astype(np.uint8)
    return out


def run_frame(src, dst):
    rgb = np.array(Image.open(src).convert("RGB"))
    Image.fromarray(key(rgb), "RGBA").save(dst)


def run_video(src, dst, W, H):
    probe = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                            "-of", "csv=p=0", src], capture_output=True, text=True).stdout.strip().split(",")
    w, h = int(probe[0]), int(probe[1])
    dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", src, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                           stdout=subprocess.PIPE)
    graph = (
        f"[0:v]format=rgba,scale={W}:{H}:flags=area,format=rgba,split[a][b];"
        "[a]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[c];"
        "[b]format=rgba,alphaextract,format=gray,scale=out_range=tv,format=yuv420p[m];"
        "[c][m]vstack=inputs=2[v]"
    )
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{w}x{h}",
                            "-r", "24", "-i", "-", "-filter_complex", graph, "-map", "[v]",
                            "-c:v", "libx264", "-profile:v", "high", "-level", "4.1", "-preset", "slow", "-crf", "21",
                            "-tune", "animation", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709",
                            "-color_trc", "bt709", "-color_range", "tv", "-movflags", "+faststart", "-an", dst],
                           stdin=subprocess.PIPE)
    n = 0
    size = w * h * 3
    while True:
        buf = dec.stdout.read(size)
        if len(buf) < size:
            break
        enc.stdin.write(key(np.frombuffer(buf, np.uint8).reshape(h, w, 3)).tobytes())
        n += 1
    enc.stdin.close(); enc.wait(); dec.wait()
    print(dst, "frames", n)


if __name__ == "__main__":
    if sys.argv[1] == "frame":
        run_frame(sys.argv[2], sys.argv[3])
    else:
        run_video(sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5]))
