/** Types partagés entre le serveur et l'interface pour la mémoire. */

export const FACT_CATEGORIES = [
  "identity",
  "business",
  "finance",
  "personal",
  "project",
  "preference",
  "goal",
  "relationship",
  "other",
] as const;
export type FactCategory = (typeof FACT_CATEGORIES)[number];

export const FACT_STATUSES = ["confirmed", "hypothesis", "obsolete"] as const;
export type FactStatus = (typeof FACT_STATUSES)[number];

export type SourceType = "user" | "jarvis" | "agent" | "connector" | "import";

export const CATEGORY_LABELS: Record<FactCategory, string> = {
  identity: "Identité",
  business: "Professionnel",
  finance: "Financier",
  personal: "Personnel",
  project: "Projet",
  preference: "Préférence",
  goal: "Objectif",
  relationship: "Relation",
  other: "Autre",
};

export const STATUS_LABELS: Record<FactStatus, string> = {
  confirmed: "Confirmé",
  hypothesis: "Hypothèse",
  obsolete: "Obsolète",
};

export interface MemoryFact {
  id: string;
  content: string;
  category: FactCategory;
  project: string | null;
  status: FactStatus;
  source: string;
  source_type: SourceType;
  version: number;
  created_at: Date;
  updated_at: Date;
}
