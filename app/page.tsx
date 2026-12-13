import profile from "@/content/profile";
import { getExpertiseGroups, getWorks, getWorksSplit } from "@/lib/v2/data";
import CinematicSequence from "@/components/cinematic/CinematicSequence";
import WorksSection from "@/components/v2/WorksSection";
import StackSection from "@/components/v2/StackSection";
import AboutSection from "@/components/v2/AboutSection";
import ContactBanner from "@/components/v2/ContactBanner";
import MarqueeBand from "@/components/v2/MarqueeBand";
import MotionRuntime from "@/components/v2/motion/MotionRuntime";

export default function V2Page() {
    const { featured, rest } = getWorksSplit();
    return (
        <main id="konten">
            <CinematicSequence projects={getWorks().map(({ title, link }) => ({ title, link }))} />
            <MarqueeBand />
            <WorksSection featured={featured} rest={rest} />
            <StackSection groups={getExpertiseGroups()} />
            <AboutSection profile={profile} />
            <ContactBanner />
            {/* di segmen page (bukan layout): efeknya jalan setelah SELURUH konten page ter-hydrate */}
            <MotionRuntime />
        </main>
    );
}
