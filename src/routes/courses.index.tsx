import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { CategoryIcon } from "@/components/site/CategoryIcon";
import { PageBanner, SiteLayout } from "@/components/site/SiteLayout";
import { seo } from "@/lib/seo";
import { CATEGORIES } from "@/lib/site";

export const Route = createFileRoute("/courses/")({
  head: () => seo("Courses — R²S Careers", "German language, full stack development, data science, AI & ML, business technology and graphic design courses at R²S Careers."),
  component: CoursesPage,
});

function CoursesPage() {
  return (
    <SiteLayout>
      <PageBanner eyebrow="Our Courses" title="Courses built for real careers" text="Choose a track to see the programs, tools and career outcomes." />
      <section className="container-page grid gap-5 py-12 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((c) => (
          <Link key={c.slug} to="/courses/$slug" params={{ slug: c.slug }} className="group flex flex-col rounded-xl border bg-card p-5 shadow-card transition-transform hover:-translate-y-1">
            <span className="grid size-12 place-items-center rounded-lg bg-accent text-brand-strong"><CategoryIcon icon={c.icon} className="size-6" /></span>
            <h2 className="mt-4 text-lg font-bold text-primary">{c.name}</h2>
            <p className="mt-1.5 flex-1 text-sm text-muted-foreground">{c.intro}</p>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {c.programs.map((p) => <li key={p.name} className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-primary">{p.name}</li>)}
            </ul>
            <span className="mt-4 flex items-center gap-1 text-sm font-semibold text-brand-strong">View details <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></span>
          </Link>
        ))}
      </section>
    </SiteLayout>
  );
}
