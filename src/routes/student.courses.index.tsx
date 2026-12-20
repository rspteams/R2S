import { createFileRoute } from "@tanstack/react-router";
import { CourseCard, useStudent } from "@/components/lms/student";
import { EmptyState, PageHeader } from "@/components/lms/ui";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/student/courses/")({
  head: () => portalHead("My Courses"),
  component: MyCourses,
});

function MyCourses() {
  const { db, enrollments } = useStudent();
  return (
    <div>
      <PageHeader title="My Courses" text="The courses you are enrolled in." />
      {enrollments.length === 0 ? <EmptyState title="No courses yet" text="Your courses appear here once your enrollment is active." /> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{enrollments.map((e) => <CourseCard key={e.id} db={db} e={e} />)}</div>
      )}
    </div>
  );
}
