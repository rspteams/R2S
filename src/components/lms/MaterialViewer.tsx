import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Material } from "@/lib/lms/types";
import { youtubeEmbed } from "./student";

export function MaterialViewer({ material, onClose }: { material: Material | null; onClose: () => void }) {
  const data = material?.file?.data ?? "";
  const embed = material ? youtubeEmbed(material.link) : null;
  return (
    <Dialog open={material !== null} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>{material?.title}</DialogTitle>
          <DialogDescription>{material?.description || material?.type}</DialogDescription>
        </DialogHeader>
        {data.startsWith("data:application/pdf") ? <iframe title={material?.title ?? "Document"} src={data} className="h-[70vh] w-full rounded-md border" />
          : data.startsWith("data:image/") ? <img src={data} alt={material?.title ?? ""} className="max-h-[70vh] w-full rounded-md object-contain" />
          : data.startsWith("data:video/") ? <video src={data} controls className="max-h-[70vh] w-full rounded-md" />
          : embed ? <iframe title={material?.title ?? "Video"} src={embed} allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen className="aspect-video w-full rounded-md border" />
          : <p className="text-sm text-muted-foreground">This file cannot be previewed. Please download it instead.</p>}
      </DialogContent>
    </Dialog>
  );
}
