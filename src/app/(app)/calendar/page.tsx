import { ModulePlanned } from "@/components/ModulePlanned";

export default function CalendarPage() {
  return (
    <ModulePlanned
      eyebrow={"Calendar"}
      title={"Calendrier"}
      phase={"Phase 4 puis 6"}
      intro={"Le Personal Assistant préparera vos plannings à partir de vos tâches (phase 4), puis de votre Google Calendar une fois connecté."}
      features={["Agenda du jour et de la semaine", "Planning proposé par JARVIS", "Rappels d'échéances", "Temps libre pour les priorités"]}
      connectorIds={["google_calendar"]}
    />
  );
}
