"use client";

import { useState, type FormEvent } from "react";
import { CoreOrb } from "@/components/CoreOrb";

/**
 * Première configuration de JARVIS, sans rien installer sur votre ordinateur :
 * vous choisissez votre mot de passe, JARVIS calcule son empreinte et un secret de session,
 * et vous les collez dans les réglages de Vercel. Rien n'est enregistré ni envoyé ailleurs.
 */
export default function SetupPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ passwordHash: string; sessionSecret: string } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 12) return setError("Au moins 12 caractères, s'il vous plaît.");
    if (password !== confirm) return setError("Les deux mots de passe ne sont pas identiques.");
    setBusy(true);
    const res = await fetch("/api/auth/setup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error ?? "Impossible de préparer la configuration.");
    setPassword("");
    setConfirm("");
    setResult(data);
  }

  async function copy(name: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(name);
    } catch {
      setCopied(null);
    }
  }

  return (
    <main className="relative z-10 flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <CoreOrb state={busy ? "thinking" : "idle"} size={160} />
      <h1 className="mt-2 font-display text-2xl tracking-[0.4em] text-text">JARVIS</h1>

      {!result ? (
        <form onSubmit={submit} className="panel panel-glow mt-8 w-full max-w-md space-y-3 p-5">
          <h2 className="label">Première configuration</h2>
          <p className="text-sm text-muted">
            Choisissez le mot de passe qui protégera JARVIS (au moins 12 caractères). Il n&apos;est enregistré nulle part :
            JARVIS en calcule seulement une empreinte.
          </p>
          <input
            type="password"
            autoComplete="new-password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Nouveau mot de passe"
            required
          />
          <input
            type="password"
            autoComplete="new-password"
            className="input"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Confirmer le mot de passe"
            required
          />
          {error && <p className="text-sm text-bad">{error}</p>}
          <button className="btn btn-primary w-full justify-center" disabled={busy || !password || !confirm}>
            {busy ? "Calcul…" : "Préparer"}
          </button>
        </form>
      ) : (
        <div className="panel panel-glow mt-8 w-full max-w-xl space-y-4 p-5">
          <h2 className="label">Il reste à coller ces deux valeurs dans Vercel</h2>
          <p className="text-sm text-muted">
            Dans Vercel : votre projet, puis <em>Settings &gt; Environment Variables</em>. Ajoutez ces deux variables, puis
            <em> Deployments &gt; ⋯ &gt; Redeploy</em>. Ne les envoyez à personne, ni dans une conversation.
          </p>
          {[
            ["JARVIS_PASSWORD_HASH", result.passwordHash],
            ["JARVIS_SESSION_SECRET", result.sessionSecret],
          ].map(([name, value]) => (
            <div key={name}>
              <div className="flex items-center justify-between gap-2">
                <span className="num text-sm text-text">{name}</span>
                <button type="button" className="btn btn-ghost text-xs" onClick={() => copy(name, value)}>
                  {copied === name ? "Copié" : "Copier"}
                </button>
              </div>
              <div className="num mt-1 break-all rounded-lg border border-line bg-black/30 p-2 text-xs text-muted">{value}</div>
            </div>
          ))}
          <p className="text-xs text-dim">
            Une fois redéployé, cette page se désactive et vous vous connectez avec votre mot de passe.
          </p>
        </div>
      )}
    </main>
  );
}
