import World from "@/components/v2/world/World";
import SceneHalo from "@/components/v2/story/SceneHalo";
import SceneCara from "@/components/v2/story/SceneCara";
import SceneHasil from "@/components/v2/story/SceneHasil";
import SceneAlat from "@/components/v2/story/SceneAlat";
import SceneOrang from "@/components/v2/story/SceneOrang";
import SceneNgobrol from "@/components/v2/story/SceneNgobrol";
import StoryHUD from "@/components/v2/story/StoryHUD";
import StoryRuntime from "@/components/v2/story/StoryRuntime";
import WalikEgg from "@/components/v2/story/WalikEgg";
import Cursor from "@/components/v2/story/Cursor";

/**
 * DIBALIK. — 6 section, satu cerita, SATU dunia 3D (copy: content/story.ts, dunia: components/v2/world).
 * Kamera terbang mengikuti scroll di sepanjang benang coral:
 * 01 HALO (benang kusut) → 02 DIBALIK (badai fragmen → blueprint) → 03 HASIL (kota blueprint)
 * → 04 ALAT (konstelasi proyek) → 05 ORANGNYA (layar dibalik) → 06 NGOBROL (cakrawala, benang lurus)
 */
export default function Page() {
    return (
        <main id="konten" className="relative">
            <World />
            <div className="relative z-10">
                <SceneHalo />
                <SceneCara />
                <SceneHasil />
                <SceneAlat />
                <SceneOrang />
                <SceneNgobrol />
            </div>
            <StoryHUD />
            <StoryRuntime />
            <WalikEgg />
            <Cursor />
        </main>
    );
}
