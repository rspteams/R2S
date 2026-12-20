import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate, type LinkProps } from "@tanstack/react-router";
import {
  Bell, BookOpen, CalendarCheck, ClipboardList, CreditCard, FileText, GraduationCap, Layers, LayoutDashboard, LogOut,
  Megaphone, Menu, PanelLeftClose, PanelLeftOpen, PieChart, Search, Settings, Trophy, UserCog, UserPlus, Users, Briefcase,
  FileCheck2, KeyRound, UserRound, Receipt, type LucideIcon,
} from "lucide-react";
import logo from "@/assets/logo.jpg.asset.json";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { activeEnrollments, announcementVisible, assignmentVisible, assessmentVisible, canSubmitAssignment, feeSummary, studentExamState, todayISO } from "@/lib/lms/logic";
import { logout, useDB, useSessionUser } from "@/lib/lms/store";
import type { DB, User } from "@/lib/lms/types";
import { Initials, useHydrated } from "./ui";

type NavItem = { to: NonNullable<LinkProps["to"]>; label: string; icon: LucideIcon };

const ADMIN_NAV: NavItem[] = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/students", label: "Students", icon: Users },
  { to: "/admin/courses", label: "Courses", icon: BookOpen },
  { to: "/admin/batches", label: "Batches", icon: Layers },
  { to: "/admin/trainers", label: "Trainers", icon: UserCog },
  { to: "/admin/employees", label: "Employees", icon: Briefcase },
  { to: "/admin/enrollments", label: "Enrollments", icon: UserPlus },
  { to: "/admin/fees", label: "Fees & Payments", icon: CreditCard },
  { to: "/admin/payments", label: "Payment History", icon: Receipt },
  { to: "/admin/materials", label: "Course Materials", icon: FileText },
  { to: "/admin/assignments", label: "Assignments", icon: ClipboardList },
  { to: "/admin/mock-tests", label: "Mock Tests", icon: FileCheck2 },
  { to: "/admin/final-tests", label: "Final Tests", icon: GraduationCap },
  { to: "/admin/results", label: "Results", icon: Trophy },
  { to: "/admin/attendance", label: "Attendance", icon: CalendarCheck },
  { to: "/admin/announcements", label: "Announcements", icon: Megaphone },
  { to: "/admin/reports", label: "Reports", icon: PieChart },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];

const STUDENT_NAV: NavItem[] = [
  { to: "/student/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/student/courses", label: "My Courses", icon: BookOpen },
  { to: "/student/materials", label: "Course Materials", icon: FileText },
  { to: "/student/assignments", label: "Assignments", icon: ClipboardList },
  { to: "/student/mock-tests", label: "Mock Tests", icon: FileCheck2 },
  { to: "/student/final-tests", label: "Final Tests", icon: GraduationCap },
  { to: "/student/results", label: "My Results", icon: Trophy },
  { to: "/student/attendance", label: "My Attendance", icon: CalendarCheck },
  { to: "/student/fees", label: "My Fees", icon: CreditCard },
  { to: "/student/announcements", label: "Announcements", icon: Megaphone },
  { to: "/student/profile", label: "My Profile", icon: UserRound },
  { to: "/student/change-password", label: "Change Password", icon: KeyRound },
];

const STUDENT_BOTTOM: NavItem[] = [
  { to: "/student/dashboard", label: "Home", icon: LayoutDashboard },
  { to: "/student/courses", label: "Courses", icon: BookOpen },
  { to: "/student/assignments", label: "Tasks", icon: ClipboardList },
  { to: "/student/mock-tests", label: "Tests", icon: FileCheck2 },
  { to: "/student/fees", label: "Fees", icon: CreditCard },
];

type Note = { text: string; to: NonNullable<LinkProps["to"]> };

