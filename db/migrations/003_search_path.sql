-- Sécurité : chaque fonction de JARVIS utilise un search_path fixe
-- (recommandation du conseiller de sécurité Supabase). Sans effet sur leur comportement.
alter function jarvis_remember(text, text, text, text, text, text) set search_path = public;
alter function jarvis_update_fact(uuid, text, text, text, text, text, text, text) set search_path = public;
alter function jarvis_add_task(text, smallint, date, text, text, text, text) set search_path = public;
alter function jarvis_set_task_status(uuid, text, text) set search_path = public;
alter function jarvis_record_decision(text, text, text, text, text, text[], date, text) set search_path = public;
alter function jarvis_post_briefing(text, text, text, text) set search_path = public;
alter function jarvis_request_approval(text, text, jsonb, text) set search_path = public;
