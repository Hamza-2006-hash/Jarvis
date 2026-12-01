import { ConversationView } from "@/components/chat/ConversationView";

export default async function JarvisPage({ searchParams }: PageProps<"/jarvis">) {
  const { c } = await searchParams;
  return <ConversationView initialId={typeof c === "string" ? c : null} />;
}
