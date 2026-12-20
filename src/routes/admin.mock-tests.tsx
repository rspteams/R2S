import { createFileRoute } from "@tanstack/react-router";
import { AssessmentAdmin } from "@/components/lms/AssessmentAdmin";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/mock-tests")({
  head: () => portalHead("Mock Tests"),
  component: () => <AssessmentAdmin kind="mock" />,
});
