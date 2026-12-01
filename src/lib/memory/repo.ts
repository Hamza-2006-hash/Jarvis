import "server-only";
import { sql } from "@/lib/db/client";
import { logAction, type Actor } from "@/lib/audit/log";
import {
  type FactCategory,
  type FactStatus,
  type MemoryFact,
  type SourceType,
  FACT_CATEGORIES,
  FACT_STATUSES,
} from "./types";

export * from "./types";

const COLUMNS = () =>
  sql()`id, content, category, project, status, source, source_type, version, created_at, updated_at`;

export interface NewFact {
  content: string;
  category: FactCategory;
  project?: string | null;
  status: FactStatus;
  source: string;
  sourceType: SourceType;
}

function assertCategory(c: string): asserts c is FactCategory {
  if (!FACT_CATEGORIES.includes(c as FactCategory)) throw new Error(`Catégorie inconnue : ${c}`);
}
function assertStatus(s: string): asserts s is FactStatus {
  if (!FACT_STATUSES.includes(s as FactStatus)) throw new Error(`Statut inconnu : ${s}`);
}

function normalizeProject(p: string | null | undefined): string | null {
  const v = p?.trim().toLowerCase();
  return v ? v : null;
}

/** Enregistre un nouveau fait et sa première version dans l'historique. */
export async function createFact(input: NewFact, actor: Actor): Promise<MemoryFact> {
  assertCategory(input.category);
  assertStatus(input.status);
  const content = input.content.trim();
  if (!content) throw new Error("Un fait ne peut pas être vide.");
  const project = normalizeProject(input.project);

  const fact = await sql().begin(async (tx) => {
    const [row] = await tx<MemoryFact[]>`
      insert into memory_facts (content, category, project, status, source, source_type)
      values (${content}, ${input.category}, ${project}, ${input.status}, ${input.source}, ${input.sourceType})
      returning ${COLUMNS()}`;
    await tx`
      insert into memory_fact_versions (fact_id, version, content, category, project, status, source, changed_by, change_reason)
      values (${row.id}, 1, ${row.content}, ${row.category}, ${row.project}, ${row.status}, ${row.source}, ${actor}, 'création')`;
    return row;
  });
  await logAction({ actor, action: "memory.create", target: fact.id, details: { category: fact.category, status: fact.status } });
  return fact;
}

export interface FactPatch {
  content?: string;
  category?: FactCategory;
  project?: string | null;
  status?: FactStatus;
  source?: string;
}

/** Corrige un fait. L'ancienne version reste consultable dans l'historique. */
export async function updateFact(
  id: string,
  patch: FactPatch,
  actor: Actor,
  reason: string,
): Promise<MemoryFact | null> {
  if (patch.category) assertCategory(patch.category);
  if (patch.status) assertStatus(patch.status);
  if (patch.content !== undefined && !patch.content.trim()) throw new Error("Un fait ne peut pas être vide.");

  const fact = await sql().begin(async (tx) => {
    const [current] = await tx<MemoryFact[]>`select ${COLUMNS()} from memory_facts where id = ${id} for update`;
    if (!current) return null;
    const next = {
      content: patch.content?.trim() ?? current.content,
      category: patch.category ?? current.category,
      project: patch.project !== undefined ? normalizeProject(patch.project) : current.project,
      status: patch.status ?? current.status,
      source: patch.source ?? current.source,
    };
    const [row] = await tx<MemoryFact[]>`
      update memory_facts set
        content = ${next.content}, category = ${next.category}, project = ${next.project},
        status = ${next.status}, source = ${next.source},
        version = version + 1, updated_at = now()
      where id = ${id}
      returning ${COLUMNS()}`;
    await tx`
      insert into memory_fact_versions (fact_id, version, content, category, project, status, source, changed_by, change_reason)
      values (${row.id}, ${row.version}, ${row.content}, ${row.category}, ${row.project}, ${row.status}, ${row.source}, ${actor}, ${reason})`;
    return row;
  });
  if (fact) {
    await logAction({ actor, action: "memory.update", target: id, details: { reason, version: fact.version } });
  }
  return fact;
}

/**
 * Supprime définitivement un fait et tout son historique (droit à l'oubli).
 * Le journal garde seulement la trace qu'une suppression a eu lieu, sans le contenu.
 */
export async function deleteFact(id: string, actor: Actor, reason: string): Promise<boolean> {
  const rows = await sql()`delete from memory_facts where id = ${id} returning id`;
  const deleted = rows.length > 0;
  await logAction({
    actor,
    action: "memory.delete",
    target: id,
    details: { reason },
    outcome: deleted ? "success" : "failure",
  });
  return deleted;
}

export async function getFact(id: string): Promise<MemoryFact | null> {
  const [row] = await sql()<MemoryFact[]>`select ${COLUMNS()} from memory_facts where id = ${id}`;
  return row ?? null;
}

export interface FactVersion {
  version: number;
  content: string;
  category: string;
  project: string | null;
  status: string;
  source: string;
  changed_by: string;
  change_reason: string | null;
  changed_at: Date;
}

export async function factHistory(id: string): Promise<FactVersion[]> {
  return sql()<FactVersion[]>`
    select version, content, category, project, status, source, changed_by, change_reason, changed_at
    from memory_fact_versions where fact_id = ${id} order by version desc`;
}

export interface SearchOptions {
  query?: string;
  category?: FactCategory;
  project?: string;
  status?: FactStatus;
  includeObsolete?: boolean;
  limit?: number;
}

/**
 * Recherche dans la mémoire : par mots (recherche plein texte en français),
 * avec repli sur une recherche « contient » pour les noms propres et les chiffres.
 */
export async function searchFacts(opts: SearchOptions = {}): Promise<MemoryFact[]> {
  const limit = Math.min(Math.max(opts.limit ?? 20, 1), 100);
  const q = opts.query?.trim() || null;
  const project = normalizeProject(opts.project);
  const category = opts.category ?? null;
  const status = opts.status ?? null;
  const hideObsolete = !opts.status && !opts.includeObsolete;
  const like = q ? `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%` : null;

  return sql()<MemoryFact[]>`
    select ${COLUMNS()} from memory_facts
    where (${category}::text is null or category = ${category})
      and (${project}::text is null or project = ${project})
      and (${status}::text is null or status = ${status})
      and (not ${hideObsolete} or status <> 'obsolete')
      and (${q}::text is null
           or search @@ websearch_to_tsquery('french', ${q})
           or content ilike ${like}
           or project ilike ${like})
    order by case when ${q}::text is null then 0
                  else ts_rank(search, websearch_to_tsquery('french', coalesce(${q}, ''))) end desc,
             (status = 'confirmed') desc, updated_at desc
    limit ${limit}`;
}

/** Les faits « socle » toujours connus de JARVIS : identité, préférences, objectifs confirmés. */
export async function coreFacts(limit = 40): Promise<MemoryFact[]> {
  return sql()<MemoryFact[]>`
    select ${COLUMNS()} from memory_facts
    where status = 'confirmed' and category in ('identity', 'preference', 'goal', 'relationship')
    order by updated_at desc limit ${limit}`;
}

export interface MemoryStats {
  total: number;
  confirmed: number;
  hypothesis: number;
  obsolete: number;
}

export async function memoryStats(): Promise<MemoryStats> {
  const [row] = await sql()<MemoryStats[]>`
    select count(*)::int as total,
           count(*) filter (where status = 'confirmed')::int as confirmed,
           count(*) filter (where status = 'hypothesis')::int as hypothesis,
           count(*) filter (where status = 'obsolete')::int as obsolete
    from memory_facts`;
  return row;
}
