import About from "@/components/site/About";
import Contact from "@/components/site/Contact";
import Experience from "@/components/site/Experience";
import Hero from "@/components/site/Hero";
import Projects from "@/components/site/Projects";
import MotionRuntime from "@/components/site/MotionRuntime";
import Safe from "@/components/site/Safe";
import Tech from "@/components/site/Tech";
import { getWorksSplit } from "@/lib/data";

export default function Page() {
    const { all, featured } = getWorksSplit();
    return (
        <main id="konten" className="overflow-x-clip">
            <Safe>
                <Hero />
            </Safe>
            <Safe>
                <About />
            </Safe>
            <Safe>
                <Projects featured={featured} all={all} />
            </Safe>
            <Safe>
                <Experience />
            </Safe>
            <Safe>
                <Tech />
            </Safe>
            <Safe>
                <Contact />
            </Safe>
            <Safe>
                <MotionRuntime />
            </Safe>
        </main>
    );
}
