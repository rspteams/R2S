import { createFileRoute } from "@tanstack/react-router";
import { AssessmentAdmin } from "@/components/lms/AssessmentAdmin";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/final-tests")({
  head: () => portalHead("Final Tests"),
  component: () => <AssessmentAdmin kind="final" />,
});
