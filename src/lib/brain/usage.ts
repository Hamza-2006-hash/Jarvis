import "server-only";
import { sql } from "@/lib/db/client";
import { logAction } from "@/lib/audit/log";
import { ownerTimeZone } from "@/lib/config";

/**
 * Plafond de dépense mensuel de JARVIS (en dollars), réglable avec JARVIS_MONTHLY_BUDGET_USD.
 * Une fois atteint, JARVIS arrête de répondre jusqu'au mois suivant.
 * C'est une sécurité en plus de la limite que vous fixez dans la console Anthropic.
 */
export function monthlyBudgetUsd(): number {
  const v = Number(process.env.JARVIS_MONTHLY_BUDGET_USD);
  return Number.isFinite(v) && v > 0 ? v : 10;
}

/** Ce que JARVIS a dépensé depuis le début du mois (dans le fuseau de Hamza). */
export async function spentThisMonthUsd(): Promise<number> {
  const tz = ownerTimeZone();
  const [row] = await sql()<{ total: string | null }[]>`
    select coalesce(sum((details->>'cost_usd')::numeric), 0) as total
    from action_log
    where action = 'ai.usage'
      and at >= (date_trunc('month', now() at time zone ${tz}) at time zone ${tz})`;
  return Number(row?.total ?? 0);
}

/** Inscrit le coût d'une réponse dans le journal (c'est lui qui sert au calcul du plafond). */
export async function recordUsage(details: {
  model: string;
  costUsd: number;
  inputTokens: number;
  outputTokens: number;
}): Promise<void> {
  await logAction({
    actor: "system",
    action: "ai.usage",
    details: {
      model: details.model,
      cost_usd: Number(details.costUsd.toFixed(6)),
      input_tokens: details.inputTokens,
      output_tokens: details.outputTokens,
    },
  });
}
