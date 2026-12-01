-- JARVIS — Le cerveau, c'est Claude (forfait Max de Hamza, aucun coût en plus).
--
-- L'application n'appelle aucune IA. C'est Claude (le projet JARVIS sur claude.ai)
-- qui lit et écrit dans cette base, via le connecteur Supabase.
-- Pour que chaque écriture reste propre (historique des versions, journal des actions),
-- Claude passe par les fonctions ci-dessous au lieu d'écrire directement dans les tables.
-- Mode d'emploi pour Claude : docs/JARVIS.md

-- ---------------------------------------------------------------------------
-- RAPPORTS DE JARVIS (rapport du matin, bilan, note) affichés dans l'application
-- ---------------------------------------------------------------------------
create table briefings (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null default 'note' check (kind in ('morning', 'weekly', 'alert', 'note')),
  title      text not null check (length(title) between 1 and 200),
  body       text not null check (length(body) between 1 and 20000),
  author     text not null default 'jarvis',
  created_at timestamptz not null default now()
);
create index briefings_created_idx on briefings (created_at desc);

-- ---------------------------------------------------------------------------
-- MÉMOIRE
-- ---------------------------------------------------------------------------

-- Retenir un fait. Renvoie son identifiant.
create function jarvis_remember(
  p_content  text,
  p_category text,
  p_status   text,
  p_source   text,
  p_project  text default null,
  p_actor    text default 'jarvis'
) returns uuid
language plpgsql as $$
declare
  v_id uuid;
  v_content text := btrim(p_content);
  v_project text := nullif(lower(btrim(coalesce(p_project, ''))), '');
begin
  if v_content = '' then raise exception 'Un fait ne peut pas être vide.'; end if;
  insert into memory_facts (content, category, project, status, source, source_type)
  values (v_content, p_category, v_project, p_status, p_source,
          case when p_actor = 'hamza' then 'user' when p_actor like 'agent:%' then 'agent' else 'jarvis' end)
  returning id into v_id;
  insert into memory_fact_versions (fact_id, version, content, category, project, status, source, changed_by, change_reason)
  values (v_id, 1, v_content, p_category, v_project, p_status, p_source, p_actor, 'création');
  insert into action_log (actor, action, target, details)
  values (p_actor, 'memory.create', v_id::text, jsonb_build_object('category', p_category, 'status', p_status));
  return v_id;
end $$;

-- Corriger un fait (les champs laissés à null ne changent pas). L'ancienne version reste dans l'historique.
create function jarvis_update_fact(
  p_id       uuid,
  p_reason   text,
  p_content  text default null,
  p_status   text default null,
  p_category text default null,
  p_project  text default null,
  p_source   text default null,
  p_actor    text default 'jarvis'
) returns integer
language plpgsql as $$
declare
  v_row memory_facts;
begin
  if p_content is not null and btrim(p_content) = '' then raise exception 'Un fait ne peut pas être vide.'; end if;
  update memory_facts set
    content  = coalesce(btrim(p_content), content),
    status   = coalesce(p_status, status),
    category = coalesce(p_category, category),
    project  = case when p_project is null then project else nullif(lower(btrim(p_project)), '') end,
    source   = coalesce(p_source, source),
    version  = version + 1,
    updated_at = now()
  where id = p_id
  returning * into v_row;
  if not found then raise exception 'Fait introuvable : %', p_id; end if;
  insert into memory_fact_versions (fact_id, version, content, category, project, status, source, changed_by, change_reason)
  values (v_row.id, v_row.version, v_row.content, v_row.category, v_row.project, v_row.status, v_row.source, p_actor, p_reason);
  insert into action_log (actor, action, target, details)
  values (p_actor, 'memory.update', p_id::text, jsonb_build_object('reason', p_reason, 'version', v_row.version));
  return v_row.version;
end $$;

-- ---------------------------------------------------------------------------
-- TÂCHES
-- ---------------------------------------------------------------------------
create function jarvis_add_task(
  p_title    text,
  p_priority smallint default 3,
  p_due_date date default null,
  p_project  text default null,
  p_notes    text default null,
  p_assignee text default 'hamza',
  p_actor    text default 'jarvis'
) returns uuid
language plpgsql as $$
declare
  v_id uuid;
begin
  if btrim(coalesce(p_title, '')) = '' then raise exception 'Une tâche doit avoir un titre.'; end if;
  insert into tasks (title, notes, priority, due_date, project, assignee, created_by)
  values (btrim(p_title), p_notes, p_priority, p_due_date, nullif(lower(btrim(coalesce(p_project, ''))), ''), p_assignee, p_actor)
  returning id into v_id;
  insert into action_log (actor, action, target, details)
  values (p_actor, 'task.create', v_id::text, jsonb_build_object('title', btrim(p_title)));
  return v_id;
