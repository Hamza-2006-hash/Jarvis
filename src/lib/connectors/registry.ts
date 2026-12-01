/**
 * Catalogue des services externes de JARVIS.
 *
 * Chaque service est un module indépendant : ajouter ou retirer un service
 * ne touche jamais au reste de l'application. Ce fichier décrit uniquement
 * CE QU'EST chaque service et COMMENT le connecter. L'état réel (connecté,
 * expiré, erreur) vient de la base de données (voir status.ts).
 */

export type ConnectorCategory = "ecommerce" | "advertising" | "communication" | "analytics" | "marketing" | "finance";

export type AuthMethod = "oauth" | "api_key";

export interface ConnectorDefinition {
  id: string;
  name: string;
  category: ConnectorCategory;
  description: string;
  auth: AuthMethod;
  /** Variables d'environnement nécessaires avant de pouvoir cliquer « Connecter ». */
  requiredEnv: string[];
  /** Droits demandés, toujours en lecture seule au départ. */
  permissions: string[];
  /** Agents qui utiliseront ce service. */
  usedBy: string[];
  /** Étapes à suivre par Hamza, en français simple. */
  setupSteps: string[];
  /** Point d'attention honnête (validation, coûts, limites). */
  caveat?: string;
  /** Phase du plan où le code d'intégration est livré. */
  integrationPhase: number;
}

export const CATEGORY_LABELS: Record<ConnectorCategory, string> = {
  ecommerce: "E-commerce",
  advertising: "Publicité",
  communication: "Communication",
  analytics: "Analyse",
  marketing: "Marketing",
  finance: "Finances",
};

const GOOGLE_ENV = ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"];
const GOOGLE_STEPS = [
  "Créer un projet sur console.cloud.google.com (gratuit).",
  "Activer l'API correspondante dans « API et services ».",
  "Créer des identifiants OAuth de type « Application Web » avec l'adresse de retour indiquée par JARVIS.",
  "Ajouter GOOGLE_CLIENT_ID et GOOGLE_CLIENT_SECRET dans les variables d'environnement de JARVIS.",
  "Revenir ici et cliquer « Connecter » : Google vous demandera lui-même votre autorisation.",
];

