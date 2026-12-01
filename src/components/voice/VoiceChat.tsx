"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CoreOrb, type OrbState } from "../CoreOrb";

/* ------------------------------------------------------------------------- */
/* Reconnaissance vocale du navigateur (gratuite). Types minimaux, car        */
/* TypeScript ne les fournit pas encore.                                      */
/* ------------------------------------------------------------------------- */
interface RecognitionResult {
  isFinal: boolean;
  0: { transcript: string };
}
interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<RecognitionResult>;
}
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionCtor = new () => Recognition;

function getRecognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/* ------------------------------------------------------------------------- */
/* Voix de synthèse : on préfère une voix française masculine et posée.      */
/* ------------------------------------------------------------------------- */
const MALE_HINTS = ["thomas", "henri", "paul", "nicolas", "mathieu", "antoine", "guillaume", "remy", "rémi", "jacques", "claude", "daniel", "male", "homme"];
const VOICE_KEY = "jarvis.voice";
const HANDS_FREE_KEY = "jarvis.handsFree";

function pickVoice(voices: SpeechSynthesisVoice[], saved: string | null): SpeechSynthesisVoice | null {
  const fr = voices.filter((v) => v.lang.toLowerCase().startsWith("fr"));
  if (saved) {
    const s = fr.find((v) => v.voiceURI === saved);
    if (s) return s;
  }
  for (const hint of MALE_HINTS) {
    const v = fr.find((x) => x.name.toLowerCase().includes(hint));
    if (v) return v;
  }
  return fr.find((v) => v.lang.toLowerCase() === "fr-fr") ?? fr[0] ?? null;
}

function readPref(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function writePref(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* stockage indisponible : tant pis, le réglage ne sera pas retenu */
  }
}

/** Coupe en phrases : Chrome arrête parfois de lire les textes longs d'un seul bloc. */
function sentences(text: string): string[] {
  return (text.match(/[^.!?…]+[.!?…]*\s*/g) ?? [text]).map((s) => s.trim()).filter(Boolean);
}

interface Turn {
  role: "user" | "assistant";
  content: string;
}

const noopSubscribe = () => () => {};

/**
 * Parler à JARVIS à la voix, directement dans l'application.
 * Le micro et la voix sont ceux du navigateur (gratuits) ; seul le « cerveau » passe par l'API Claude.
 */
export function VoiceChat({ greeting }: { greeting?: string }) {
  // Le micro et la voix n'existent que dans le navigateur : on attend d'y être avant d'afficher.
  const inBrowser = useSyncExternalStore(noopSubscribe, () => true, () => false);
  if (!inBrowser) {
    return (
      <div className="flex flex-col items-center">
        <CoreOrb state="idle" size={200} />
      </div>
    );
  }
  return <VoiceChatClient greeting={greeting} />;
}

