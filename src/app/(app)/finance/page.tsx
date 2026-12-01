import { ModulePlanned } from "@/components/ModulePlanned";

export default function FinancePage() {
  return (
    <ModulePlanned
      eyebrow={"Finance"}
      title={"Situation financière"}
      phase={"Phase 3"}
      intro={"Le CFO tiendra un grand livre avec une séparation stricte entre votre argent personnel, CÉLYNE et la LLC. Chaque chiffre sera calculé à partir de vos transactions, jamais estimé."}
      features={["Capital personnel et professionnel séparés", "Dépenses et revenus du mois", "Trésorerie disponible", "Bénéfice réel de CÉLYNE", "Budget publicitaire soutenable", "Prévisions"]}
      connectorIds={["bank_us"]}
    />
  );
}
