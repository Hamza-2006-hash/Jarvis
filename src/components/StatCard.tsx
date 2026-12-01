import Link from "next/link";
import type { ReactNode } from "react";

/** Indicateur discret affiché autour du noyau. */
export function StatCard({
  label,
  value,
  detail,
  href,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  href?: string;
  tone?: "default" | "good" | "warn" | "bad" | "muted";
}) {
  const color = {
    default: "text-text",
    good: "text-good",
    warn: "text-warn",
    bad: "text-bad",
    muted: "text-muted",
  }[tone];
  const body = (
    <div className="panel h-full p-4 transition hover:border-line-strong">
      <div className="label">{label}</div>
      <div className={`num mt-2 text-2xl ${color}`}>{value}</div>
      {detail && <div className="mt-1 text-xs text-muted">{detail}</div>}
    </div>
  );
  return href ? (
    <Link href={href} className="block h-full">
      {body}
    </Link>
  ) : (
    body
  );
}
