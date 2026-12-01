import { ModulePlanned } from "@/components/ModulePlanned";

export default function CelynePage() {
  return (
    <ModulePlanned
      eyebrow={"Célyne"}
      title={"Tableau de bord CÉLYNE"}
      phase={"Phase 3 (saisie) puis 6 (connexions)"}
      intro={"Le cockpit e-commerce de CÉLYNE. Les coûts fournisseurs, prix de vente et marges pourront être saisis dès la phase 3 ; les ventes et la publicité arriveront automatiquement une fois Shopify et Meta connectés."}
      features={["Ventes, commandes et panier moyen", "Marge réelle par produit", "Stocks et délais de livraison", "Dépenses publicitaires, ROAS et CPA", "Problèmes clients", "Décisions prises avec Ismaïl"]}
      connectorIds={["shopify", "meta_ads", "google_analytics", "klaviyo"]}
    />
  );
}
