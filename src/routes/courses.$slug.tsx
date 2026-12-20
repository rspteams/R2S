import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { PageBanner, SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { seo } from "@/lib/seo";
import { CATEGORIES } from "@/lib/site";

export const Route = createFileRoute("/courses/$slug")({
  loader: ({ params }) => {
    const category = CATEGORIES.find((c) => c.slug === params.slug);
    if (!category) throw notFound();
    return { category };
  },
  head: ({ loaderData }) =>
    loaderData
      ? seo(`${loaderData.category.name} — R²S Careers`, loaderData.category.intro)
      : { meta: [{ title: "Course not found — R²S Careers" }, { name: "robots", content: "noindex" }] },
  component: CourseDetailPage,
  notFoundComponent: () => (
    <SiteLayout>
      <div className="container-page py-20 text-center">
        <h1 className="text-2xl font-bold text-primary">Course not found</h1>
        <Button asChild variant="brand" className="mt-4"><Link to="/courses">See all courses</Link></Button>
      </div>
    </SiteLayout>
  ),
  errorComponent: () => (
    <SiteLayout>
      <div className="container-page py-20 text-center">
        <h1 className="text-2xl font-bold text-primary">This course could not be loaded</h1>
        <Button asChild variant="brand" className="mt-4"><Link to="/courses">See all courses</Link></Button>
      </div>
    </SiteLayout>
  ),
});

function CourseDetailPage() {
  const { category: c } = Route.useLoaderData();
  return (
    <SiteLayout>
      <PageBanner eyebrow="Course" title={c.name} text={c.intro} />
      <section className="container-page space-y-10 py-12">
        {c.levels ? (
          <div>
            <h2 className="text-2xl font-bold text-primary">Levels, duration and fees</h2>
            <p className="mt-1 text-sm text-muted-foreground">Reference fees including GST.</p>
            <div className="mt-4 overflow-x-auto rounded-xl border bg-card shadow-card">
              <table className="w-full min-w-96 text-sm">
                <thead className="bg-primary text-left text-primary-foreground">
                  <tr><th className="px-4 py-3">Level</th><th className="px-4 py-3">Duration</th><th className="px-4 py-3">Fee</th></tr>
                </thead>
                <tbody>
                  {c.levels.map((l) => (
                    <tr key={l.name} className="border-t">
                      <td className="px-4 py-3 font-semibold text-primary">{l.name}</td>
                      <td className="px-4 py-3">{l.duration}</td>
                      <td className="px-4 py-3 font-semibold">{l.fee}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
        <div>
          <h2 className="text-2xl font-bold text-primary">Programs in this track</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {c.programs.map((p) => (
              <article key={p.name} className="rounded-xl border bg-card p-5 shadow-card">
                <h3 className="text-lg font-semibold text-primary">{p.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{p.summary}</p>
                <p className="mt-3 text-sm"><span className="font-semibold">What you learn:</span> {p.stack}</p>
                {p.role ? <p className="mt-1 text-sm"><span className="font-semibold">Target role:</span> {p.role}</p> : null}
              </article>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-primary p-6 text-white">
          <p className="text-lg font-semibold">Interested in {c.name}?</p>
          <Button asChild variant="brand"><Link to="/contact">Enquire Now</Link></Button>
        </div>
      </section>
    </SiteLayout>
  );
}
