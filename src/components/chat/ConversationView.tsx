"use client";

import { useCallback, useEffect, useState } from "react";
import { CoreOrb } from "../CoreOrb";
import { Icon } from "../Icon";
import { Composer } from "./Composer";
import { MessageList } from "./MessageList";
import { useJarvisChat, type ChatMessage } from "./useJarvisChat";

interface ConversationSummary {
  id: string;
  title: string;
  updated_at: string;
}

/** Écran JARVIS : liste des conversations et conversation complète. */
export function ConversationView({ initialId }: { initialId: string | null }) {
  const chat = useJarvisChat();
  const { load } = chat;
  const [list, setList] = useState<ConversationSummary[]>([]);
  const [showList, setShowList] = useState(false);

  const refreshList = useCallback(async () => {
    const res = await fetch("/api/conversations");
    if (res.ok) setList((await res.json()).conversations);
  }, []);

  const open = useCallback(
    async (id: string | null) => {
      setShowList(false);
      if (!id) {
        load(null, []);
        window.history.replaceState(null, "", "/jarvis");
        return;
      }
      const res = await fetch(`/api/conversations/${id}`);
      if (!res.ok) return load(null, []);
      const data = await res.json();
      load(
        id,
        data.messages.map((m: { id: string; role: "user" | "assistant"; content: string; meta?: { tools?: string[] } }) => ({
          id: m.id,
          role: m.role,
          content: m.content,
        })) as ChatMessage[],
      );
      window.history.replaceState(null, "", `/jarvis?c=${id}`);
    },
    [load],
  );

  useEffect(() => {
    // Chargement initial des données depuis le serveur.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshList();
    if (initialId) void open(initialId);
  }, [initialId, open, refreshList]);

  useEffect(() => {
    // Rafraîchit la liste quand une réponse se termine (nouveau titre, ordre).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!chat.busy) void refreshList();
  }, [chat.busy, refreshList]);

  async function remove(id: string) {
    if (!confirm("Supprimer définitivement cette conversation ?")) return;
    await fetch(`/api/conversations/${id}`, { method: "DELETE" });
    if (chat.conversationId === id) await open(null);
    await refreshList();
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <button onClick={() => open(null)} className="btn btn-primary mb-3 justify-center">
        <Icon name="plus" /> Nouvelle conversation
      </button>
      <div className="label mb-2 px-1">Historique</div>
      <ul className="flex-1 space-y-0.5 overflow-y-auto">
        {list.length === 0 && <li className="px-2 text-sm text-dim">Aucune conversation.</li>}
        {list.map((c) => (
          <li key={c.id} className="group flex items-center">
            <button
              onClick={() => open(c.id)}
              className={`flex-1 truncate rounded-md px-2 py-1.5 text-left text-sm ${
                c.id === chat.conversationId ? "bg-cyan/10 text-text" : "text-muted hover:text-text"
              }`}
            >
              {c.title}
            </button>
            <button
              onClick={() => remove(c.id)}
              className="p-1 text-dim opacity-0 transition group-hover:opacity-100 hover:text-bad focus:opacity-100"
              aria-label={`Supprimer la conversation ${c.title}`}
            >
              <Icon name="trash" size={15} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div className="flex h-dvh">
      <aside className="hidden w-64 shrink-0 border-r border-line p-4 lg:block">{sidebar}</aside>

      {showList && (
        <div className="fixed inset-0 z-50 bg-black/70 p-4 lg:hidden" onClick={() => setShowList(false)}>
          <div className="panel h-full p-4" onClick={(e) => e.stopPropagation()}>
            {sidebar}
          </div>
        </div>
      )}

      <section className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-line px-4 py-3 md:px-8">
          <div className="flex items-center gap-3">
            <button onClick={() => setShowList(true)} className="text-muted lg:hidden" aria-label="Historique des conversations">
              <Icon name="menu" />
            </button>
            <span className="label">Jarvis · Conversation</span>
          </div>
          <CoreOrbMini busy={chat.busy} />
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-6 pb-32 md:px-8 md:pb-6">
          <div className="mx-auto max-w-3xl">
            {chat.messages.length === 0 ? (
              <div className="mt-10 flex flex-col items-center text-center">
                <CoreOrb size={180} />
                <p className="mt-2 max-w-md text-muted">
                  Je vous écoute. Je me souviens de ce que vous m&apos;apprenez et je vous dirai toujours d&apos;où viennent mes informations.
                </p>
              </div>
            ) : (
              <MessageList messages={chat.messages} busy={chat.busy} streaming={chat.streaming} activity={chat.activity} />
            )}
          </div>
        </div>

        <div className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] px-3 md:static md:px-8 md:pb-6">
          <div className="mx-auto max-w-3xl">
            <Composer onSend={chat.send} onStop={chat.stop} busy={chat.busy} autoFocus />
          </div>
        </div>
      </section>
    </div>
  );
}

function CoreOrbMini({ busy }: { busy: boolean }) {
  return (
    <span className="relative inline-flex h-6 w-6 items-center justify-center" aria-hidden="true">
      <span
        className="absolute inset-0 rounded-full border border-cyan/60"
        style={{ animation: busy ? "spin-slow 1.2s linear infinite" : undefined, borderTopColor: "transparent" }}
      />
      <span className={`h-2 w-2 rounded-full bg-cyan ${busy ? "shadow-[0_0_10px_var(--cyan)]" : ""}`} />
    </span>
  );
}
