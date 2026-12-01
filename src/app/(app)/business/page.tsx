import { ModulePlanned } from "@/components/ModulePlanned";

export default function BusinessPage() {
  return (
    <ModulePlanned
      eyebrow={"Business"}
      title={"Vos entreprises"}
      phase={"Phase 2"}
      intro={"Une vue d'ensemble de vos activités : CÉLYNE, votre LLC américaine et vos futurs projets, avec les décisions prises et les indicateurs clés de chacune."}
      features={["Fiche de chaque entreprise et de ses associés", "Décisions récentes par entreprise", "Objectifs et avancement", "Risques signalés par le Business Analyst"]}
      connectorIds={[]}
    />
  );
}
