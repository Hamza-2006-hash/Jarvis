/** Un rapport écrit par JARVIS (Claude) : rapport du matin, bilan, alerte ou note. */
export interface Briefing {
  id: string;
  kind: "morning" | "weekly" | "alert" | "note";
  title: string;
  body: string;
  author: string;
  created_at: Date;
}

export const BRIEFING_KIND_LABELS: Record<Briefing["kind"], string> = {
  morning: "Rapport du matin",
  weekly: "Bilan de la semaine",
  alert: "Alerte",
  note: "Note",
};