function notesFor(db: DB, user: User): Note[] {
  const notes: Note[] = [];
  if (user.role === "admin") {
    const toReview = db.submissions.filter((s) => s.status === "Submitted").length;
    if (toReview) notes.push({ text: `${toReview} assignment submission${toReview > 1 ? "s" : ""} waiting for review`, to: "/admin/assignments" });
    const toMark = db.attempts.filter((t) => t.status === "Submitted").length;
    if (toMark) notes.push({ text: `${toMark} test attempt${toMark > 1 ? "s" : ""} waiting for evaluation`, to: "/admin/results" });
    const due = db.enrollments.filter((e) => e.status === "Active" && feeSummary(e, db.payments).balance > 0).length;
    if (due) notes.push({ text: `${due} enrollment${due > 1 ? "s" : ""} with pending fees`, to: "/admin/fees" });
    return notes;
  }
  const enr = activeEnrollments(db, user.studentId);
  const today = todayISO();
  const unread = db.announcements.filter((a) => announcementVisible(a, user.studentId, enr, today) && !a.readBy.includes(user.studentId)).length;
  if (unread) notes.push({ text: `${unread} unread announcement${unread > 1 ? "s" : ""}`, to: "/student/announcements" });
  const todo = db.assignments.filter((a) => assignmentVisible(a, enr) && canSubmitAssignment(a, db.submissions.find((s) => s.assignmentId === a.id && s.studentId === user.studentId))).length;
  if (todo && db.settings.notifyNewAssignment) notes.push({ text: `${todo} assignment${todo > 1 ? "s" : ""} to submit`, to: "/student/assignments" });
  const mine = db.attempts.filter((t) => t.studentId === user.studentId);
  const tests = db.assessments.filter((a) => assessmentVisible(a, enr) && ["Available", "In Progress"].includes(studentExamState(a, mine, new Date()).state)).length;
  if (tests && db.settings.notifyResults) notes.push({ text: `${tests} test${tests > 1 ? "s" : ""} open for you`, to: "/student/mock-tests" });
  return notes;
}

function NavList({ items, collapsed, onNavigate }: { items: NavItem[]; collapsed: boolean; onNavigate?: () => void }) {
  return (
    <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 py-3">
      {items.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          {...(onNavigate ? { onClick: onNavigate } : {})}
          title={collapsed ? item.label : undefined}
          className={cn("flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/85 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground", collapsed && "justify-center px-0")}
          activeProps={{ className: "bg-sidebar-primary !text-sidebar-primary-foreground font-semibold hover:bg-sidebar-primary" }}
        >
          <item.icon className="size-4.5 shrink-0" />
          {collapsed ? <span className="sr-only">{item.label}</span> : <span className="truncate">{item.label}</span>}
        </Link>
      ))}
    </nav>
  );
}

function Brand({ collapsed, sub }: { collapsed: boolean; sub: string }) {
  return (
    <div className={cn("flex h-16 shrink-0 items-center gap-2.5 border-b border-sidebar-border px-4", collapsed && "justify-center px-0")}>
      <img src={logo.url} alt="R²S Careers logo" className="size-10 shrink-0 rounded-full bg-white object-cover" />
      {collapsed ? null : (
        <div className="min-w-0 leading-tight">
          <p className="truncate font-semibold text-white">R²S Careers</p>
          <p className="truncate text-[11px] text-gold">{sub}</p>
        </div>
      )}
    </div>
  );
}

