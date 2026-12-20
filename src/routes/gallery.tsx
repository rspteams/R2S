import { createFileRoute } from "@tanstack/react-router";
import team from "@/assets/career-centre-team.jpg.asset.json";
import talk from "@/assets/career-centre-talk.jpg.asset.json";
import classroom from "@/assets/classroom-goal-setting.jpg.asset.json";
import students from "@/assets/students-session.jpg.asset.json";
import session from "@/assets/training-session.jpg.asset.json";
import { PageBanner, SiteLayout } from "@/components/site/SiteLayout";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/gallery")({
  head: () => seo("Gallery — R²S Careers", "Photos from R²S Careers training sessions, career guidance programs and classroom activities."),
  component: GalleryPage,
});

const PHOTOS = [
  { src: classroom.url, alt: "Goal-setting session in a classroom", wide: true },
  { src: session.url, alt: "Career guidance session with students", wide: true },
  { src: students.url, alt: "Students listening during a session", wide: false },
  { src: team.url, alt: "R²S team with officials at the career centre", wide: false },
  { src: talk.url, alt: "Speaker at the District Employment Exchange & Model Career Centre", wide: false },
];

function GalleryPage() {
  return (
    <SiteLayout>
      <PageBanner eyebrow="Gallery" title="Our Gallery" text="Moments from our training sessions and career guidance programs." />
      <section className="container-page grid gap-4 py-12 sm:grid-cols-2 lg:grid-cols-6">
        {PHOTOS.map((p, i) => (
          <figure key={p.alt} className={`overflow-hidden rounded-xl border bg-card shadow-card ${p.wide ? "lg:col-span-3" : "lg:col-span-2"}`}>
            <img src={p.src} alt={p.alt} loading={i === 0 ? "eager" : "lazy"} className="aspect-[16/10] w-full object-cover" />
            <figcaption className="px-3 py-2 text-xs text-muted-foreground">{p.alt}</figcaption>
          </figure>
        ))}
      </section>
    </SiteLayout>
  );
}
