import { createFileRoute, Outlet } from "@tanstack/react-router";
import { LmsShell } from "@/components/lms/LmsShell";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/student")({
  head: () => portalHead("Student"),
  component: () => (
    <LmsShell role="student">
      <Outlet />
    </LmsShell>
  ),
});
