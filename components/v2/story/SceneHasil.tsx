import { hasil } from "@/content/story";
import { getWorkGroups } from "@/lib/v2/data";
import SectionHead from "./SectionHead";
import WorksReel from "./WorksReel";

/** 03 / 06 — HASIL. Mode dunia: panel sticky di atas kota blueprint 3D yang tumbuh. Dikelompokkan per masalah, bukan per bahasa. */
export default function SceneHasil() {
    const groups = getWorkGroups().map((g) => ({
        ...g,
        label: hasil.groups.find((x) => x.key === g.key)!.label.id,
    }));
    return (
        <section id="works" data-chapter="2" data-tall="" className="scene-tall scene-works relative">
            <div className="scene-sticky">
                <div className="works-head mx-auto mb-8 max-w-[1180px] px-4 md:px-6">
                    <SectionHead chapter={2} headline={hasil.headline} body={hasil.body.id} />
                </div>
                <WorksReel
                    groups={groups}
                    labels={{ problem: hasil.problem.id, did: hasil.did.id, repo: hasil.repo.id, scrollHint: hasil.scrollHint.id }}
                />
            </div>
        </section>
    );
}
