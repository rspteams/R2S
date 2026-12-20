import { createFileRoute, Link } from "@tanstack/react-router";
import { Award, CalendarDays, MonitorPlay, Users } from "lucide-react";
import session from "@/assets/training-session.jpg.asset.json";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { seo } from "@/lib/seo";
import { CATEGORIES, ROADMAP } from "@/lib/site";

export const Route = createFileRoute("/internships")({
  head: () => seo("Career-Oriented Internship Programs 2026–2027 — R²S Careers", "APSCHE & AICTE approved 4-month long-term internships for degree and engineering college students, delivered through live virtual classes."),
  component: InternshipsPage,
});

const FACTS = [
  { icon: CalendarDays, value: "4 Months", label: "Program duration" },
  { icon: MonitorPlay, value: "100%", label: "Live virtual mode" },
  { icon: Users, value: "17", label: "Specializations" },
  { icon: Award, value: "APSCHE & AICTE", label: "Approved" },
];

function InternshipsPage() {
  const tracks = CATEGORIES.filter((c) => c.slug !== "german-language");
  return (
    <SiteLayout>
      <section className="bg-hero text-white">
        <div className="container-page grid items-center gap-8 py-12 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-sm font-semibold text-gold">Batch 2026–2027</p>
            <h1 className="text-3xl font-bold sm:text-4xl">Career-Oriented Internship Programs</h1>
            <p className="mt-3 text-white/85">APSCHE &amp; AICTE approved 4-month long-term internships for degree and engineering college students.</p>
            <Button asChild variant="brand" size="lg" className="mt-6"><Link to="/contact">Apply / Enquire</Link></Button>
          </div>
          <img src={session.url} alt="Students in a career guidance session" fetchPriority="high" className="aspect-[16/9] w-full rounded-2xl border-4 border-white/15 object-cover" />
        </div>
      </section>
      <section className="container-page grid grid-cols-2 gap-4 py-10 lg:grid-cols-4">
        {FACTS.map((f) => (
          <div key={f.label} className="rounded-xl border bg-card p-4 text-center shadow-card">
            <f.icon className="mx-auto size-7 text-brand-strong" />
            <p className="mt-2 text-lg font-bold text-primary">{f.value}</p>
            <p className="text-xs text-muted-foreground">{f.label}</p>
          </div>
        ))}
      </section>
      <section className="container-page pb-12">
        <h2 className="text-2xl font-bold text-primary">Specialization tracks</h2>
        <div className="mt-4 overflow-x-auto rounded-xl border bg-card shadow-card">
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="bg-primary text-left text-primary-foreground">
              <tr><th className="px-4 py-3">Track</th><th className="px-4 py-3">Specialization</th><th className="px-4 py-3">Tools and technology</th><th className="px-4 py-3">Target role</th></tr>
            </thead>
            <tbody>
              {tracks.flatMap((c) => c.programs.map((p) => (
                <tr key={p.name} className="border-t align-top">
                  <td className="px-4 py-3 text-muted-foreground">{c.short}</td>
                  <td className="px-4 py-3 font-semibold text-primary">{p.name}</td>
                  <td className="px-4 py-3">{p.stack}</td>
                  <td className="px-4 py-3">{p.role ?? "—"}</td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="bg-secondary py-12">
        <div className="container-page">
          <h2 className="text-2xl font-bold text-primary">Four-month learning roadmap</h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ROADMAP.map((r, i) => (
              <li key={r.phase} className="rounded-xl border bg-card p-5 shadow-card">
                <span className="grid size-9 place-items-center rounded-full bg-brand font-bold text-brand-foreground">{i + 1}</span>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-brand-strong">{r.phase}</p>
                <h3 className="font-semibold text-primary">{r.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{r.text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-sm text-muted-foreground"><span className="font-semibold text-foreground">Eligibility:</span> open to degree and engineering college students across all academic years.</p>
        </div>
      </section>
    </SiteLayout>
  );
}
