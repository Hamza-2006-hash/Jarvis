import { Page, PageHeader } from "@/components/PageHeader";
import { TaskBoard } from "@/components/tasks/TaskBoard";
import { todayIso } from "@/lib/config";

export default function TasksPage() {
  return (
    <Page>
      <PageHeader eyebrow="Tasks" title="Tâches et priorités" />
      <TaskBoard today={todayIso()} />
    </Page>
  );
}