function VoiceChatClient({ greeting }: { greeting?: string }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [state, setState] = useState<OrbState>("idle");
  const [interim, setInterim] = useState("");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [spend, setSpend] = useState<{ spent: number; budget: number } | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceUri, setVoiceUri] = useState<string | null>(null);
  const [handsFree, setHandsFree] = useState(() => readPref(HANDS_FREE_KEY) === "1");
  const canListen = getRecognitionCtor() !== null;
  const canSpeak = "speechSynthesis" in window;

  const recognitionRef = useRef<Recognition | null>(null);
  const turnsRef = useRef<Turn[]>([]);
  const handsFreeRef = useRef(false);
  const speakingIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const voiceUriRef = useRef<string | null>(null);
  const listenRef = useRef<() => void>(() => {});
  const sendRef = useRef<(text: string) => Promise<void>>(async () => {});

  useEffect(() => {
    turnsRef.current = turns;
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [turns, interim]);
  useEffect(() => {
    handsFreeRef.current = handsFree;
  }, [handsFree]);
  useEffect(() => {
    voiceUriRef.current = voiceUri;
  }, [voiceUri]);

  // Capacités du navigateur et voix disponibles.
  useEffect(() => {
    const synth = window.speechSynthesis as SpeechSynthesis | undefined;
    if (!synth) return;
    const load = () => {
      const list = synth.getVoices();
      setVoices(list.filter((v) => v.lang.toLowerCase().startsWith("fr")));
      setVoiceUri((current) => current ?? pickVoice(list, readPref(VOICE_KEY))?.voiceURI ?? null);
    };
    // Certaines voix arrivent plus tard (Chrome) : on les charge dès qu'elles sont prêtes.
    const timer = window.setTimeout(load, 0);
    synth.addEventListener("voiceschanged", load);
    return () => {
      window.clearTimeout(timer);
      synth.removeEventListener("voiceschanged", load);
      synth.cancel();
      recognitionRef.current?.abort();
      abortRef.current?.abort();
    };
  }, []);

  const stopSpeaking = useCallback(() => {
    speakingIdRef.current++;
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
  }, []);

  const listen = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;
    setError(null);
    stopSpeaking();
    recognitionRef.current?.abort();

    const rec = new Ctor();
    rec.lang = "fr-FR";
    rec.interimResults = true;
    rec.continuous = false;
    let finalText = "";
    rec.onresult = (e) => {
      let partial = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else partial += r[0].transcript;
      }
      setInterim((finalText + " " + partial).trim());
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        setError("Le micro est bloqué. Autorisez le micro pour ce site dans les réglages du navigateur.");
      } else if (e.error !== "no-speech" && e.error !== "aborted") {
        setError("Je n'ai pas bien entendu. Réessayez.");
      }
    };
    rec.onend = () => {
      recognitionRef.current = null;
      setInterim("");
      const text = finalText.trim();
      if (text) void sendRef.current(text);
      else setState((s) => (s === "listening" ? "idle" : s));
    };
    recognitionRef.current = rec;
    setState("listening");
    try {
      rec.start();
    } catch {
      setState("idle");
    }
  }, [stopSpeaking]);

  const speak = useCallback(
    (text: string) => {
      const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
      if (!synth) {
        setState("idle");
        return;
      }
      synth.cancel();
      const id = ++speakingIdRef.current;
      const voice = synth.getVoices().find((v) => v.voiceURI === voiceUriRef.current) ?? null;
      const parts = sentences(text);
      setState("speaking");
      parts.forEach((part, i) => {
        const u = new SpeechSynthesisUtterance(part);
        u.lang = voice?.lang ?? "fr-FR";
        if (voice) u.voice = voice;
        u.rate = 1.02;
        u.pitch = 0.9;
        if (i === parts.length - 1) {
          u.onend = () => {
            if (speakingIdRef.current !== id) return; // interrompu entre-temps
            setState("idle");
            if (handsFreeRef.current && getRecognitionCtor()) listenRef.current();
          };
        }
        u.onerror = () => {
          if (speakingIdRef.current === id) setState("idle");
        };
        synth.speak(u);
      });
    },
    [],
  );

  const send = useCallback(
    async (text: string) => {
      const next: Turn[] = [...turnsRef.current, { role: "user", content: text }];
      turnsRef.current = next;
      setTurns(next);
      setState("thinking");
      setError(null);
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: next }),
          signal: ctrl.signal,
        });
        const data = await res.json().catch(() => ({}));
        if (typeof data.spentUsd === "number" && typeof data.budgetUsd === "number") {
          setSpend({ spent: data.spentUsd, budget: data.budgetUsd });
        }
        const reply: string | undefined = res.ok ? data.reply : data.message;
        if (!reply) throw new Error(data.error || "Réponse vide");
        const withReply: Turn[] = [...next, { role: "assistant", content: reply }];
        // Un message d'erreur (pas de clé, plafond atteint) ne fait pas partie de la conversation.
        if (res.ok) {
          turnsRef.current = withReply;
          setTurns(withReply);
        } else {
          setError(reply);
        }
        speak(reply);
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setError("JARVIS ne répond pas pour le moment. Vérifiez la connexion et réessayez.");
        setState("idle");
      }
    },
    [speak],
  );

  useEffect(() => {
    listenRef.current = listen;
    sendRef.current = send;
  }, [listen, send]);

  // Clic sur le micro : écouter, ou interrompre JARVIS et écouter tout de suite.
  const onMic = () => {
    if (state === "listening") {
      recognitionRef.current?.stop();
      return;
    }
    // Sur iPhone, la voix doit être « débloquée » par un geste de l'utilisateur.
    try {
      window.speechSynthesis?.speak(new SpeechSynthesisUtterance(""));
    } catch {
      /* rien */
    }
    listen();
  };

  const onStop = () => {
    stopSpeaking();
    abortRef.current?.abort();
    recognitionRef.current?.abort();
    setInterim("");
    setState("idle");
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || state === "thinking") return;
    setDraft("");
    try {
      window.speechSynthesis?.speak(new SpeechSynthesisUtterance(""));
    } catch {
      /* rien */
    }
    void send(text);
  };

  const status =
    state === "listening"
      ? "Je vous écoute…"
      : state === "thinking"
        ? "Je réfléchis…"
        : state === "speaking"
          ? "Je réponds… (touchez le micro pour m'interrompre)"
          : canListen
            ? "Touchez le micro et parlez."
            : "Écrivez votre message ci-dessous.";

  return (
    <div className="flex flex-col items-center">
      <CoreOrb state={state} size={200} />
      {greeting && turns.length === 0 && <p className="mt-2 text-center text-muted">{greeting}</p>}
      <p className="mt-2 text-center text-sm text-cyan/80" aria-live="polite">
        {status}
      </p>

      <div className="mt-4 flex items-center gap-3">
        {canListen && (
          <button
            type="button"
            onClick={onMic}
            disabled={state === "thinking"}
            className={`btn btn-primary h-16 w-16 justify-center ${state === "listening" ? "animate-pulse" : ""}`}
            style={{ borderRadius: 9999 }}
            aria-label={state === "listening" ? "Arrêter d'écouter" : "Parler à JARVIS"}
          >
            <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <rect x="9" y="3" width="6" height="12" rx="3" />
              <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
            </svg>
          </button>
        )}
        {state !== "idle" && (
          <button type="button" onClick={onStop} className="btn">
            Stop
          </button>
        )}
      </div>

      {!canListen && (
        <p className="mt-3 max-w-md text-center text-xs text-dim">
          Ce navigateur ne sait pas écouter la voix. Utilisez Chrome, Edge ou Safari pour parler à JARVIS ; ici, vous pouvez lui écrire.
        </p>
      )}
      {error && <p className="mt-3 max-w-md text-center text-sm text-amber-300">{error}</p>}

      <div className="mt-6 w-full max-w-2xl space-y-3">
        {turns.map((t, i) => (
          <div
            key={i}
            className={`panel max-w-[85%] p-3 text-sm ${t.role === "user" ? "ml-auto text-text/90" : "mr-auto text-text"}`}
          >
            <span className="label mb-1 block">{t.role === "user" ? "Vous" : "JARVIS"}</span>
            {t.content}
          </div>
        ))}
        {interim && <div className="panel ml-auto max-w-[85%] p-3 text-sm italic text-muted">{interim}</div>}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={onSubmit} className="mt-4 flex w-full max-w-2xl gap-2">
        <input
          className="input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ou écrivez à JARVIS…"
          maxLength={2000}
        />
        <button type="submit" className="btn" disabled={!draft.trim() || state === "thinking"}>
          Envoyer
        </button>
      </form>

      <div className="mt-4 flex w-full max-w-2xl flex-wrap items-center justify-between gap-3 text-xs text-dim">
        {canSpeak && voices.length > 0 ? (
          <label className="flex items-center gap-2">
            Voix
            <select
              className="input !w-auto !py-1 text-xs"
              value={voiceUri ?? ""}
              onChange={(e) => {
                setVoiceUri(e.target.value);
                writePref(VOICE_KEY, e.target.value);
              }}
            >
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <span>{canSpeak ? "Aucune voix française trouvée sur cet appareil." : "Ce navigateur ne peut pas lire les réponses à voix haute."}</span>
        )}
        {canListen && (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={handsFree}
              onChange={(e) => {
                setHandsFree(e.target.checked);
                writePref(HANDS_FREE_KEY, e.target.checked ? "1" : "0");
              }}
            />
            Mains libres (j&apos;écoute de nouveau après chaque réponse)
          </label>
        )}
        {spend && (
          <span className="num">
            Ce mois : {spend.spent.toFixed(2)} $ / {spend.budget.toFixed(2)} $
          </span>
        )}
      </div>
    </div>
  );
}
