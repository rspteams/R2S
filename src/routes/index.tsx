import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Award, BadgeCheck, CalendarDays, FileText, GraduationCap, Laptop, MessageCircle, MonitorPlay, Target, Flag, UserCheck, Users, Wrench } from "lucide-react";
import classroom from "@/assets/classroom-goal-setting.jpg.asset.json";
import session from "@/assets/training-session.jpg.asset.json";
import students from "@/assets/students-session.jpg.asset.json";
import { CategoryIcon } from "@/components/site/CategoryIcon";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { seo } from "@/lib/seo";
import { CATEGORIES, HIGHLIGHTS } from "@/lib/site";

export const Route = createFileRoute("/")({
  head: () => seo("R²S Careers — Career-Oriented Training & Placements", "Industry-relevant courses, German language training, APSCHE & AICTE approved internships, real projects and placement support."),
  component: HomePage,
});

const FACTS = [
  { icon: Users, value: "17", label: "Specializations" },
  { icon: MonitorPlay, value: "100%", label: "Live Virtual Training" },
  { icon: CalendarDays, value: "4 Months", label: "Internship Program" },
  { icon: Award, value: "APSCHE & AICTE", label: "Approved" },
];
const HIGHLIGHT_ICONS = [Laptop, Wrench, Target, BadgeCheck, UserCheck];

function HomePage() {
  return (
    <SiteLayout>
      <section className="relative overflow-hidden bg-hero text-white">
        <div className="container-page grid items-center gap-8 py-10 sm:py-14 lg:grid-cols-[1.05fr_1fr] lg:py-16">
          <div>
            <p className="mb-3 text-sm font-semibold text-gold">Step into Real Intelligence</p>
            <h1 className="text-4xl font-bold leading-tight sm:text-5xl">
              Career-Oriented <span className="block">Training &amp; Placements</span>
            </h1>
            <p className="mt-4 max-w-md text-white/85">Industry-relevant courses, hands-on training, real projects and placement support.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild variant="brand" size="lg">
                <Link to="/courses">Explore Courses <ArrowRight /></Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-white/70 bg-transparent text-white hover:bg-white hover:text-primary">
                <Link to="/contact"><MessageCircle /> Enquire Now</Link>
              </Button>
            </div>
          </div>
          <div className="relative">
            <img src={classroom.url} alt="A trainer leading a goal-setting session for R²S Careers students" width={1600} height={893} fetchPriority="high" className="aspect-[16/10] w-full rounded-2xl border-4 border-white/15 object-cover shadow-pop" />
            <div className="mt-3 grid grid-cols-2 gap-2 lg:absolute lg:-left-10 lg:top-4 lg:mt-0 lg:w-52 lg:grid-cols-1">
              {FACTS.map((f) => (
                <div key={f.label} className="flex items-center gap-2.5 rounded-xl bg-white px-3 py-2 text-primary shadow-pop">
                  <f.icon className="size-6 shrink-0" />
                  <div className="min-w-0 leading-tight">
                    <p className="truncate text-sm font-bold">{f.value}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{f.label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="container-page -mt-5 relative z-10">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border shadow-card sm:grid-cols-4 lg:grid-cols-7">
          {CATEGORIES.map((c) => (
            <Link key={c.slug} to="/courses/$slug" params={{ slug: c.slug }} className="flex flex-col items-center gap-1.5 bg-card px-2 py-4 text-center text-xs font-semibold text-primary hover:bg-accent">
              <CategoryIcon icon={c.icon} className="size-6" />
              {c.short}
            </Link>
          ))}
          <Link to="/internships" className="col-span-2 flex flex-col items-center gap-1.5 bg-accent px-2 py-4 text-center text-xs font-semibold text-primary hover:bg-accent/70 sm:col-span-2 lg:col-span-1">
            <GraduationCap className="size-6 text-brand-strong" />
            Internship 2026–2027
          </Link>
        </div>
      </section>

      <section className="container-page grid gap-8 py-12 lg:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold text-primary sm:text-3xl">About R²S Careers</h2>
          <p className="mt-3 text-muted-foreground">
            R²S Careers is a career development and training platform that bridges the gap between academic learning and industry requirements through practical, skill-based programs.
          </p>
          <div className="mt-5 space-y-4">
            <div className="flex gap-3">
              <Target className="mt-0.5 size-6 shrink-0 text-brand-strong" />
              <div><h3 className="font-semibold text-foreground">Our Vision</h3><p className="text-sm text-muted-foreground">To empower learners with global skills and career opportunities.</p></div>
            </div>
            <div className="flex gap-3">
              <Flag className="mt-0.5 size-6 shrink-0 text-brand-strong" />
              <div><h3 className="font-semibold text-foreground">Our Mission</h3><p className="text-sm text-muted-foreground">To deliver industry-relevant training, internships and placement support.</p></div>
            </div>
          </div>
          <Button asChild variant="outline" className="mt-5 border-primary text-primary">
            <Link to="/about">Know More <ArrowRight /></Link>
          </Button>
        </div>
        <div>
          <h2 className="text-2xl font-bold text-primary sm:text-3xl">Popular Programs</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Link to="/courses/$slug" params={{ slug: "german-language" }} className="group overflow-hidden rounded-xl border bg-card shadow-card">
              <img src={students.url} alt="Students attending an R²S Careers session" loading="lazy" className="aspect-[16/9] w-full object-cover" />
              <div className="p-4">
                <h3 className="font-bold text-primary">German Language Courses for Nurses</h3>
                <p className="mt-1 text-sm text-muted-foreground">A1 | A2 | B1 | B2.1 | B2.2</p>
                <p className="mt-3 flex items-center justify-between text-sm font-semibold text-brand-strong">Goethe / TELC Exam <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></p>
              </div>
            </Link>
            <Link to="/internships" className="group overflow-hidden rounded-xl border bg-card shadow-card">
              <img src={session.url} alt="A career guidance session with students" loading="lazy" className="aspect-[16/9] w-full object-cover" />
              <div className="p-4">
                <h3 className="font-bold text-primary">Career-Oriented Internship Program</h3>
                <p className="mt-1 text-sm text-muted-foreground">APSCHE &amp; AICTE Approved</p>
                <p className="mt-3 flex items-center justify-between text-sm font-semibold text-brand-strong">4 Months · 2026–2027 <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      <section className="container-page">
        <div className="grid gap-5 rounded-2xl bg-primary p-6 text-white sm:p-8 lg:grid-cols-[auto_1fr] lg:items-center">
          <h2 className="border-b-4 border-brand pb-2 text-2xl font-bold lg:w-44">Program Highlights</h2>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {HIGHLIGHTS.map((h, i) => {
              const Icon = HIGHLIGHT_ICONS[i] ?? Laptop;
              return (
                <li key={h.title} className="flex flex-col items-center gap-2 text-center text-sm font-medium">
                  <Icon className="size-7 text-gold" />
                  {h.title}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="container-page py-12">
        <div className="grid gap-6 rounded-2xl border bg-card p-6 shadow-card sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-bold text-primary"><FileText className="size-6 text-brand-strong" /> Placement Support</h2>
            <p className="mt-2 text-muted-foreground">Resume building · Mock interviews · Career guidance · Corporate referral drives</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="brand"><Link to="/placements">See how we support you</Link></Button>
            <Button asChild variant="outline"><Link to="/login">Student Login</Link></Button>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
