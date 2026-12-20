import { createFileRoute } from "@tanstack/react-router";
import { Check, Flag, Target, X } from "lucide-react";
import team from "@/assets/career-centre-team.jpg.asset.json";
import { PageBanner, SiteLayout } from "@/components/site/SiteLayout";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () => seo("About R²S Careers — Vision, Mission & Approach", "R²S Careers bridges the gap between academic learning and industry requirements through practical, skill-based programs."),
  component: AboutPage,
});

const TRADITIONAL = [
  "Primarily theoretical syllabus with limited hands-on software tools",
  "Minimal interaction with active industry tech leaders",
  "Generic academic assignments without real-world application",
  "Standard coursework completion without regulatory accreditation",
];
const R2S = [
  "4-month immersive practical learning with live virtual classes",
  "Direct instruction and guidance from seasoned industrial experts",
  "Verified real-time projects reflecting enterprise workflows",
  "Official APSCHE and AICTE approved completion certification",
];

function AboutPage() {
  return (
    <SiteLayout>
      <PageBanner eyebrow="About Us" title="About R²S Careers" text="A career development and training platform built around practical, skill-based learning." />
      <section className="container-page grid items-center gap-8 py-12 lg:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold text-primary">Bridging learning and industry</h2>
          <p className="mt-3 text-muted-foreground">
            R²S Careers is a career development and training platform that bridges the gap between academic learning and industry requirements through practical, skill-based programs — from German language training for healthcare professionals to technology internships for degree and engineering students.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border bg-card p-4 shadow-card">
              <Target className="size-6 text-brand-strong" />
              <h3 className="mt-2 font-semibold">Our Vision</h3>
              <p className="mt-1 text-sm text-muted-foreground">To empower learners with global skills and career opportunities.</p>
            </div>
            <div className="rounded-xl border bg-card p-4 shadow-card">
              <Flag className="size-6 text-brand-strong" />
              <h3 className="mt-2 font-semibold">Our Mission</h3>
              <p className="mt-1 text-sm text-muted-foreground">To deliver industry-relevant training, internships and placement support.</p>
            </div>
          </div>
        </div>
        <img src={team.url} alt="The R²S Careers team with officials at a career centre event" loading="lazy" className="w-full rounded-2xl border object-cover shadow-card" />
      </section>
      <section className="bg-secondary py-12">
        <div className="container-page">
          <h2 className="text-2xl font-bold text-primary">Why choose R²S</h2>
          <p className="mt-2 text-muted-foreground">How our career-oriented model changes student employability.</p>
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <div className="rounded-xl border bg-card p-5">
              <h3 className="font-semibold text-muted-foreground">Traditional academic learning</h3>
              <ul className="mt-3 space-y-2.5 text-sm">
                {TRADITIONAL.map((t) => <li key={t} className="flex gap-2"><X className="mt-0.5 size-4 shrink-0 text-destructive" /> {t}</li>)}
              </ul>
            </div>
            <div className="rounded-xl border-2 border-brand bg-card p-5 shadow-card">
              <h3 className="font-semibold text-primary">R²S internship model</h3>
              <ul className="mt-3 space-y-2.5 text-sm">
                {R2S.map((t) => <li key={t} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" /> {t}</li>)}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
