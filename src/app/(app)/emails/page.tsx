import { ModulePlanned } from "@/components/ModulePlanned";

export default function EmailsPage() {
  return (
    <ModulePlanned
      eyebrow={"Emails"}
      title={"Messagerie"}
      phase={"Phase 6"}
      intro={"L'Executive Secretary lira vos e-mails une fois Gmail connecté : messages importants, factures, communications de la LLC. Il préparera des brouillons, jamais d'envoi sans votre accord."}
      features={["E-mails importants triés", "Factures détectées", "Échéances administratives", "Brouillons prêts à valider"]}
      connectorIds={["gmail", "google_drive"]}
    />
  );
}
