import { createFileRoute } from "@tanstack/react-router";
import { StudentTests } from "@/components/lms/StudentTests";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/student/final-tests")({
  head: () => portalHead("Final Tests"),
  component: () => <StudentTests kind="final" />,
});
