"use client";

import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  tools?: string[];
  error?: boolean;
}

type ServerEvent =
  | { type: "start"; conversationId: string }
  | { type: "text"; delta: string }
  | { type: "tool"; name: string; label: string }
  | { type: "done"; costUsd: number }
  | { type: "error"; message: string };

let counter = 0;
const localId = () => `local-${Date.now()}-${counter++}`;

/**
 * Gère une conversation avec JARVIS côté navigateur : envoi, réception
 * du texte en direct, outils utilisés, interruption.
 */
export function useJarvisChat(initial: { conversationId?: string | null; messages?: ChatMessage[] } = {}) {
  const [conversationId, setConversationId] = useState<string | null>(initial.conversationId ?? null);
  const [messages, setMessages] = useState<ChatMessage[]>(initial.messages ?? []);
  const [busy, setBusy] = useState(false);
  const [activity, setActivity] = useState<string | null>(null);
  const [streaming, setStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const router = useRouter();

  const load = useCallback((id: string | null, msgs: ChatMessage[]) => {
    abortRef.current?.abort();
    setConversationId(id);
    setMessages(msgs);
    setBusy(false);
    setActivity(null);
    setStreaming(false);
  }, []);

  const stop = useCallback(() => abortRef.current?.abort(), []);

  const send = useCallback(
    async (text: string) => {
      const message = text.trim();
      if (!message || busy) return;
      const controller = new AbortController();
      abortRef.current = controller;
      const assistantId = localId();
      setMessages((m) => [
        ...m,
        { id: localId(), role: "user", content: message },
        { id: assistantId, role: "assistant", content: "", tools: [] },
      ]);
      setBusy(true);
      setActivity("Analyse en cours");

      const patch = (fn: (msg: ChatMessage) => ChatMessage) =>
        setMessages((all) => all.map((msg) => (msg.id === assistantId ? fn(msg) : msg)));

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ conversationId: conversationId ?? undefined, message }),
          signal: controller.signal,
        });
        if (res.status === 401) {
          router.push("/login");
          return;
        }
        if (!res.ok || !res.body) {
          const data = await res.json().catch(() => ({}));
          patch((msg) => ({ ...msg, content: data.error ?? "Une erreur est survenue.", error: true }));
          return;
        }
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let nl: number;
          while ((nl = buffer.indexOf("\n")) >= 0) {
            const line = buffer.slice(0, nl).trim();
            buffer = buffer.slice(nl + 1);
            if (!line) continue;
            const event = JSON.parse(line) as ServerEvent;
            if (event.type === "start") setConversationId(event.conversationId);
            else if (event.type === "text") {
              setStreaming(true);
              setActivity(null);
              patch((msg) => ({ ...msg, content: msg.content + event.delta }));
            } else if (event.type === "tool") {
              setStreaming(false);
              setActivity(event.label);
              patch((msg) => ({ ...msg, tools: [...(msg.tools ?? []), event.label] }));
            } else if (event.type === "error") {
              patch((msg) => ({
                ...msg,
                content: msg.content ? `${msg.content}\n\n${event.message}` : event.message,
                error: !msg.content,
              }));
            }
          }
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") {
          patch((msg) => ({ ...msg, content: msg.content ? msg.content + " …" : "Réponse interrompue." }));
        } else {
          patch((msg) => ({ ...msg, content: "Connexion perdue avec le serveur.", error: true }));
        }
      } finally {
        setBusy(false);
        setStreaming(false);
        setActivity(null);
        abortRef.current = null;
      }
    },
    [busy, conversationId, router],
  );

  return { conversationId, messages, busy, streaming, activity, send, stop, load };
}
