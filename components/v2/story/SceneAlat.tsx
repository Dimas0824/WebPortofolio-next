import { alat } from "@/content/story";
import { getToolUsage, getWorkGroups } from "@/lib/v2/data";
import SectionHead from "./SectionHead";
import ToolMatrix from "./ToolMatrix";

/** 04 / 06 — ALAT. Hover alat → konstelasi proyek 3D menyala. Kategori kaku diganti kalimat "kalau…". */
export default function SceneAlat() {
    const projects = getWorkGroups().flatMap((g) => g.works.map((w) => w.short));
    return (
        <section id="stack" data-chapter="3" className="relative py-28 md:py-40">
            <div className="mx-auto max-w-[1180px] px-4 md:px-6">
                <SectionHead chapter={3} headline={alat.headline} body={alat.body.id} className="mb-10" />
                <ToolMatrix
                    rules={alat.rules.map((r) => ({ when: r.when.id, tools: r.tools }))}
                    usage={getToolUsage()}
                    projects={projects}
                    usedIn={alat.usedIn.id}
                    none={alat.none.id}
                />
            </div>
        </section>
    );
}
