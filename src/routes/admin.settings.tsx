import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import logo from "@/assets/logo.jpg.asset.json";
import { DataTable } from "@/components/lms/DataTable";
import { Confirm, PageHeader, Panel } from "@/components/lms/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { downloadText } from "@/lib/lms/csv";
import { fileSizeLabel, formatDateTime } from "@/lib/lms/logic";
import { logAudit, resetDB, updateDB, useDB, useSessionUser } from "@/lib/lms/store";
import type { DB, Settings } from "@/lib/lms/types";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/settings")({
  head: () => portalHead("Settings"),
  component: SettingsAdmin,
});

function Row({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return <div className="space-y-1.5"><Label htmlFor={id}>{label}</Label>{children}</div>;
}

function SettingsAdmin() {
  const db = useDB();
  const me = useSessionUser();
  const [s, setS] = useState<Settings>(db.settings);
  const [name, setName] = useState(me?.name ?? "");
  const [email, setEmail] = useState(me?.email ?? "");
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const fileRef = useRef<HTMLInputElement>(null);
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS((p) => ({ ...p, [k]: v }));
  const lines = (t: string) => t.split("\n").map((x) => x.trim()).filter(Boolean);
  const saveSettings = (e?: FormEvent) => {
    e?.preventDefault();
    if (!s.orgName.trim()) { toast.error("The organization name is required."); return; }
    if (s.paymentModes.length === 0 || s.categories.length === 0) { toast.error("Keep at least one payment mode and one course category."); return; }
    if (updateDB((d) => { d.settings = s; })) toast.success("Settings saved");
  };
  const saveProfile = (e: FormEvent) => {
    e.preventDefault();
    if (!me) return;
    if (!name.trim() || !/^\S+@\S+\.\S+$/.test(email)) { toast.error("Enter your name and a valid email."); return; }
    if (db.users.some((u) => u.id !== me.id && u.email.toLowerCase() === email.toLowerCase())) { toast.error("Another account uses this email."); return; }
    if (updateDB((d) => { const u = d.users.find((x) => x.id === me.id); if (u) { u.name = name.trim(); u.email = email.trim(); } })) toast.success("Profile updated");
  };
  const savePassword = (e: FormEvent) => {
    e.preventDefault();
    if (!me) return;
    if (pw.current !== me.password) { toast.error("The current password is not correct."); return; }
    if (pw.next.length < 8) { toast.error("The new password needs at least 8 characters."); return; }
    if (pw.next !== pw.confirm) { toast.error("The new passwords do not match."); return; }
    if (updateDB((d) => { const u = d.users.find((x) => x.id === me.id); if (u) u.password = pw.next; logAudit(d, me.name, "Admin password changed", ""); })) { toast.success("Password changed"); setPw({ current: "", next: "", confirm: "" }); }
  };
  const restore = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as Partial<DB>;
      if (!Array.isArray(parsed.students) || !Array.isArray(parsed.users) || !parsed.settings) throw new Error("bad");
      if (!parsed.users.some((u) => u.role === "admin")) throw new Error("bad");
      if (updateDB((d) => { Object.assign(d, parsed); })) toast.success("Backup restored");
    } catch {
      toast.error("This file is not a valid R²S LMS backup.");
    }
  };
  const used = JSON.stringify(db).length;

  return (
    <div>
      <PageHeader title="Settings" text="Organization details, your account and system options." />
      <Tabs defaultValue="org">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 bg-muted p-1">
          {[["org", "Organization & Branding"], ["admin", "Admin Profile & Password"], ["roles", "User Roles"], ["academic", "Academic & Courses"], ["payment", "Payments"], ["notify", "Notifications"], ["system", "Storage & System"]].map(([v, l]) => <TabsTrigger key={v} value={v ?? ""} className="text-xs sm:text-sm">{l}</TabsTrigger>)}
        </TabsList>

        <TabsContent value="org">
          <Panel title="Organization profile">
            <form onSubmit={saveSettings} className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-center gap-4 sm:col-span-2">
                <img src={logo.url} alt="R²S Careers logo" className="size-20 rounded-full border object-cover" />
                <p className="text-sm text-muted-foreground">This is your official logo. It is used on the website, the portal and payment receipts.</p>
              </div>
              <Row id="s-org" label="Organization name"><Input id="s-org" value={s.orgName} onChange={(e) => set("orgName", e.target.value)} /></Row>
              <Row id="s-tag" label="Tagline"><Input id="s-tag" value={s.tagline} onChange={(e) => set("tagline", e.target.value)} /></Row>
              <Row id="s-ph" label="Phone"><Input id="s-ph" value={s.phone} onChange={(e) => set("phone", e.target.value)} /></Row>
              <Row id="s-ph2" label="Alternate phone"><Input id="s-ph2" value={s.phone2} onChange={(e) => set("phone2", e.target.value)} /></Row>
              <Row id="s-em" label="Email"><Input id="s-em" type="email" value={s.email} onChange={(e) => set("email", e.target.value)} /></Row>
              <div className="sm:col-span-2"><Row id="s-ad" label="Address (printed on receipts)"><Textarea id="s-ad" rows={2} value={s.address} onChange={(e) => set("address", e.target.value)} /></Row></div>
              <div className="sm:col-span-2"><Button type="submit" variant="brand">Save organization</Button></div>
            </form>
          </Panel>
        </TabsContent>

        <TabsContent value="admin" className="grid gap-4 lg:grid-cols-2">
          <Panel title="Admin profile">
            <form onSubmit={saveProfile} className="space-y-4">
              <Row id="a-name" label="Name"><Input id="a-name" value={name} onChange={(e) => setName(e.target.value)} /></Row>
              <Row id="a-email" label="Login email"><Input id="a-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Row>
              <Button type="submit" variant="brand">Save profile</Button>
            </form>
          </Panel>
          <Panel title="Change password">
            <form onSubmit={savePassword} className="space-y-4">
              <Row id="a-cur" label="Current password"><Input id="a-cur" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Row>
              <Row id="a-new" label="New password (8+ characters)"><Input id="a-new" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Row>
              <Row id="a-con" label="Confirm new password"><Input id="a-con" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} /></Row>
              <Button type="submit" variant="brand">Change password</Button>
            </form>
          </Panel>
        </TabsContent>

        <TabsContent value="roles">
          <Panel title="User roles">
            <div className="overflow-x-auto">
              <table className="w-full min-w-96 text-sm">
                <thead><tr className="border-b text-left text-xs uppercase text-muted-foreground"><th className="py-2">Feature</th><th className="py-2">Admin</th><th className="py-2">Student</th></tr></thead>
                <tbody>
                  {[["Dashboard", "All statistics", "Personal statistics"], ["Students", "Full", "Own profile only"], ["Courses & batches", "Full", "Enrolled only"], ["Fees & payments", "Record and manage", "View own history"], ["Materials", "Upload and manage", "View / download"], ["Assignments", "Create and review", "Submit"], ["Tests", "Create, evaluate, publish", "Attempt"], ["Results", "All students", "Own published results"], ["Account activation & settings", "Full", "No"]].map((r) => (
                    <tr key={r[0]} className="border-b last:border-0"><td className="py-2 font-medium">{r[0]}</td><td className="py-2">{r[1]}</td><td className="py-2">{r[2]}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">Accounts: {db.users.filter((u) => u.role === "admin").length} administrator · {db.users.filter((u) => u.role === "student").length} students.</p>
          </Panel>
        </TabsContent>

        <TabsContent value="academic">
          <Panel title="Academic and course settings">
            <div className="grid gap-4 sm:grid-cols-2">
              <Row id="s-sp" label="Student ID prefix"><Input id="s-sp" value={s.studentPrefix} onChange={(e) => set("studentPrefix", e.target.value)} /></Row>
              <div />
              <div className="sm:col-span-2"><Row id="s-cat" label="Course categories (one per line)"><Textarea id="s-cat" rows={7} value={s.categories.join("\n")} onChange={(e) => set("categories", lines(e.target.value))} /></Row></div>
              <div><Button variant="brand" onClick={() => saveSettings()}>Save academic settings</Button></div>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="payment">
          <Panel title="Payment settings">
            <div className="grid gap-4 sm:grid-cols-2">
              <Row id="s-rp" label="Receipt number prefix"><Input id="s-rp" value={s.receiptPrefix} onChange={(e) => set("receiptPrefix", e.target.value)} /></Row>
              <div />
              <div className="sm:col-span-2"><Row id="s-pm" label="Payment modes (one per line)"><Textarea id="s-pm" rows={5} value={s.paymentModes.join("\n")} onChange={(e) => set("paymentModes", lines(e.target.value))} /></Row></div>
              <div><Button variant="brand" onClick={() => saveSettings()}>Save payment settings</Button></div>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="notify">
          <Panel title="Notification settings">
            <div className="space-y-4">
              <label className="flex items-center justify-between gap-4 text-sm"><span>Show students a notification for assignments waiting to be submitted</span><Switch checked={s.notifyNewAssignment} onCheckedChange={(c) => set("notifyNewAssignment", c)} /></label>
              <label className="flex items-center justify-between gap-4 text-sm"><span>Show students a notification when tests are open for them</span><Switch checked={s.notifyResults} onCheckedChange={(c) => set("notifyResults", c)} /></label>
              <Button variant="brand" onClick={() => saveSettings()}>Save notification settings</Button>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="system" className="space-y-4">
          <Panel title="Storage">
            <p className="text-sm text-muted-foreground">All records are saved in this browser on this device only. They are not shared with other devices, and clearing the browser's data removes them. Download a backup regularly.</p>
            <p className="mt-2 text-sm">Space used: <span className="font-semibold">{fileSizeLabel(used)}</span> of roughly 5 MB available.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => downloadText(`r2s-lms-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(db), "application/json")}>Download backup</Button>
              <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void restore(f); }} />
              <Confirm trigger={<Button variant="outline">Restore from backup</Button>} title="Restore a backup?" text="Everything currently saved will be replaced by the contents of the backup file." actionLabel="Choose file" onConfirm={() => fileRef.current?.click()} />
              <Confirm destructive trigger={<Button variant="destructive">Reset all data</Button>} title="Reset all data?" text="Every student, payment, test and setting will be deleted and the sample data restored. This cannot be undone." actionLabel="Reset everything" onConfirm={() => { resetDB(); toast.success("Data reset to the starting sample"); }} />
            </div>
          </Panel>
          <Panel title="Audit log">
            <DataTable rows={db.audit} rowKey={(a) => a.id} search={(a) => `${a.action} ${a.detail} ${a.actor}`} searchPlaceholder="Search the log" exportName="audit-log" emptyTitle="No sensitive changes recorded yet" emptyText="Fee corrections, payment edits, status changes and result publication are logged here." columns={[
              { header: "When", cell: (a) => <span className="whitespace-nowrap">{formatDateTime(a.at)}</span>, csv: (a) => a.at },
              { header: "By", cell: (a) => a.actor, csv: (a) => a.actor },
              { header: "Action", cell: (a) => <span className="font-medium">{a.action}</span>, csv: (a) => a.action },
              { header: "Details", cell: (a) => a.detail, csv: (a) => a.detail },
            ]} />
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