export const CONNECTORS: ConnectorDefinition[] = [
  {
    id: "shopify",
    name: "Shopify",
    category: "ecommerce",
    description: "Commandes, chiffre d'affaires, produits, stocks et remboursements de CÉLYNE.",
    auth: "api_key",
    requiredEnv: [],
    permissions: ["Lecture des commandes", "Lecture des produits", "Lecture des stocks", "Lecture des clients"],
    usedBy: ["shopify_manager", "ecommerce_director", "cfo"],
    setupSteps: [
      "Créer la boutique CÉLYNE sur Shopify.",
      "Dans l'administration Shopify, créer une application personnalisée pour votre propre boutique.",
      "Cocher uniquement les droits en lecture listés ci-dessus, puis installer l'application.",
      "Copier le jeton d'accès et l'adresse de la boutique dans le formulaire sécurisé de cette page (jamais dans le chat).",
    ],
    caveat: "Aucune validation Shopify n'est nécessaire pour connecter sa propre boutique.",
    integrationPhase: 6,
  },
  {
    id: "meta_ads",
    name: "Meta Ads (Facebook et Instagram)",
    category: "advertising",
    description: "Campagnes, dépenses, ROAS, CPA, CTR, CPM, CPC et audiences.",
    auth: "api_key",
    requiredEnv: [],
    permissions: ["Lecture des campagnes et statistiques publicitaires (ads_read)", "Lecture des pages et comptes Instagram liés"],
    usedBy: ["meta_ads_specialist", "ecommerce_director", "cfo"],
    setupSteps: [
      "Créer votre Business Manager sur business.facebook.com et y rattacher le compte publicitaire CÉLYNE.",
      "Créer une application sur developers.facebook.com (mode développement suffit pour vos propres comptes).",
      "Dans le Business Manager, créer un « utilisateur système » et générer un jeton avec le droit ads_read.",
      "Coller le jeton et l'identifiant du compte publicitaire dans le formulaire sécurisé de cette page.",
    ],
    caveat: "Pour vos propres comptes, la validation Meta (App Review) n'est en principe pas exigée. Modifier un budget demandera un droit supplémentaire et votre accord à chaque fois.",
    integrationPhase: 6,
  },
  {
    id: "gmail",
    name: "Gmail",
    category: "communication",
    description: "E-mails importants, factures, communications de la LLC, brouillons de réponse.",
    auth: "oauth",
    requiredEnv: GOOGLE_ENV,
    permissions: ["Lecture des e-mails", "Création de brouillons (jamais d'envoi sans votre accord)"],
    usedBy: ["executive_secretary", "cfo"],
    setupSteps: GOOGLE_STEPS,
    caveat: "Avec Google Workspace, l'application peut être « interne » : connexion stable. Avec un Gmail gratuit en mode test, Google coupe la connexion tous les 7 jours.",
    integrationPhase: 6,
  },
  {
    id: "google_calendar",
    name: "Google Calendar",
    category: "communication",
    description: "Rendez-vous, disponibilités, préparation du planning.",
    auth: "oauth",
    requiredEnv: GOOGLE_ENV,
    permissions: ["Lecture de l'agenda", "Proposition d'événements (création avec votre accord)"],
    usedBy: ["personal_assistant", "task_manager"],
    setupSteps: GOOGLE_STEPS,
    integrationPhase: 6,
  },
  {
    id: "google_drive",
    name: "Google Drive et Documents",
    category: "communication",
    description: "Documents administratifs, factures, contrats.",
    auth: "oauth",
    requiredEnv: GOOGLE_ENV,
    permissions: ["Lecture des fichiers choisis"],
    usedBy: ["executive_secretary"],
    setupSteps: GOOGLE_STEPS,
    integrationPhase: 6,
  },
  {
    id: "google_analytics",
    name: "Google Analytics 4",
    category: "analytics",
    description: "Trafic de la boutique, sources de visites, taux de conversion.",
    auth: "oauth",
    requiredEnv: GOOGLE_ENV,
    permissions: ["Lecture des rapports Analytics"],
    usedBy: ["ecommerce_director", "business_analyst"],
    setupSteps: GOOGLE_STEPS,
    integrationPhase: 6,
  },
  {
    id: "google_ads",
    name: "Google Ads",
    category: "advertising",
    description: "Campagnes Google, dépenses et conversions.",
    auth: "oauth",
    requiredEnv: [...GOOGLE_ENV, "GOOGLE_ADS_DEVELOPER_TOKEN"],
    permissions: ["Lecture des campagnes et statistiques"],
    usedBy: ["ecommerce_director", "cfo"],
    setupSteps: [
      "Créer un compte Google Ads.",
      "Demander un « jeton développeur » dans le centre API de Google Ads (Google doit l'approuver).",
      ...GOOGLE_STEPS.slice(1),
    ],
    caveat: "L'approbation du jeton développeur par Google peut prendre plusieurs jours.",
    integrationPhase: 6,
  },
  {
    id: "klaviyo",
    name: "Klaviyo",
    category: "marketing",
    description: "Campagnes e-mail, flux automatiques, revenus attribués.",
    auth: "api_key",
    requiredEnv: [],
    permissions: ["Clé API privée en lecture seule"],
    usedBy: ["ecommerce_director"],
    setupSteps: [
      "Créer le compte Klaviyo de CÉLYNE.",
      "Dans Paramètres > Clés API, créer une clé privée en lecture seule.",
      "La coller dans le formulaire sécurisé de cette page.",
    ],
    integrationPhase: 6,
  },
  {
    id: "bank_us",
    name: "Banque de la LLC (États-Unis)",
    category: "finance",
    description: "Soldes et transactions du compte professionnel de la LLC.",
    auth: "api_key",
    requiredEnv: [],
    permissions: ["Lecture des soldes et transactions"],
    usedBy: ["cfo", "business_analyst"],
    setupSteps: [
      "Ouvrir le compte bancaire de la LLC.",
      "Selon la banque : générer une clé API en lecture seule (ex. Mercury) ou passer par un agrégateur (Plaid).",
      "En attendant, les relevés CSV peuvent être importés dans FINANCE.",
    ],
    caveat: "Toutes les banques n'ont pas d'API. L'import de relevés reste toujours possible.",
    integrationPhase: 6,
  },
];

export function getConnector(id: string): ConnectorDefinition | undefined {
  return CONNECTORS.find((c) => c.id === id);
}
