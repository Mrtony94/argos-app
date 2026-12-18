-- =============================================================================
-- Seed de DESARROLLO — Etapa 0 · Cimientos (minimo). Agente: db-backend.
--
-- Deliberadamente MINIMO: 2 boxes y unos pocos socios para poder probar el modelo de
-- seguridad (aislamiento multi-box, consentimiento de salud, auditoria). El dataset
-- completo ("Box Vallecas, 4 coaches, 30 socios, 2 semanas de clases") es ETAPA 1.
--
-- Este fichero NO lo aplica la CI (que solo recorre supabase/migrations/*.sql). Esta
-- pensado para `supabase db reset` / la base real supabase/postgres, donde existen
-- auth.users y pgsodium (cifrado de salud operativo).
-- =============================================================================
\set ON_ERROR_STOP on

-- Usuarios de auth (dev). En supabase/postgres auth.users admite alta minima por id/email.
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'owner.a@argos.test'),
  ('22222222-2222-2222-2222-222222222222', 'coach.a@argos.test'),
  ('33333333-3333-3333-3333-333333333333', 'athlete.a@argos.test'),
  ('44444444-4444-4444-4444-444444444444', 'owner.b@argos.test'),
  ('55555555-5555-5555-5555-555555555555', 'athlete.b@argos.test')
on conflict (id) do nothing;

insert into app.profiles (user_id, display_name) values
  ('11111111-1111-1111-1111-111111111111', 'Owner A'),
  ('22222222-2222-2222-2222-222222222222', 'Coach A'),
  ('33333333-3333-3333-3333-333333333333', 'Athlete A'),
  ('44444444-4444-4444-4444-444444444444', 'Owner B'),
  ('55555555-5555-5555-5555-555555555555', 'Athlete B')
on conflict (user_id) do nothing;

-- Dos boxes independientes (prueba de aislamiento A/B).
insert into app.boxes (id, slug, name) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'box-a', 'Box A'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'box-b', 'Box B')
on conflict (id) do nothing;

-- Membresias. El atleta A es atendido por el coach A (coach_ref_id).
insert into app.box_members (box_id, user_id, role, status, coach_ref_id) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'owner',   'active', null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'coach',   'active', null),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', 'athlete', 'active', '22222222-2222-2222-2222-222222222222'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '44444444-4444-4444-4444-444444444444', 'owner',   'active', null),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '55555555-5555-5555-5555-555555555555', 'athlete', 'active', null)
on conflict (box_id, user_id) do nothing;

-- Atleta A consiente el acceso de salud de su coach en Box A.
insert into app.consents (user_id, box_id, type, version, granted_at) values
  ('33333333-3333-3333-3333-333333333333', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'health_coach', '2026-12', now())
on conflict (user_id, box_id, type) do nothing;

-- Un flag de salud del atleta A con texto libre CIFRADO (requiere pgsodium).
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pgsodium') then
    insert into health.health_flags (user_id, box_id, zone, severity, has_restrictions,
                                      avoid_enc, allowed_enc)
    values ('33333333-3333-3333-3333-333333333333',
            'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
            'hombro', 'restriction', true,
            private.health_encrypt('press estricto por encima de la cabeza'),
            private.health_encrypt('press con mancuerna hasta hombro'))
    on conflict (user_id, box_id, zone) do nothing;
  else
    raise notice 'Seed: pgsodium no disponible; se omite el flag de salud cifrado.';
  end if;
end $$;
