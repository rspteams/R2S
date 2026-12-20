import { useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Check, Eye, EyeOff, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel } from "@/components/lms/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateDB, useSessionUser } from "@/lib/lms/store";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/student/change-password")({
  head: () => portalHead("Change Password"),
  component: ChangePassword,
});

function ChangePassword() {
  const user = useSessionUser();
  const navigate = useNavigate();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const rules = [
    { ok: next.length >= 8, text: "At least 8 characters" },
    { ok: /[A-Za-z]/.test(next) && /[0-9]/.test(next), text: "Contains a letter and a number" },
    { ok: next !== "" && next !== current, text: "Different from the current password" },
    { ok: next !== "" && next === confirm, text: "Both new passwords match" },
  ];
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (current !== user.password) { setError("The current password is not correct."); return; }
    if (rules.some((r) => !r.ok)) { setError("Please meet all the password rules below."); return; }
    const first = user.mustChangePassword;
    if (updateDB((d) => { const u = d.users.find((x) => x.id === user.id); if (u) { u.password = next; u.mustChangePassword = false; } })) {
      toast.success("Password changed");
      setCurrent(""); setNext(""); setConfirm(""); setError("");
      if (first) void navigate({ to: "/student/dashboard" });
    }
  };
  const type = show ? "text" : "password";
  return (
    <div className="mx-auto max-w-lg">
      <PageHeader title="Change Password" text={user?.mustChangePassword ? "Welcome! Please choose your own password before you continue." : "Choose a new password for your account."} />
      <Panel>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-1.5"><Label htmlFor="pw-cur">{user?.mustChangePassword ? "Temporary password" : "Current password"}</Label><Input id="pw-cur" type={type} autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} /></div>
          <div className="space-y-1.5"><Label htmlFor="pw-new">New password</Label><Input id="pw-new" type={type} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} /></div>
          <div className="space-y-1.5"><Label htmlFor="pw-con">Confirm new password</Label><Input id="pw-con" type={type} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></div>
          <Button type="button" variant="ghost" size="sm" onClick={() => setShow((s) => !s)}>{show ? <EyeOff /> : <Eye />} {show ? "Hide passwords" : "Show passwords"}</Button>
          <ul className="space-y-1 text-sm">
            {rules.map((r) => <li key={r.text} className={`flex items-center gap-2 ${r.ok ? "text-success" : "text-muted-foreground"}`}>{r.ok ? <Check className="size-4" /> : <X className="size-4" />} {r.text}</li>)}
          </ul>
          {error ? <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-sm text-destructive">{error}</p> : null}
          <Button type="submit" variant="brand" className="w-full">Change password</Button>
        </form>
      </Panel>
    </div>
  );
}
