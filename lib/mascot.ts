/**
 * Koordinator klip avatar untuk SELURUH halaman: maksimal satu avatar memutar video pada satu waktu.
 * Pemilik = avatar yang terakhir diajak berinteraksi (dalam 15 detik) dan masih terlihat;
 * selain itu avatar yang paling banyak terlihat (piksel tinggi yang tampak). Tab tersembunyi atau
 * "Jeda animasi" -> semua berhenti.
 */
type Player = { ratio: number; touched: number; owner: boolean; pause: () => void; resume: () => void };

const players = new Map<string, Player>();
const RECENT = 15000;
const MOTION_KEY = "samid-motion-paused";
export const MOTION_EVENT = "samid:motion";

let motionPaused = false;
let bound = false;

function bind() {
    if (bound || typeof document === "undefined") return;
    bound = true;
    document.addEventListener("visibilitychange", arbitrate);
    try {
        motionPaused = localStorage.getItem(MOTION_KEY) === "1";
    } catch {}
    if (motionPaused) document.documentElement.setAttribute("data-paused", "");
}

function arbitrate() {
    const stop = typeof document !== "undefined" && (document.hidden || motionPaused);
    let owner: string | null = null;
    if (!stop) {
        const now = Date.now();
        let best = -1;
        for (const [id, p] of players) {
            if (p.ratio <= 0) continue;
            // interaksi baru-baru ini mengalahkan luas tampak
            const score = (now - p.touched < RECENT ? 1e7 + p.touched / 1e6 : 0) + p.ratio;
            if (score > best) {
                best = score;
                owner = id;
            }
        }
    }
    for (const [id, p] of players) {
        const own = id === owner;
        if (own === p.owner) continue;
        p.owner = own;
        if (own) p.resume();
        else p.pause();
    }
}

export function registerPlayer(id: string, pause: () => void, resume: () => void) {
    bind();
    players.set(id, { ratio: 0, touched: 0, owner: false, pause, resume });
    return () => {
        players.get(id)?.pause();
        players.delete(id);
        arbitrate();
    };
}

/** px tinggi avatar yang tampak di viewport (0 = tidak terlihat) */
export function setVisible(id: string, px: number) {
    const p = players.get(id);
    if (!p) return;
    p.ratio = px;
    arbitrate();
}

/** aksi sengaja pengguna: avatar ini jadi pemilik */
export function touchPlayer(id: string) {
    const p = players.get(id);
    if (!p) return;
    p.touched = Date.now();
    arbitrate();
}

export const isOwner = (id: string) => !!players.get(id)?.owner;

export function isMotionPaused() {
    bind();
    return motionPaused;
}

/** "Jeda animasi": hentikan klip avatar & kilau berulang; tersimpan antar kunjungan */
export function setMotionPaused(v: boolean) {
    bind();
    motionPaused = v;
    try {
        localStorage.setItem(MOTION_KEY, v ? "1" : "0");
    } catch {}
    document.documentElement.toggleAttribute("data-paused", v);
    window.dispatchEvent(new CustomEvent<boolean>(MOTION_EVENT, { detail: v }));
    arbitrate();
}
