"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CoreOrb } from "@/components/CoreOrb";

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      router.replace("/");
      router.refresh();
      return;
    }
    setError((await res.json().catch(() => ({}))).error ?? "Connexion impossible.");
    setBusy(false);
  }

  return (
    <main className="relative z-10 flex min-h-dvh flex-col items-center justify-center px-4">
      <CoreOrb state={busy ? "thinking" : "idle"} size={200} />
      <h1 className="mt-2 font-display text-2xl tracking-[0.4em] text-text">JARVIS</h1>
      <form onSubmit={submit} className="panel panel-glow mt-8 w-full max-w-sm space-y-3 p-5">
        <label htmlFor="password" className="label block">Identification</label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          className="input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Mot de passe"
          autoFocus
          required
        />
        {error && <p className="text-sm text-bad">{error}</p>}
        <button className="btn btn-primary w-full justify-center" disabled={busy || !password}>
          {busy ? "Vérification…" : "Entrer"}
        </button>
      </form>
    </main>
  );
}
