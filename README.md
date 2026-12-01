# JARVIS

Le système d'exploitation personnel de Hamza : un assistant IA avec une mémoire durable, des tâches, et des connexions à vos services (Shopify, Meta, Gmail...) qui s'activeront plus tard depuis les réglages.

## Où en est le projet

| Phase | Contenu | État |
|---|---|---|
| 1. Fondations | Connexion par mot de passe, JARVIS Core (chat), mémoire, décisions, tâches, page CONNEXIONS, journal des actions, validation des actions sensibles, budget IA | **Fait** |
| 2. Multi-agents | Les 9 agents spécialistes | Prévu |
| 3. Finance | Saisie manuelle et import CSV, séparation perso / pro | Prévu |
| 4. Tâches et autonomie | Rapports du matin, rappels, routines | Prévu |
| 5. Voix | Parler à JARVIS | Prévu |
| 6. Connecteurs | Shopify, Meta Ads, Gmail, Agenda... en mode test | Prévu |
| 7. Finitions | | Prévu |

Ce qui fonctionne aujourd'hui :
- **HOME** : un résumé (tâches, actions à valider, mémoire, connexions) et une zone pour parler à JARVIS.
- **JARVIS** : la conversation complète, avec l'historique. JARVIS peut chercher dans sa mémoire, retenir un fait, le corriger, noter une décision, créer et terminer des tâches.
- **MEMORY** : voir, chercher, ajouter, corriger et supprimer ce que JARVIS sait, avec l'historique de chaque modification.
- **TASKS** : ajouter, prioriser et terminer des tâches.
- **SETTINGS** : l'état de chaque connexion (aucune n'est active pour l'instant, rien n'est simulé), les actions en attente de validation, le budget IA du mois.
- Les autres sections (BUSINESS, CÉLYNE, FINANCE, EMAILS, CALENDAR) affichent ce qui est prévu et à quelle phase.

## Mettre JARVIS en ligne (environ 30 minutes)

Vous aurez besoin de trois comptes gratuits ou presque : Supabase (base de données), Vercel (hébergement) et Anthropic (le cerveau de JARVIS).

### 1. La base de données (Supabase, gratuit au début)
1. Créez un compte sur [supabase.com](https://supabase.com), puis un projet (région : Europe).
2. Allez dans *Project Settings > Database > Connection string*, choisissez le mode **Transaction pooler** et copiez l'adresse. C'est votre `DATABASE_URL`.

### 2. La clé Anthropic (facturée à l'usage)
1. Créez un compte sur [console.anthropic.com](https://console.anthropic.com).
2. Dans *Billing*, ajoutez une carte et **fixez une limite de dépense mensuelle (par exemple 60 $)**. C'est votre garde-fou.
3. Dans *API Keys*, créez une clé. C'est votre `ANTHROPIC_API_KEY`. Ne la montrez à personne, ne la collez jamais dans une conversation.

Cette clé est différente de votre abonnement Claude : elle est facturée séparément, selon l'usage. JARVIS suit aussi sa propre consommation et s'arrête s'il dépasse le budget fixé dans `JARVIS_MONTHLY_AI_BUDGET_USD`.

### 3. Votre mot de passe JARVIS
Sur votre ordinateur, dans le dossier du projet :
```bash
npm install
npm run auth:hash -- "votre mot de passe"
```
La commande affiche une ligne `JARVIS_PASSWORD_HASH=...`. JARVIS ne garde que cette empreinte, jamais le mot de passe lui-même.

Pour le secret de session, générez une longue chaîne aléatoire : `openssl rand -hex 32`.

### 4. Préparer la base
Copiez `.env.example` en `.env.local`, remplissez les valeurs, puis :
```bash
npm run db:migrate   # crée les tables
npm run db:seed      # ajoute les premiers souvenirs tirés de votre cahier des charges
```

### 5. L'hébergement (Vercel, gratuit)
1. Créez un compte sur [vercel.com](https://vercel.com) avec votre compte GitHub.
2. *Add New > Project*, choisissez le dépôt `jarvis`.
3. Dans *Environment Variables*, ajoutez les mêmes valeurs que dans `.env.local`.
4. Cliquez sur *Deploy*. Vercel vous donne une adresse : c'est votre JARVIS, accessible depuis l'ordinateur et le téléphone (vous pouvez l'ajouter à l'écran d'accueil).

## Pour lancer JARVIS sur votre ordinateur
Il faut Node.js 20.9 ou plus récent.
```bash
npm install
npm run dev
```
Puis ouvrez http://localhost:3000.

## Commandes utiles
| Commande | Rôle |
|---|---|
| `npm run dev` | Lance JARVIS en local |
| `npm test` | Lance les tests (il faut une base PostgreSQL `jarvis_test`) |
| `npm run lint` / `npm run typecheck` | Vérifie le code |
| `npm run build` | Prépare la version de production |

## Sécurité
- Vos secrets restent dans `.env.local` (jamais envoyé sur GitHub) et dans les réglages de Vercel.
- JARVIS ne demande jamais de mot de passe dans la conversation. Les services se connecteront par OAuth ou par un formulaire de clé dédié.
- Les actions sensibles (envoyer un e-mail, dépenser, toucher aux campagnes, supprimer des données) passent par une validation de votre part, et tout est noté dans le journal des actions.
- Aucune connexion n'est simulée : un service non connecté est affiché comme tel.
