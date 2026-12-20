import { BarChart3, Briefcase, Code2, Cpu, Languages, Palette } from "lucide-react";
import type { Category } from "@/lib/site";

const ICONS = { languages: Languages, code: Code2, chart: BarChart3, cpu: Cpu, briefcase: Briefcase, palette: Palette };

export function CategoryIcon({ icon, className }: { icon: Category["icon"]; className?: string }) {
  const Icon = ICONS[icon];
  return <Icon className={className} />;
}
