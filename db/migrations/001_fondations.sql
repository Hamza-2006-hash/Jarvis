-- JARVIS — Phase 1 : fondations
-- Ce fichier crée toutes les tables de base. Il est rejoué une seule fois
-- grâce à la table schema_migrations (voir scripts/migrate.ts).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- MÉMOIRE : les faits que JARVIS retient
-- ---------------------------------------------------------------------------
create table memory_facts (
  id          uuid primary key default gen_random_uuid(),
  content     text not null check (length(content) between 1 and 4000),
  -- Le « tiroir » de mémoire : identité, professionnel, financier, personnel...
  category    text not null check (category in (
                'identity', 'business', 'finance', 'personal',
                'project', 'preference', 'goal', 'relationship', 'other')),
  -- Le projet concerné (ex : 'celyne', 'llc'), ou null si général.
  project     text,
  -- Fiabilité : confirmé, hypothèse ou obsolète.
  status      text not null default 'hypothesis'
                check (status in ('confirmed', 'hypothesis', 'obsolete')),
  -- D'où vient l'information (« Dit par Hamza dans la conversation du 1er décembre »).
  source      text not null,
  source_type text not null check (source_type in ('user', 'jarvis', 'agent', 'connector', 'import')),
  -- Version actuelle (incrémentée à chaque modification).
  version     integer not null default 1,
  -- Recherche plein texte en français.
  search      tsvector generated always as (to_tsvector('french', content || ' ' || coalesce(project, ''))) stored,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index memory_facts_search_idx on memory_facts using gin (search);
create index memory_facts_category_idx on memory_facts (category, status);
create index memory_facts_project_idx on memory_facts (project);

-- Historique des modifications : chaque version précédente d'un fait.
create table memory_fact_versions (
  id            bigserial primary key,
  fact_id       uuid not null references memory_facts(id) on delete cascade,
  version       integer not null,
  content       text not null,
  category      text not null,
  project       text,
  status        text not null,
  source        text not null,
  changed_by    text not null,
  change_reason text,
  changed_at    timestamptz not null default now(),
  unique (fact_id, version)
);

-- ---------------------------------------------------------------------------
-- HISTORIQUE DES DÉCISIONS
-- ---------------------------------------------------------------------------
create table decisions (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  description  text not null,
  rationale    text,
  project      text,
  participants text[] not null default '{}',
  decided_on   date not null default current_date,
  status       text not null default 'active' check (status in ('active', 'revised', 'cancelled')),
  source       text not null,
  created_at   timestamptz not null default now()
);
create index decisions_project_idx on decisions (project, decided_on desc);

-- ---------------------------------------------------------------------------
-- CONVERSATIONS (mémoire à court terme)
-- ---------------------------------------------------------------------------
create table conversations (
  id         uuid primary key default gen_random_uuid(),
  title      text not null default 'Nouvelle conversation',
  channel    text not null default 'text' check (channel in ('text', 'voice')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  role            text not null check (role in ('user', 'assistant')),
  content         text not null,
  -- Détails techniques : outils utilisés, modèle, consommation.
  meta            jsonb not null default '{}',
  created_at      timestamptz not null default now()
);
create index messages_conversation_idx on messages (conversation_id, created_at);

-- ---------------------------------------------------------------------------
-- TÂCHES
-- ---------------------------------------------------------------------------
create table tasks (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (length(title) between 1 and 500),
  notes        text,
  status       text not null default 'todo' check (status in ('todo', 'in_progress', 'done', 'cancelled')),
  -- 1 = critique, 2 = haute, 3 = normale, 4 = basse
  priority     smallint not null default 3 check (priority between 1 and 4),
  due_date     date,
  project      text,
  -- Qui s'en occupe : 'hamza', 'ismail' ou l'identifiant d'un agent.
  assignee     text not null default 'hamza',
  created_by   text not null default 'hamza',
  created_at   timestamptz not null default now(),
  completed_at timestamptz
);
create index tasks_open_idx on tasks (status, priority, due_date);

-- ---------------------------------------------------------------------------
-- JOURNAL DES ACTIONS (tout ce que JARVIS fait est tracé)
-- ---------------------------------------------------------------------------
create table action_log (
  id      bigserial primary key,
  at      timestamptz not null default now(),
  actor   text not null,          -- 'hamza', 'jarvis', 'agent:cfo', 'system'
  action  text not null,          -- ex : 'memory.create', 'task.complete', 'auth.login'
  target  text,                   -- identifiant de l'objet concerné
  details jsonb not null default '{}',
  outcome text not null default 'success' check (outcome in ('success', 'failure', 'blocked'))
);
create index action_log_at_idx on action_log (at desc);

-- ---------------------------------------------------------------------------
-- ACTIONS À VALIDER (rien de sensible ne part sans votre accord)
-- ---------------------------------------------------------------------------
create table pending_actions (
  id           uuid primary key default gen_random_uuid(),
  kind         text not null,       -- ex : 'email.send', 'ads.budget_change'
  summary      text not null,       -- phrase claire affichée à Hamza
  payload      jsonb not null default '{}',
  requested_by text not null,
  status       text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'executed', 'failed')),
  created_at   timestamptz not null default now(),
  decided_at   timestamptz
);
create index pending_actions_status_idx on pending_actions (status, created_at desc);

-- ---------------------------------------------------------------------------
-- CONNECTEURS : état de chaque service externe
-- (la liste des services est définie dans le code : src/lib/connectors/registry.ts)
-- ---------------------------------------------------------------------------
create table connector_state (
  connector_id     text primary key,
  -- Les secrets (jetons OAuth, clés API) sont chiffrés avant d'être stockés ici.
  credentials_enc  text,
  connected_at     timestamptz,
  expires_at       timestamptz,
  last_sync_at     timestamptz,
  last_error       text,
  last_error_at    timestamptz,
  test_mode        boolean not null default false,
  updated_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- CONSOMMATION IA (pour respecter le budget mensuel)
-- ---------------------------------------------------------------------------
create table ai_usage (
  id                    bigserial primary key,
  at                    timestamptz not null default now(),
  model                 text not null,
  purpose               text not null,
  input_tokens          integer not null default 0,
  output_tokens         integer not null default 0,
  cache_read_tokens     integer not null default 0,
  cache_write_tokens    integer not null default 0,
  cost_usd              numeric(12, 6) not null default 0
);
create index ai_usage_at_idx on ai_usage (at desc);
