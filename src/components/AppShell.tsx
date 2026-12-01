"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { NAV_ITEMS } from "./nav";
import { Icon } from "./Icon";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}

/** Cadre commun : navigation latérale sur ordinateur, barre du bas sur mobile. */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [moreOpen, setMoreOpen] = useState(false);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  return (
    <div className="relative z-10 flex min-h-dvh">
      {/* Navigation ordinateur */}
      <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r border-line bg-bg/60 px-3 py-5 backdrop-blur-xl md:flex">
        <Link href="/" className="mb-8 flex items-center gap-3 px-2">
          <span className="relative h-8 w-8">
            <span className="absolute inset-0 rounded-full border border-cyan/60" />
            <span className="absolute inset-[9px] rounded-full bg-cyan shadow-[0_0_14px_var(--cyan)]" />
          </span>
          <span className="font-display text-lg tracking-[0.35em] text-text">JARVIS</span>
        </Link>
        <nav className="flex flex-1 flex-col gap-0.5" aria-label="Navigation principale">
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                  active
                    ? "bg-cyan/10 text-text shadow-[inset_2px_0_0_var(--cyan)]"
                    : "text-muted hover:bg-white/[0.03] hover:text-text"
                }`}
              >
                <Icon name={item.icon} className={active ? "text-cyan" : "text-dim group-hover:text-muted"} />
                <span className="font-display tracking-wider uppercase text-[0.78rem]">{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <button onClick={logout} className="btn btn-ghost mt-4 justify-start text-muted">
          <Icon name="logout" /> Déconnexion
        </button>
      </aside>

      <main className="min-w-0 flex-1 pb-24 md:pb-0">{children}</main>

      {/* Navigation mobile */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/85 backdrop-blur-xl md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        aria-label="Navigation mobile"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.filter((i) => i.mobile).map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-1 py-2.5 text-[0.62rem] uppercase tracking-wider ${
                  active ? "text-cyan" : "text-muted"
                }`}
              >
                <Icon name={item.icon} size={20} />
                {item.label}
              </Link>
            );
          })}
          <button
            onClick={() => setMoreOpen(true)}
            className="flex flex-col items-center gap-1 py-2.5 text-[0.62rem] uppercase tracking-wider text-muted"
          >
            <Icon name="menu" size={20} />
            Plus
          </button>
        </div>
      </nav>

      {moreOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm md:hidden" onClick={() => setMoreOpen(false)}>
          <div
            className="panel absolute inset-x-3 bottom-3 p-3"
            style={{ marginBottom: "env(safe-area-inset-bottom)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="grid grid-cols-3 gap-2">
              {NAV_ITEMS.filter((i) => !i.mobile).map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMoreOpen(false)}
                  className="flex flex-col items-center gap-1.5 rounded-lg border border-line py-3 text-[0.68rem] uppercase tracking-wider text-muted"
                >
                  <Icon name={item.icon} size={20} className="text-cyan" />
                  {item.label}
                </Link>
              ))}
              <button
                onClick={logout}
                className="flex flex-col items-center gap-1.5 rounded-lg border border-line py-3 text-[0.68rem] uppercase tracking-wider text-muted"
              >
                <Icon name="logout" size={20} />
                Sortir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
