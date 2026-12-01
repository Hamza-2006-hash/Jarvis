import { Page, PageHeader } from "@/components/PageHeader";
import { MemoryManager } from "@/components/memory/MemoryManager";

export default function MemoryPage() {
  return (
    <Page wide>
      <PageHeader eyebrow="Memory" title="Mémoire de JARVIS" />
      <MemoryManager />
    </Page>
  );
}