export function LmsShell({ role, children }: { role: "admin" | "student"; children: ReactNode }) {
  const hydrated = useHydrated();
  const db = useDB();
  const user = useSessionUser();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");

  const student = user?.role === "student" ? db.students.find((s) => s.id === user.studentId) : undefined;
  const blocked = user?.role === "student" && student?.accountStatus !== "Active";
  const allowed = hydrated && user !== null && user.role === role && !blocked;
  const mustChange = allowed && role === "student" && user.mustChangePassword && pathname !== "/student/change-password";

  useEffect(() => {
    if (!hydrated) return;
    if (blocked) logout();
    if (!allowed) void navigate({ to: "/login", replace: true });
    else if (mustChange) void navigate({ to: "/student/change-password", replace: true });
  }, [hydrated, allowed, blocked, mustChange, navigate]);

  const notes = useMemo(() => (allowed && user ? notesFor(db, user) : []), [allowed, db, user]);
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2 || role !== "admin") return [];
    return db.students
      .filter((s) => `${s.firstName} ${s.lastName} ${s.code} ${s.email} ${s.mobile}`.toLowerCase().includes(q))
      .slice(0, 6);
  }, [query, db.students, role]);

  if (!allowed || !user || mustChange) {
    return (
      <div className="grid min-h-screen place-items-center bg-background p-6" aria-busy="true">
        <div className="w-full max-w-md space-y-3">
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    );
  }

  const items = role === "admin" ? ADMIN_NAV : STUDENT_NAV;
  const sub = role === "admin" ? "Admin Panel" : "Student Portal";
  const displayName = student ? `${student.firstName} ${student.lastName}` : user.name;
  const signOut = () => {
    logout();
    void navigate({ to: "/login" });
  };

  return (
    <div className="min-h-screen bg-background">
      <aside className={cn("fixed inset-y-0 left-0 z-30 hidden flex-col bg-sidebar transition-[width] lg:flex", collapsed ? "w-16" : "w-64")}>
        <Brand collapsed={collapsed} sub={sub} />
        <NavList items={items} collapsed={collapsed} />
        <button type="button" onClick={signOut} className={cn("m-2 flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/85 hover:bg-sidebar-accent", collapsed && "justify-center px-0")}>
          <LogOut className="size-4.5 shrink-0" />
          {collapsed ? <span className="sr-only">Logout</span> : "Logout"}
        </button>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="flex w-72 flex-col gap-0 border-0 bg-sidebar p-0 text-sidebar-foreground">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">Portal navigation</SheetDescription>
          <Brand collapsed={false} sub={sub} />
          <NavList items={items} collapsed={false} onNavigate={() => setMobileOpen(false)} />
          <button type="button" onClick={signOut} className="m-2 flex items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-sidebar-accent">
            <LogOut className="size-4.5" /> Logout
          </button>
        </SheetContent>
      </Sheet>

      <div className={cn("flex min-h-screen flex-col transition-[padding]", collapsed ? "lg:pl-16" : "lg:pl-64")}>
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b bg-card/95 px-3 backdrop-blur sm:px-5">
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu" onClick={() => setMobileOpen(true)}>
            <Menu />
          </Button>
          <Button variant="ghost" size="icon" className="hidden lg:inline-flex" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setCollapsed((c) => !c)}>
            {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          </Button>

          {role === "admin" ? (
            <div className="relative min-w-0 flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input aria-label="Search students" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search students by name, ID, email or mobile" className="pl-9" />
              {query.trim().length >= 2 ? (
                <div className="absolute inset-x-0 top-11 z-40 overflow-hidden rounded-lg border bg-popover shadow-pop">
                  {results.length === 0 ? (
                    <p className="px-3 py-3 text-sm text-muted-foreground">No students found.</p>
                  ) : (
                    results.map((s) => (
                      <Link key={s.id} to="/admin/students/$id" params={{ id: s.id }} onClick={() => setQuery("")} className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-accent">
                        <Initials name={`${s.firstName} ${s.lastName}`} photo={s.photo} className="size-7" />
                        <span className="min-w-0 flex-1 truncate">{s.firstName} {s.lastName}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">{s.code}</span>
                      </Link>
                    ))
                  )}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">Welcome, {displayName}</p>
              <p className="truncate text-xs text-muted-foreground">Student ID: {student?.code}</p>
            </div>
          )}

          <div className="ml-auto flex items-center gap-1">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications (${notes.length})`}>
                  <Bell />
                  {notes.length > 0 ? <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-brand" /> : null}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-72 p-0">
                <p className="border-b px-3 py-2 text-sm font-semibold">Notifications</p>
                {notes.length === 0 ? (
                  <p className="px-3 py-4 text-sm text-muted-foreground">You're all caught up.</p>
                ) : (
                  notes.map((n) => (
                    <Link key={n.text} to={n.to} className="block border-b px-3 py-2.5 text-sm last:border-0 hover:bg-accent">
                      {n.text}
                    </Link>
                  ))
                )}
              </PopoverContent>
            </Popover>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" className="flex items-center gap-2 rounded-full p-1 hover:bg-accent" aria-label="Account menu">
                  <Initials name={displayName} {...(student?.photo ? { photo: student.photo } : {})} />
                  <span className="hidden max-w-32 truncate pr-2 text-sm font-medium sm:block">{displayName}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel className="truncate">{user.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {role === "admin" ? (
                  <DropdownMenuItem asChild><Link to="/admin/settings">Profile & settings</Link></DropdownMenuItem>
                ) : (
                  <>
                    <DropdownMenuItem asChild><Link to="/student/profile">My profile</Link></DropdownMenuItem>
                    <DropdownMenuItem asChild><Link to="/student/change-password">Change password</Link></DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={signOut}>Logout</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className={cn("flex-1 p-3 sm:p-5 lg:p-6", role === "student" && "pb-24 lg:pb-6")}>{children}</main>
      </div>

      {role === "student" ? (
        <nav aria-label="Quick navigation" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-card lg:hidden">
          {STUDENT_BOTTOM.map((item) => (
            <Link key={item.to} to={item.to} className="flex flex-col items-center gap-0.5 py-2 text-[11px] text-muted-foreground" activeProps={{ className: "!text-brand-strong font-semibold" }}>
              <item.icon className="size-5" />
              {item.label}
            </Link>
          ))}
        </nav>
      ) : null}
    </div>
  );
}
