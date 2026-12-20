import { createFileRoute, Link } from "@tanstack/react-router";
import { Phone } from "lucide-react";
import logo from "@/assets/logo.jpg.asset.json";
import { Button } from "@/components/ui/button";
import { seo } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const Route = createFileRoute("/forgot-password")({
  head: () => seo("Forgot Password — R²S Careers", "How to get a new password for the R²S Careers learning portal."),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  return (
    <div className="grid min-h-screen place-items-center bg-hero px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-card p-6 text-center shadow-pop sm:p-8">
        <img src={logo.url} alt="R²S Careers logo" className="mx-auto size-20 rounded-full object-cover" />
        <h1 className="mt-4 text-xl font-bold text-primary">Forgot your password?</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Please contact the R²S Careers office. An administrator will set a temporary password for you, and you will be asked to choose a new one when you next sign in.
        </p>
        <ul className="mt-4 space-y-1.5 text-sm">
          {SITE.phones.map((p) => (
            <li key={p}><a href={`tel:${p.replace(/\s/g, "")}`} className="inline-flex items-center gap-2 font-semibold text-primary hover:underline"><Phone className="size-4" /> {p}</a></li>
          ))}
        </ul>
        <Button asChild variant="brand" className="mt-6 w-full"><Link to="/login">Back to login</Link></Button>
      </div>
    </div>
  );
}
