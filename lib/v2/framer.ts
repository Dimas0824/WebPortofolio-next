import { useEffect, useState } from "react";
import { prefersReduced } from "./motion";

/** LazyMotion features async: komponen `m.*` tetap ter-render (SSR/hydrate), animasinya aktif begitu chunk ini datang */
export const loadFeatures = () => import("./motionFeatures").then((r) => r.default);

/** true hanya kalau pengunjung opt-out lewat ?motion=reduce (setelan OS diabaikan) */
export function useMotionOff() {
    const [off, setOff] = useState(false);
    useEffect(() => setOff(prefersReduced()), []);
    return off;
}
