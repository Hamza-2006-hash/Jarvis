import "server-only";
import { sql } from "@/lib/db/client";

export interface Conversation {
  id: string;
  title: string;
  channel: "text" | "voice";
  created_at: Date;
  updated_at: Date;
}

export interface StoredMessage {
  id: string;
  conversation_id: string;
  role: "user" | "assistant";
  content: string;
  meta: Record<string, unknown>;
  created_at: Date;
}

export async function createConversation(title = "Nouvelle conversation"): Promise<Conversation> {
  const [row] = await sql()<Conversation[]>`
    insert into conversations (title) values (${title}) returning *`;
  return row;
}

export async function getConversation(id: string): Promise<Conversation | null> {
  const [row] = await sql()<Conversation[]>`select * from conversations where id = ${id}`;
  return row ?? null;
}

export async function listConversations(limit = 30): Promise<Conversation[]> {
  return sql()<Conversation[]>`select * from conversations order by updated_at desc limit ${limit}`;
}

export async function renameConversation(id: string, title: string): Promise<void> {
  await sql()`update conversations set title = ${title.slice(0, 120)} where id = ${id}`;
}

export async function deleteConversation(id: string): Promise<boolean> {
  const rows = await sql()`delete from conversations where id = ${id} returning id`;
  return rows.length > 0;
}

export async function addMessage(
  conversationId: string,
  role: "user" | "assistant",
  content: string,
  meta: Record<string, unknown> = {},
): Promise<StoredMessage> {
  const [row] = await sql()<StoredMessage[]>`
    insert into messages (conversation_id, role, content, meta)
    values (${conversationId}, ${role}, ${content}, ${sql().json(meta as never)})
    returning *`;
  await sql()`update conversations set updated_at = now() where id = ${conversationId}`;
  return row;
}

/** Les derniers messages d'une conversation, du plus ancien au plus récent. */
export async function recentMessages(conversationId: string, limit = 30): Promise<StoredMessage[]> {
  const rows = await sql()<StoredMessage[]>`
    select * from messages where conversation_id = ${conversationId}
    order by created_at desc limit ${limit}`;
  return rows.reverse();
}