end $$;

create function jarvis_set_task_status(p_id uuid, p_status text, p_actor text default 'jarvis')
returns void
language plpgsql as $$
begin
  update tasks set status = p_status,
    completed_at = case when p_status = 'done' then now() else null end
  where id = p_id;
  if not found then raise exception 'Tâche introuvable : %', p_id; end if;
  insert into action_log (actor, action, target, details)
  values (p_actor, 'task.status', p_id::text, jsonb_build_object('status', p_status));
end $$;

-- ---------------------------------------------------------------------------
-- DÉCISIONS
-- ---------------------------------------------------------------------------
create function jarvis_record_decision(
  p_title        text,
  p_description  text,
  p_source       text,
  p_project      text default null,
  p_rationale    text default null,
  p_participants text[] default '{}',
  p_decided_on   date default null,
  p_actor        text default 'jarvis'
) returns uuid
language plpgsql as $$
declare
  v_id uuid;
begin
  if btrim(coalesce(p_title, '')) = '' or btrim(coalesce(p_description, '')) = '' then
    raise exception 'Une décision doit avoir un titre et une description.';
  end if;
  insert into decisions (title, description, rationale, project, participants, decided_on, source)
  values (btrim(p_title), btrim(p_description), p_rationale, nullif(lower(btrim(coalesce(p_project, ''))), ''),
          p_participants, coalesce(p_decided_on, current_date), p_source)
  returning id into v_id;
  insert into action_log (actor, action, target, details)
  values (p_actor, 'decision.record', v_id::text, jsonb_build_object('title', btrim(p_title)));
  return v_id;
end $$;

-- ---------------------------------------------------------------------------
-- RAPPORTS ET ACTIONS À VALIDER
-- ---------------------------------------------------------------------------
create function jarvis_post_briefing(p_title text, p_body text, p_kind text default 'note', p_actor text default 'jarvis')
returns uuid
language plpgsql as $$
declare
  v_id uuid;
begin
  insert into briefings (kind, title, body, author) values (p_kind, btrim(p_title), btrim(p_body), p_actor)
  returning id into v_id;
  insert into action_log (actor, action, target, details)
  values (p_actor, 'briefing.post', v_id::text, jsonb_build_object('kind', p_kind, 'title', btrim(p_title)));
  return v_id;
end $$;

-- Demander l'accord de Hamza avant une action sensible (e-mail, dépense, campagne...).
-- La demande apparaît dans SETTINGS > À valider. Rien n'est exécuté sans son accord.
create function jarvis_request_approval(p_kind text, p_summary text, p_payload jsonb default '{}', p_actor text default 'jarvis')
returns uuid
language plpgsql as $$
declare
  v_id uuid;
begin
  insert into pending_actions (kind, summary, payload, requested_by) values (p_kind, p_summary, p_payload, p_actor)
  returning id into v_id;
  insert into action_log (actor, action, target, details)
  values (p_actor, 'approval.request', v_id::text, jsonb_build_object('kind', p_kind));
  return v_id;
end $$;

-- ---------------------------------------------------------------------------
-- SÉCURITÉ (Supabase)
-- L'application se connecte directement à la base, jamais par l'API publique de Supabase.
-- On ferme donc cette API : aucune table ni fonction n'est accessible avec les clés « anon »
-- ou « authenticated ». La sécurité au niveau des lignes (RLS) est activée sans aucune règle,
-- ce qui bloque tout accès par l'API tout en laissant la connexion directe fonctionner.
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['memory_facts', 'memory_fact_versions', 'decisions', 'tasks', 'action_log',
                           'pending_actions', 'connector_state', 'briefings', 'schema_migrations'] loop
    if to_regclass(t) is not null then
      execute format('alter table %I enable row level security', t);
    end if;
  end loop;
  revoke execute on all functions in schema public from public;
  alter default privileges in schema public revoke execute on functions from public;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on all tables in schema public from anon, authenticated';
    execute 'revoke all on all sequences in schema public from anon, authenticated';
    execute 'revoke execute on all functions in schema public from anon, authenticated';
    -- Et pour les tables et fonctions créées plus tard.
    execute 'alter default privileges in schema public revoke all on tables from anon, authenticated';
    execute 'alter default privileges in schema public revoke all on sequences from anon, authenticated';
    execute 'alter default privileges in schema public revoke execute on functions from anon, authenticated';
  end if;
end $$;
