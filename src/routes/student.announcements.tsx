import { createFileRoute } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { useStudent } from "@/components/lms/student";
import { EmptyState, FileLink, PageHeader } from "@/components/lms/ui";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/lms/logic";
import { updateDB } from "@/lib/lms/store";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/student/announcements")({
  head: () => portalHead("Announcements"),
  component: StudentAnnouncements,
});

function StudentAnnouncements() {
  const { announcements, studentId } = useStudent();
  const mark = (ids: string[]) => updateDB((d) => { for (const a of d.announcements) if (ids.includes(a.id) && !a.readBy.includes(studentId)) a.readBy.push(studentId); });
  const unread = announcements.filter((a) => !a.readBy.includes(studentId));
  return (
    <div>
      <PageHeader title="Announcements" text="Notices from R²S Careers.">
        {unread.length > 0 ? <Button variant="outline" onClick={() => mark(unread.map((a) => a.id))}>Mark all as read</Button> : null}
      </PageHeader>
      {announcements.length === 0 ? <EmptyState title="No announcements" text="New notices appear here." /> : (
        <ul className="space-y-3">
          {announcements.map((a) => {
            const read = a.readBy.includes(studentId);
            return (
              <li key={a.id} className={`rounded-xl border bg-card p-4 shadow-card ${read ? "" : "border-l-4 border-l-brand"}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="font-semibold text-foreground">{a.title}</h2>
                  <span className="text-xs text-muted-foreground">{formatDate(a.publishDate)}</span>
                </div>
                <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{a.description}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {a.attachment ? <FileLink file={a.attachment} /> : null}
                  {read ? <span className="inline-flex items-center gap-1 text-xs text-success"><Check className="size-3.5" /> Read</span> : <Button size="sm" variant="outline" onClick={() => mark([a.id])}>Mark as read</Button>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
