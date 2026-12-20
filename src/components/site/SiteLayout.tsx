import { useState, type ReactNode } from "react";
import { Link, type LinkProps } from "@tanstack/react-router";
import { BookOpen, Home, LogIn, Mail, MapPin, Menu, MessageCircle, Phone } from "lucide-react";
import logo from "@/assets/logo.jpg.asset.json";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { CATEGORIES, SITE } from "@/lib/site";

const NAV: { to: NonNullable<LinkProps["to"]>; label: string }[] = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/courses", label: "Courses" },
  { to: "/internships", label: "Internships" },
  { to: "/placements", label: "Placements" },
  { to: "/gallery", label: "Gallery" },
  { to: "/contact", label: "Contact" },
];

export function BrandMark({ light }: { light?: boolean }) {
  return (
    <Link to="/" className="flex min-w-0 items-center gap-2.5">
      <img src={logo.url} alt="R²S Careers logo" width={48} height={48} className="size-12 shrink-0 rounded-full bg-white object-cover" />
      <span className="min-w-0 leading-tight">
        <span className={`block truncate text-lg font-bold ${light ? "text-white" : "text-primary"}`}>R²S Careers</span>
        <span className={`block truncate text-[11px] font-medium ${light ? "text-gold" : "text-brand-strong"}`}>{SITE.tagline}</span>
      </span>
    </Link>
  );
}

export function SiteLayout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-screen flex-col bg-background pb-16 md:pb-0">
      <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur">
        <div className="container-page flex h-18 items-center justify-between gap-3 py-2.5">
          <BrandMark />
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            {NAV.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                activeOptions={{ exact: n.to === "/" }}
                className="rounded-md px-2.5 py-1.5 text-sm font-medium text-foreground/80 hover:text-primary"
                activeProps={{ className: "!text-primary underline decoration-brand decoration-2 underline-offset-8" }}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <a href={`tel:${SITE.phones[0]?.replace(/\s/g, "")}`} className="hidden items-center gap-1.5 rounded-full border border-primary/30 px-3 py-1.5 text-sm font-semibold text-primary xl:flex">
              <Phone className="size-3.5" /> {SITE.phones[0]}
            </a>
            <Button asChild variant="brand" size="sm" className="hidden sm:inline-flex">
              <Link to="/login"><LogIn /> Login</Link>
            </Button>
            <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}>
              <Menu />
            </Button>
          </div>
        </div>
      </header>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-72">
          <SheetTitle>Menu</SheetTitle>
          <SheetDescription className="sr-only">Site navigation</SheetDescription>
          <nav className="mt-4 flex flex-col">
            {NAV.map((n) => (
              <Link key={n.to} to={n.to} onClick={() => setOpen(false)} activeOptions={{ exact: n.to === "/" }} className="rounded-md px-3 py-2.5 text-sm font-medium hover:bg-accent" activeProps={{ className: "bg-accent text-primary" }}>
                {n.label}
              </Link>
            ))}
            <Button asChild variant="brand" className="mt-4">
              <Link to="/login" onClick={() => setOpen(false)}>LMS Login</Link>
            </Button>
          </nav>
        </SheetContent>
      </Sheet>

      <main className="flex-1">{children}</main>

      <footer className="bg-navy-deep text-white/80">
        <div className="container-page grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <BrandMark light />
            <p className="text-sm">Career-oriented training, approved internships and placement support.</p>
          </div>
          <div>
            <h2 className="mb-3 text-sm font-semibold text-white">Quick Links</h2>
            <ul className="space-y-2 text-sm">
              {NAV.slice(0, 5).map((n) => (
                <li key={n.to}><Link to={n.to} className="hover:text-gold">{n.label}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="mb-3 text-sm font-semibold text-white">Programs</h2>
            <ul className="space-y-2 text-sm">
              {CATEGORIES.map((c) => (
                <li key={c.slug}><Link to="/courses/$slug" params={{ slug: c.slug }} className="hover:text-gold">{c.name}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="mb-3 text-sm font-semibold text-white">Contact Us</h2>
            <ul className="space-y-2.5 text-sm">
              <li className="flex gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-brand" /> {SITE.address}</li>
              <li className="flex gap-2"><Phone className="mt-0.5 size-4 shrink-0 text-brand" /> {SITE.phones.join(" | ")}</li>
              <li className="flex gap-2"><Mail className="mt-0.5 size-4 shrink-0 text-brand" /> <a href={`mailto:${SITE.emails[0]}`} className="break-all hover:text-gold">{SITE.emails[0]}</a></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-xs">© 2026 R²S Careers. All rights reserved.</div>
      </footer>

      <nav aria-label="Quick navigation" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t bg-card md:hidden">
        {([
          { to: "/", label: "Home", icon: Home },
          { to: "/courses", label: "Courses", icon: BookOpen },
          { to: "/contact", label: "Enquiry", icon: MessageCircle },
          { to: "/login", label: "Login", icon: LogIn },
        ] as const).map((n) => (
          <Link key={n.to} to={n.to} activeOptions={{ exact: n.to === "/" }} className="flex flex-col items-center gap-0.5 py-2 text-[11px] text-muted-foreground" activeProps={{ className: "!text-brand-strong font-semibold" }}>
            <n.icon className="size-5" />
            {n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function PageBanner({ eyebrow, title, text }: { eyebrow?: string; title: string; text?: string }) {
  return (
    <section className="bg-hero text-white">
      <div className="container-page py-12 sm:py-16">
        {eyebrow ? <p className="mb-2 text-sm font-semibold text-gold">{eyebrow}</p> : null}
        <h1 className="max-w-3xl text-3xl font-bold sm:text-4xl">{title}</h1>
        {text ? <p className="mt-3 max-w-2xl text-white/85">{text}</p> : null}
      </div>
    </section>
  );
}
