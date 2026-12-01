export type TaskStatus = "todo" | "in_progress" | "done" | "cancelled";

export interface Task {
  id: string;
  title: string;
  notes: string | null;
  status: TaskStatus;
  priority: 1 | 2 | 3 | 4;
  due_date: string | null;
  project: string | null;
  assignee: string;
  created_by: string;
  created_at: Date;
  completed_at: Date | null;
}

export const PRIORITY_LABELS: Record<Task["priority"], string> = {
  1: "Critique",
  2: "Haute",
  3: "Normale",
  4: "Basse",
};
