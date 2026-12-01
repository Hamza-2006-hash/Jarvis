/**
 * L'équipe de JARVIS. En phase 1, seul JARVIS Core est actif.
 * Les fiches de mission ci-dessous serviront de base aux agents en phase 2.
 */
export interface AgentProfile {
  id: string;
  name: string;
  mission: string;
  responsibilities: string[];
  /** Services externes dont l'agent aura besoin (identifiants du catalogue de connecteurs). */
  connectors: string[];
  active: boolean;
}

export const AGENTS: AgentProfile[] = [
  {
    id: "core",
    name: "JARVIS Core",
    mission: "Le cerveau central : comprend vos demandes, coordonne l'équipe, conserve la mémoire globale.",
    responsibilities: ["Comprendre et prioriser", "Coordonner les agents", "Mémoire globale", "Rapports et conseils"],
    connectors: [],
    active: true,
  },
  {
    id: "ecommerce_director",
    name: "E-commerce Director",
    mission: "Stratégie et croissance de CÉLYNE.",
    responsibilities: ["Analyse des ventes et des marges", "Optimisation des conversions", "Analyse concurrentielle", "Développement international"],
    connectors: ["shopify", "meta_ads", "google_analytics", "klaviyo"],
    active: false,
  },
  {
    id: "meta_ads_specialist",
    name: "Meta Ads Specialist",
    mission: "Performance des publicités Facebook et Instagram.",
    responsibilities: ["CPA, ROAS, CTR, CPM, CPC", "Campagnes déficitaires", "Audiences", "Préparation de campagnes"],
    connectors: ["meta_ads"],
    active: false,
  },
  {
    id: "shopify_manager",
    name: "Shopify Manager",
    mission: "Suivi opérationnel de la boutique.",
    responsibilities: ["Commandes et remboursements", "Stocks", "Produits", "Problèmes de boutique"],
    connectors: ["shopify"],
    active: false,
  },
  {
    id: "cfo",
    name: "CFO",
    mission: "Situation financière exacte, personnelle et professionnelle, strictement séparées.",
    responsibilities: ["Capital et trésorerie", "Dépenses et revenus", "Bénéfices de CÉLYNE", "Prévisions et budget pub"],
    connectors: ["bank_us", "shopify", "meta_ads"],
    active: false,
  },
  {
    id: "personal_assistant",
    name: "Personal Assistant",
    mission: "Organisation de vos journées.",
    responsibilities: ["Rendez-vous", "Planning", "Habitudes", "Objectifs personnels"],
    connectors: ["google_calendar"],
    active: false,
  },
  {
    id: "executive_secretary",
    name: "Executive Secretary",
    mission: "E-mails, factures et démarches administratives.",
    responsibilities: ["E-mails importants", "Factures", "Communications de la LLC", "Brouillons de réponse"],
    connectors: ["gmail", "google_drive"],
    active: false,
  },
  {
    id: "market_intelligence",
    name: "Market Intelligence",
    mission: "Veille du marché et des concurrents.",
    responsibilities: ["Tendances", "Concurrents", "Opportunités", "Marchés internationaux"],
    connectors: [],
    active: false,
  },
  {
    id: "task_manager",
    name: "Task Manager",
    mission: "Organisation opérationnelle et suivi des priorités.",
    responsibilities: ["Centraliser les tâches", "Priorités et retards", "Listes quotidiennes", "Projets long terme"],
    connectors: ["google_calendar"],
    active: false,
  },
  {
    id: "business_analyst",
    name: "Business Analyst",
    mission: "Confronter les rapports, détecter incohérences et risques.",
    responsibilities: ["Recoupement des rapports", "Incohérences", "Risques", "Recommandations stratégiques"],
    connectors: [],
    active: false,
  },
];
