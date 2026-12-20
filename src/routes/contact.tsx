import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Sel } from "@/components/lms/ui";
import { PageBanner, SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { seo } from "@/lib/seo";
import { CATEGORIES, SITE } from "@/lib/site";

export const Route = createFileRoute("/contact")({
  head: () => seo("Contact & Enquiry — R²S Careers", "Call, email or send an enquiry to R²S Careers admissions about courses and the 2026–2027 internship program."),
  component: ContactPage,
});

function ContactPage() {
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [course, setCourse] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const text = () => `Enquiry from the R²S Careers website\nName: ${name.trim()}\nMobile: ${mobile.trim()}\nInterested in: ${course || "Not selected"}\nMessage: ${message.trim() || "-"}`;
  const valid = () => {
    if (name.trim().length < 2) return "Please enter your name.";
    if (!/^[0-9+\s-]{10,15}$/.test(mobile.trim())) return "Please enter a valid mobile number.";
    if (message.length > 1000) return "Please keep the message under 1000 characters.";
    return "";
  };
  const send = (e: FormEvent) => {
    e.preventDefault();
    const err = valid();
    setError(err);
    if (!err) window.open(`https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text())}`, "_blank", "noopener");
  };
  const sendEmail = () => {
    const err = valid();
    setError(err);
    if (!err) window.location.href = `mailto:${SITE.emails[0]}?subject=${encodeURIComponent("Course enquiry")}&body=${encodeURIComponent(text())}`;
  };

  return (
    <SiteLayout>
      <PageBanner eyebrow="Contact" title="Get in touch" text="Admissions are open for long-term internships 2026–2027 and German language batches." />
      <section className="container-page grid gap-8 py-12 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="flex gap-3 rounded-xl border bg-card p-4 shadow-card">
            <MapPin className="mt-0.5 size-5 shrink-0 text-brand-strong" />
            <div><h2 className="font-semibold">Address</h2><p className="text-sm text-muted-foreground">{SITE.address}</p></div>
          </div>
          <div className="flex gap-3 rounded-xl border bg-card p-4 shadow-card">
            <Phone className="mt-0.5 size-5 shrink-0 text-brand-strong" />
            <div>
              <h2 className="font-semibold">Phone</h2>
              <ul className="text-sm">
                {SITE.phones.map((p) => <li key={p}><a href={`tel:${p.replace(/\s/g, "")}`} className="text-primary hover:underline">{p}</a></li>)}
              </ul>
            </div>
          </div>
          <div className="flex gap-3 rounded-xl border bg-card p-4 shadow-card">
            <Mail className="mt-0.5 size-5 shrink-0 text-brand-strong" />
            <div className="min-w-0">
              <h2 className="font-semibold">Email</h2>
              <ul className="text-sm">
                {SITE.emails.map((m) => <li key={m}><a href={`mailto:${m}`} className="break-all text-primary hover:underline">{m}</a></li>)}
              </ul>
            </div>
          </div>
        </div>
        <form onSubmit={send} className="space-y-4 rounded-2xl border bg-card p-5 shadow-card sm:p-6" noValidate>
          <h2 className="text-xl font-bold text-primary">Send an Enquiry</h2>
          <p className="text-sm text-muted-foreground">Your enquiry opens in WhatsApp or your email app, ready to send to our admissions team.</p>
          <div className="space-y-1.5"><Label htmlFor="c-name">Your name</Label><Input id="c-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} autoComplete="name" /></div>
          <div className="space-y-1.5"><Label htmlFor="c-mobile">Mobile number</Label><Input id="c-mobile" type="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} maxLength={15} autoComplete="tel" /></div>
          <div className="space-y-1.5"><Label htmlFor="c-course">Interested in</Label><Sel id="c-course" value={course} onChange={setCourse} options={[...CATEGORIES.map((c) => ({ value: c.name, label: c.name })), { value: "Internship Program 2026–2027", label: "Internship Program 2026–2027" }]} placeholder="Choose a program" /></div>
          <div className="space-y-1.5"><Label htmlFor="c-msg">Message</Label><Textarea id="c-msg" value={message} onChange={(e) => setMessage(e.target.value)} rows={4} maxLength={1000} /></div>
          {error ? <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-sm text-destructive">{error}</p> : null}
          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant="brand"><MessageCircle /> Send on WhatsApp</Button>
            <Button type="button" variant="outline" onClick={sendEmail}><Mail /> Send by email</Button>
          </div>
        </form>
      </section>
    </SiteLayout>
  );
}
