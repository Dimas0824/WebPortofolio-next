/** LazyMotion features async: komponen `m.*` tetap ter-render (SSR/hydrate), animasinya aktif begitu chunk ini datang */
export const loadFeatures = () => import("./motionFeatures").then((r) => r.default);
