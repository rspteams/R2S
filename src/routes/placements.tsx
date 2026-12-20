import { createFileRoute, Link } from "@tanstack/react-router";
import { Award, Briefcase, GitPullRequest, UserCheck, Users } from "lucide-react";
import talk from "@/assets/career-centre-talk.jpg.asset.json";
import { PageBanner, SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/placements")({
  head: () => seo("Placement Support — R²S Careers", "Dedicated mentorship, real-time project guidance, recognised certification and placement assistance at R²S Careers."),
  component: PlacementsPage,
});

const SUPPORT = [
  { icon: UserCheck, title: "Dedicated Mentorship", text: "One-on-one project support and personalised career counselling throughout the 4-month journey." },
  { icon: Users, title: "Industrial Expert Faculties", text: "Learn directly from working professionals with extensive industry backgrounds." },
  { icon: GitPullRequest, title: "Real-Time Project Guidance", text: "Milestone code reviews, architectural advice and debugging assistance." },
  { icon: Award, title: "Recognised Certification", text: "APSCHE and AICTE approved credentials valued by employers." },
  { icon: Briefcase, title: "Placement Assistance", text: "Resume reviews, technical interview preparation and corporate referral drives." },
];

function PlacementsPage() {
  return (
    <SiteLayout>
      <PageBanner eyebrow="Placements" title="Complete project & placement support" text="End-to-end guidance designed to launch your career." />
      <section className="container-page grid items-start gap-8 py-12 lg:grid-cols-[1fr_22rem]">
        <ul className="grid gap-4 sm:grid-cols-2">
          {SUPPORT.map((s) => (
            <li key={s.title} className="rounded-xl border bg-card p-5 shadow-card">
              <s.icon className="size-7 text-brand-strong" />
              <h2 className="mt-3 font-semibold text-primary">{s.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
            </li>
          ))}
        </ul>
        <div className="space-y-4">
          <img src={talk.url} alt="A speaker addressing job seekers at a model career centre" loading="lazy" className="w-full rounded-2xl border object-cover shadow-card" />
          <div className="rounded-2xl bg-primary p-5 text-white">
            <p className="font-semibold">Build Skills • Gain Experience • Get Certified • Start Your Career</p>
            <Button asChild variant="brand" className="mt-4"><Link to="/contact">Talk to admissions</Link></Button>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
