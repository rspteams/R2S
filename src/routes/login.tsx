import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, GraduationCap, ShieldCheck } from "lucide-react";
import logo from "@/assets/logo.jpg.asset.json";
import { useHydrated } from "@/components/lms/ui";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login, useSessionUser } from "@/lib/lms/store";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/login")({
  head: () => seo("LMS Login — R²S Careers", "Sign in to the R²S Careers learning portal as a student or administrator."),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const hydrated = useHydrated();
  const user = useSessionUser();
  const [role, setRole] = useState<"student" | "admin">("student");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (hydrated && user) void navigate({ to: user.role === "admin" ? "/admin/dashboard" : "/student/dashboard", replace: true });
  }, [hydrated, user, navigate]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setError("Enter your login and password.");
      return;
    }
    const res = login(identifier, password, role, remember);
    if (!res.ok) setError(res.error);
  };

  const demo = role === "admin" ? { id: "admin@r2scareers.com", pw: "admin123" } : { id: "student@r2scareers.com", pw: "student123" };

  return (
    <div className="grid min-h-screen place-items-center bg-hero px-4 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-6 flex flex-col items-center text-center text-white">
          <img src={logo.url} alt="R²S Careers logo" width={88} height={88} className="size-22 rounded-full bg-white object-cover shadow-pop" />
          <span className="mt-3 text-2xl font-bold">R²S Careers</span>
          <span className="text-sm text-gold">LMS Login</span>
        </Link>
        <form onSubmit={submit} className="space-y-4 rounded-2xl bg-card p-5 shadow-pop sm:p-7" noValidate>
          <div role="tablist" aria-label="Login as" className="grid grid-cols-2 gap-2 rounded-lg bg-muted p-1">
            {([["student", "Student", GraduationCap], ["admin", "Admin", ShieldCheck]] as const).map(([value, label, Icon]) => (
              <button key={value} type="button" role="tab" aria-selected={role === value} onClick={() => { setRole(value); setError(""); }} className={`flex items-center justify-center gap-2 rounded-md py-2 text-sm font-semibold transition-colors ${role === value ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground"}`}>
                <Icon className="size-4" /> {label}
              </button>
            ))}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="login-id">{role === "admin" ? "Email" : "Email or student username"}</Label>
            <Input id="login-id" value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="login-pw">Password</Label>
            <div className="relative">
              <Input id="login-pw" type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className="pr-10" />
              <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground">
                {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 text-sm">
            <label className="flex items-center gap-2"><Checkbox checked={remember} onCheckedChange={(c) => setRemember(c === true)} /> Remember me</label>
            <Link to="/forgot-password" className="font-medium text-primary hover:underline">Forgot password?</Link>
          </div>
          {error ? <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-sm text-destructive">{error}</p> : null}
          <Button type="submit" variant="brand" className="w-full" size="lg">Login as {role === "admin" ? "Admin" : "Student"}</Button>
          <div className="rounded-lg border border-dashed bg-muted/60 p-3 text-xs text-muted-foreground">
            <p className="font-semibold text-foreground">Demo login</p>
            <p>{demo.id} · {demo.pw}</p>
            <button type="button" className="mt-1 font-semibold text-primary hover:underline" onClick={() => { setIdentifier(demo.id); setPassword(demo.pw); setError(""); }}>Fill in demo details</button>
          </div>
        </form>
        <p className="mt-4 text-center text-sm text-white/80"><Link to="/" className="hover:text-gold">← Back to website</Link></p>
      </div>
    </div>
  );
}
