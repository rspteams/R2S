import { createFileRoute, Outlet } from "@tanstack/react-router";
import { LmsShell } from "@/components/lms/LmsShell";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/admin")({
  head: () => portalHead("Admin"),
  component: () => (
    <LmsShell role="admin">
      <Outlet />
    </LmsShell>
  ),
});
