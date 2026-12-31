import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  ListTodo,
  FolderKanban,
  Radar,
  Plug,
  LibraryBig,
  BookOpen,
  Activity,
  Bot,
  Settings,
  Sparkles,
  MessageSquareText,
  BotMessageSquare,
  Lightbulb,
  FileText,
  Link2,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Visão Geral", icon: LayoutDashboard },
  { href: "/tarefas", label: "Tarefas", icon: ListTodo },
  { href: "/projetos", label: "Projetos", icon: FolderKanban },
  { href: "/monitor", label: "Monitor", icon: Radar },
  { href: "/integracoes", label: "Integrações", icon: Plug },
  { href: "/atividade", label: "Atividade", icon: Activity },
  { href: "/hermes", label: "Hermes", icon: Bot },
];

/** Shown in a private space only while old items remain there. */
export const LEFTOVER_NAV_ITEMS: NavItem[] = [
  { href: "/biblioteca", label: "Biblioteca", icon: LibraryBig },
  { href: "/conhecimento", label: "Conhecimento", icon: BookOpen },
];

/** The shared Central: no Tarefas, Projetos, Monitor, Integrações or Hermes. */
export const CENTRAL_NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Visão Geral", icon: LayoutDashboard },
  { href: "/skills", label: "Skills", icon: Sparkles },
  { href: "/prompts", label: "Prompts", icon: MessageSquareText },
  { href: "/biblioteca", label: "Biblioteca", icon: LibraryBig },
  { href: "/agentes", label: "Agentes de IA", icon: BotMessageSquare },
  { href: "/solucoes", label: "Soluções", icon: Lightbulb },
  { href: "/templates", label: "Templates", icon: FileText },
  { href: "/links", label: "Links úteis", icon: Link2 },
  { href: "/conhecimento", label: "Conhecimento", icon: BookOpen },
  { href: "/atividade", label: "Atividade", icon: Activity },
];

export const SETTINGS_ITEM: NavItem = {
  href: "/configuracoes",
  label: "Configurações",
  icon: Settings,
};

export function pageTitleFor(pathname: string): string {
  if (pathname === "/") return "Visão Geral";
  const all = [...NAV_ITEMS, ...CENTRAL_NAV_ITEMS, SETTINGS_ITEM];
  const match = all.find(
    (item) => item.href !== "/" && pathname.startsWith(item.href),
  );
  return match?.label ?? "Plataforma";
}
