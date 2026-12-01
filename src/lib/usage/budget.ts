import "server-only";
import { sql } from "@/lib/db/client";
import { costUsd, type TokenUsage } from "@/lib/ai/models";

/** Budget mensuel IA, en dollars (validé par Hamza : environ 60 $ sur les 100 $ du projet). */
export function monthlyBudgetUsd(): number {
  const raw = Number(process.env.JARVIS_MONTHLY_AI_BUDGET_USD);
  return Number.isFinite(raw) && raw > 0 ? raw : 60;
}

export async function recordUsage(model: string, purpose: string, usage: TokenUsage): Promise<number> {
  const cost = costUsd(model, usage);
  try {
    await sql()`
      insert into ai_usage (model, purpose, input_tokens, output_tokens, cache_read_tokens, cache_write_tokens, cost_usd)
      values (${model}, ${purpose}, ${usage.input}, ${usage.output}, ${usage.cacheRead}, ${usage.cacheWrite}, ${cost})`;
  } catch (err) {
    console.error("[budget] impossible d'enregistrer la consommation", err);
  }
  return cost;
}

export interface BudgetStatus {
  spentUsd: number;
  budgetUsd: number;
  ratio: number;
  exhausted: boolean;
}

/** Dépenses IA du mois en cours (mois calendaire, fuseau de Hamza). */
export async function budgetStatus(timeZone: string): Promise<BudgetStatus> {
  const [row] = await sql()<{ spent: string }[]>`
    select coalesce(sum(cost_usd), 0) as spent from ai_usage
    where date_trunc('month', at at time zone ${timeZone}) = date_trunc('month', now() at time zone ${timeZone})`;
  const spentUsd = Number(row.spent);
  const budgetUsd = monthlyBudgetUsd();
  return { spentUsd, budgetUsd, ratio: spentUsd / budgetUsd, exhausted: spentUsd >= budgetUsd };
}
