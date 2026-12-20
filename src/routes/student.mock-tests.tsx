import { createFileRoute } from "@tanstack/react-router";
import { StudentTests } from "@/components/lms/StudentTests";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/student/mock-tests")({
  head: () => portalHead("Mock Tests"),
  component: () => <StudentTests kind="mock" />,
});
