# JARVIS

Le système d'exploitation personnel de Hamza : un assistant IA avec une mémoire durable, des tâches, et des connexions à vos services (Shopify, Meta, Gmail...) qui s'activeront plus tard depuis les réglages.

## Comment ça marche

- **Le cerveau de JARVIS, c'est Claude**, compris dans votre forfait Max. Vous lui parlez dans le projet JARVIS sur claude.ai, sur ordinateur ou sur téléphone, à l'écrit ou à la voix.
- **Cette application est votre tableau de bord** : mémoire, tâches, décisions, rapports, connexions, actions à valider (Supabase et Vercel en version gratuite).
- **Parler à JARVIS à la voix dans l'application** (page JARVIS) : le micro et la voix sont ceux du navigateur (gratuits). Le cerveau est Claude Haiku 5.5 par l'API, payé à l'usage (quelques dollars par mois), avec deux sécurités : un plafond dans l'application (`JARVIS_MONTHLY_BUDGET_USD`, 10 $ par défaut) et la limite de dépense de la console Anthropic. Il peut chercher et retenir des faits, et gérer vos tâches. Il ne peut rien envoyer ni payer.
- **Claude lit et écrit dans la base** de l'application par le connecteur Supabase, en suivant son mode d'emploi : [docs/JARVIS.md](docs/JARVIS.md).

## Où en est le projet

| Phase | Contenu | État |
|---|---|---|
| 1. Fondations | Connexion par mot de passe, tableau de bord, mémoire, décisions, tâches, rapports de JARVIS, page CONNEXIONS, journal des actions, validation des actions sensibles | **Fait** |
| 2. Multi-agents | Les 9 agents spécialistes | Prévu |
| 3. Finance | Saisie manuelle et import CSV, séparation perso / pro | Prévu |
| 4. Tâches et autonomie | Rapports du matin, rappels, routines | Prévu |
| 5. Voix | Parler à JARVIS à la voix dans l'application | **Fait** (mot d'éveil « Jarvis » sans toucher l'écran : pas possible sur iPhone) |
| 6. Connecteurs | Shopify, Meta Ads, Gmail, Agenda... en mode test | Prévu |
| 7. Finitions | | Prévu |

Ce qui fonctionne aujourd'hui :
- **HOME** : un résumé (tâches, actions à valider, mémoire, connexions), le dernier rapport de JARVIS et un bouton pour lui parler.
- **JARVIS** : lui parler à la voix (ou à l'écrit), ses rapports et ses dernières actions.
- **MEMORY** : voir, chercher, ajouter, corriger et supprimer ce que JARVIS sait, avec l'historique de chaque modification.
- **TASKS** : ajouter, prioriser et terminer des tâches.
- **SETTINGS** : l'état de chaque connexion (aucune n'est active pour l'instant, rien n'est simulé), les actions en attente de validation, le journal des actions.
- Les autres sections (BUSINESS, CÉLYNE, FINANCE, EMAILS, CALENDAR) affichent ce qui est prévu et à quelle phase.

## Mettre JARVIS en ligne (environ 30 minutes, gratuit)

Deux comptes gratuits suffisent : Supabase (la base de données) et Vercel (l'hébergement).

### 1. La base de données (Supabase)
1. Créez un compte sur [supabase.com](https://supabase.com), puis un projet (version gratuite, région Europe).
2. Cliquez sur le bouton *Connect* en haut de votre projet, onglet *Connection String*, choisissez **Transaction pooler** et copiez l'adresse. C'est votre `DATABASE_URL`.
3. Dans Claude, ajoutez le **connecteur Supabase** au projet JARVIS : c'est par lui que JARVIS lit et écrit vos données. JARVIS peut ensuite préparer la base lui-même.

### 2. L'hébergement (Vercel)
1. Créez un compte sur [vercel.com](https://vercel.com) avec votre compte GitHub (*Continue with GitHub*, offre *Hobby* gratuite).
2. *Add New > Project*, choisissez le dépôt `jarvis`, puis *Import*.
3. Dans *Environment Variables*, ajoutez `DATABASE_URL` (l'adresse copiée à l'étape 1, avec votre mot de passe de base à la place de `[YOUR-PASSWORD]`) et `JARVIS_TIMEZONE` = `Africa/Casablanca`.
4. Cliquez sur *Deploy*. Vercel vous donne une adresse.

### 3. Votre mot de passe JARVIS (sans rien installer)
1. Ouvrez `https://<votre-adresse-vercel>/setup`, choisissez votre mot de passe JARVIS (au moins 12 caractères).
2. La page affiche deux valeurs : `JARVIS_PASSWORD_HASH` et `JARVIS_SESSION_SECRET`. Ajoutez-les dans Vercel (*Settings > Environment Variables*).
3. *Deployments > ⋯ > Redeploy*. La page `/setup` se désactive, et vous vous connectez avec votre mot de passe.

JARVIS ne garde jamais votre mot de passe, seulement son empreinte. Pour le changer plus tard : supprimez `JARVIS_PASSWORD_HASH` dans Vercel, redéployez et repassez par `/setup`.

### Pour les développeurs : préparer une base à la main
Copiez `.env.example` en `.env.local`, remplissez les valeurs (`npm run auth:hash -- "mot de passe"` donne l'empreinte), puis :
```bash
npm run db:migrate   # crée les tables et les fonctions utilisées par JARVIS
npm run db:seed      # ajoute les premiers souvenirs tirés de votre cahier des charges
```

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
- L'API publique de Supabase est fermée : seules l'application et Claude (par le connecteur) accèdent aux données.
- JARVIS ne demande jamais de mot de passe dans la conversation. Les services se connecteront par OAuth ou par un formulaire de clé dédié.
- Les actions sensibles (envoyer un e-mail, dépenser, toucher aux campagnes, supprimer des données) passent par une validation de votre part, et tout est noté dans le journal des actions.
- Aucune connexion n'est simulée : un service non connecté est affiché comme tel.
