/**
 * Antrean bersama untuk pekerjaan yang menyiapkan sesuatu di GPU: membuat konteks WebGL, upload frame/tekstur
 * pertama, kompilasi shader (video maskot, lanyard 3D).
 *
 * Hasil profil: langkah-langkah itu sinkron dan menunggu proses GPU. Saat GPU sedang me-raster halaman
 * (awal memuat, atau di tengah/selepas scroll) satu langkah bisa memblok main thread 300–850 ms;
 * saat GPU senggang hanya beberapa ms. Maka:
 *  - mulai setelah halaman selesai dimuat, saat scroll diam, di callback senggang;
 *  - satu pekerjaan pada satu waktu, prioritas terkecil dulu (hero sebelum seksi di bawahnya);
 *  - slot dilepas saat pekerjaan selesai (release) atau setelah `hold` ms.
 */

type Job = {
    prio: number;
    /** scroll harus diam selama ini sebelum mulai */
    quiet: number;
    /** paling lama menunggu scroll diam sejak giliran ini tiba; Infinity = tunggu sampai diam */
    maxWait: number;
    /** pekerjaan mendesak (mis. seksinya sudah dekat): mulai paling lama 1,2 s kemudian walau scroll belum diam */
    urgent?: () => boolean;
    /** batas memegang slot bila release tak pernah dipanggil */
    hold: number;
    start: () => void;
    cancelled: boolean;
};

const URGENT_WAIT = 1200;

let lastScroll = -Infinity;
let hooked = false;
let loaded = false;
let busy = false;
const pending: Job[] = [];

function hook() {
    if (hooked) return;
    hooked = true;
    window.addEventListener("scroll", () => (lastScroll = performance.now()), { passive: true });
    const onLoad = () => {
        loaded = true;
        pump();
    };
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });
}

function idle(fn: () => void) {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(fn, { timeout: 300 });
    else setTimeout(fn, 32);
}

function pump() {
    if (busy || !loaded) return;
    const live = pending.filter((j) => !j.cancelled);
    pending.length = 0;
    pending.push(...live);
    if (!live.length) return;
    busy = true;
    const head = () => pending.reduce((a, b) => (b.prio < a.prio ? b : a));
    const since = performance.now();
    let urgentSince = -1;
    const tick = () => {
        const job = head();
        if (job.cancelled) {
            pending.splice(pending.indexOf(job), 1);
            busy = false;
            return pump();
        }
        const now = performance.now();
        if (job.urgent?.() && urgentSince < 0) urgentSince = now;
        const ok = now - lastScroll >= job.quiet || now - since >= job.maxWait || (urgentSince >= 0 && now - urgentSince >= URGENT_WAIT);
        if (!ok) return void setTimeout(tick, 80);
        idle(() => {
            const j = head();
            // dibatalkan, atau pekerjaan berprioritas lebih tinggi baru masuk -> periksa ulang dari awal
            if (j !== job || j.cancelled) {
                if (j.cancelled) pending.splice(pending.indexOf(j), 1);
                busy = false;
                return pump();
            }
            pending.splice(pending.indexOf(j), 1);
            let done = false;
            const finish = () => {
                if (done) return;
                done = true;
                busy = false;
                pump();
            };
            active.set(j, finish);
            setTimeout(finish, j.hold);
            j.start();
        });
    };
    tick();
}

const active = new Map<Job, () => void>();

/**
 * Daftarkan pekerjaan GPU. Mengembalikan `release`: panggil saat selesai (atau gagal / komponen dilepas)
 * agar pekerjaan berikutnya boleh mulai.
 */
export function queueGpuWork(opts: Omit<Job, "cancelled">): () => void {
    hook();
    const job: Job = { ...opts, cancelled: false };
    pending.push(job);
    pump();
    return () => {
        job.cancelled = true;
        const finish = active.get(job);
        if (finish) {
            active.delete(job);
            finish();
        }
    };
}
