/** Les 11 sections de JARVIS, dans l'ordre du cahier des charges. */
export interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  /** Visible dans la barre du bas sur mobile. */
  mobile?: boolean;
}

export type IconName =
  | "home"
  | "core"
  | "briefcase"
  | "silk"
  | "wallet"
  | "check"
  | "mail"
  | "calendar"
  | "team"
  | "memory"
  | "settings";

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home", icon: "home", mobile: true },
  { href: "/jarvis", label: "Jarvis", icon: "core", mobile: true },
  { href: "/business", label: "Business", icon: "briefcase" },
  { href: "/celyne", label: "Célyne", icon: "silk", mobile: true },
  { href: "/finance", label: "Finance", icon: "wallet" },
  { href: "/tasks", label: "Tasks", icon: "check", mobile: true },
  { href: "/emails", label: "Emails", icon: "mail" },
  { href: "/calendar", label: "Calendar", icon: "calendar" },
  { href: "/agents", label: "Agents", icon: "team" },
  { href: "/memory", label: "Memory", icon: "memory" },
  { href: "/settings", label: "Settings", icon: "settings" },
];
