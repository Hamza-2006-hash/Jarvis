import type { ReactNode } from "react";

export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <div className="label mb-1">{eyebrow}</div>
        <h1 className="font-display text-2xl tracking-wide text-text md:text-3xl">{title}</h1>
      </div>
      {children}
    </header>
  );
}

export function Page({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return <div className={`mx-auto w-full px-4 py-6 md:px-8 md:py-8 ${wide ? "max-w-7xl" : "max-w-5xl"}`}>{children}</div>;
}
