import { LayoutDashboard, ScanFace } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type NavigationItem = {
  label: string;
  icon?: LucideIcon;
  href?: string;
  children?: NavigationItem[];
};

export const navigationSections: { label: string; items: NavigationItem[] }[] = [
  {
    label: "Workspace",
    items: [{ label: "Visão geral", icon: LayoutDashboard, href: "/" }],
  },
  {
    label: "Laboratório",
    items: [{ label: "Face Privacy", icon: ScanFace, href: "/laboratory/face-privacy" }],
  },
];
