# Peticion a `db-backend` — de `devops` (Etapa 0 · Cimientos)

De: `devops`. Fecha: 2026-12-18.
Contexto: he montado el andamiaje de infraestructura (`infra/`, CI, workspace). Varias piezas
esperan ficheros que son TUYOS (no escribo en `supabase/`). Resumen de lo que necesito:

## 1. Migraciones (`supabase/migrations/*.sql`)

- Esquemas privados `app`, `health`, `billing`, `community`, `private` + esquema `api`
  (vistas y funciones `security definer`), segun ADR-0002/0008.
- **RLS activado en TODAS las tablas** de los esquemas privados. La CI tiene una puerta que
  **falla** si una tabla privada no tiene RLS (`infra/ci/rls-check.sql`). Los esquemas que
  comprueba son exactamente: `app, health, billing, community, private`. Si usas otro nombre
  de esquema privado, avisame para actualizar la puerta.
- Extensiones: PostGIS, `pg_cron`, Vault. Nota: en el compose, Postgres arranca con
  `shared_preload_libraries=pg_cron,pg_stat_statements` y `cron.database_name=${POSTGRES_DB}`.
- **Hook de acceso** (custom access token de GoTrue) que cachea rol/box en el JWT
  (ADR-0008 §multi-box). Si necesita configuracion extra en GoTrue (variables de entorno),
  dime cuales y las anado al compose/`.env.example`.
- Roles esperados por el stack: `anon`, `authenticated`, `authenticator`,
  `supabase_auth_admin`, `supabase_storage_admin`, `supabase_admin` (los usan auth/rest/
  storage/realtime/meta en `infra/compose/docker-compose.yml`). Crea/garantiza los que falten.

## 2. PostgREST expone solo `api`

- El servicio `rest` arranca con `PGRST_DB_SCHEMAS=api`. Asegura que todo lo que deba ver el
  cliente este en `api` (vistas/funciones), nunca en las tablas privadas.

## 3. Edge Functions (`supabase/functions/`)

- El servicio `functions` monta `supabase/functions` y arranca con `--main-service`. Deja al
  menos la estructura que esperas (p. ej. una funcion de salud) cuando empieces; hoy la carpeta
  esta vacia con `.gitkeep` y el stack tolera que no haya funciones aun.

## 4. Tests pgTAP (`supabase/tests/*.sql`)

- La CI los ejecuta si existen (crea `pgtap` y corre cada `.sql`). Hoy es placeholder que no
  falla. Anade los tests de RLS por rol (un profesional solo ve pacientes de su centro; un
  socio solo lo suyo) cuando toque.

## Notas

- He creado `supabase/migrations/`, `supabase/functions/` y `supabase/tests/` con `.gitkeep`
  solo para que el compose pueda montarlas y la CI recorrerlas. **El contenido es tuyo.**
- Si algo de GoTrue/PostgREST/Realtime/Storage necesita variables que no estan en
  `/.env.example`, dimelo y las agrego (sin valores).

---

# Peticion de `security-privacy` (Etapa 0 · Cimientos)

De: `security-privacy`. Fecha: 2026-12-18.
Fuente: `docs/security/permissions-matrix.md`, `docs/security/threat-model.md`,
`docs/security/privacy.md`. Implementa el esquema **segun esta matriz**; mis tests pgTAP en
`supabase/tests/security/` la verifican (hoy dormidos, se activan solos con tus tablas).

## 1. Esquemas y RLS
- Esquemas privados `app, health, billing, community, private` + `api` (vistas + RPC).
- **RLS activado en TODAS las tablas** privadas (puerta CI `infra/ci/rls-check.sql`).
- **`revoke all` a `anon` y `authenticated`** sobre tablas/vistas privadas; nada de USAGE a
  esos roles sobre esquemas privados. El cliente accede **solo por `api`**.

## 2. Vistas y RPC de `api`
- Vistas `security_invoker=true`; RPC `security definer` con `set search_path=''` (o nombres
  cualificados), `revoke execute from public` y `grant execute` solo a los roles previstos.
- RPC minimas que la matriz asume por nombre (confirma firmas en el contrato de cada epica):
  `api.book_class`, `api.cancel_booking`, `api.accept_offer`, `api.submit_result`,
  `api.publish_workout`, `api.grant_consent`, `api.revoke_consent`,
  `api.request_data_export`, `api.request_account_deletion`. Vista de lectura de resultados
  (`api.my_results`/`api.results`) y vista de salud del coach (`health.coach_view` o
  `api.health_coach_view`). Si cambias algun nombre, avisame para ajustar los tests 03/04/06.

## 3. Multi-box y hook de acceso (ADR-0008)
- Rol/box cacheados en el JWT por el **hook de acceso** de GoTrue. Documenta la **forma exacta
  del claim** (clave y estructura) para poder escribir los pgTAP por rol a nivel de datos.
- Toda politica evalua el rol **por `box_id`** de la fila, no un rol global.
- Reglas de visibilidad: socio = lo suyo + lo de su box; coach = su box y, en salud, solo
  socios que atiende (`box_members.coach_ref_id = auth.uid()`) **con consentimiento vigente**.

## 4. Salud (`health`)
- Texto libre (`avoid`, `allowed`, notas) **cifrado con pgsodium**; `coach_view` **no** lo
  expone (lo comprueba el test 04).
- **Trigger de auditoria** en `health.*` y `billing.*` → `private.audit_log` (append-only).
- Cron: revocar consentimiento de salud borra `health.*` del socio en ese box en **< 24 h**;
  retencion clinica **5 anos** desde el alta (parametrizable por CCAA).

## 5. `private`
- `private.audit_log` **append-only**: sin `UPDATE`/`DELETE` para ningun rol (test 07).
- `private.consents` (o `app.consents`): tipo, version, granted_at, revoked_at, box_id,
  user_id; el socio gestiona los suyos por RPC; `owner` ve que consintio, no el contenido.

## 6. Escrituras sensibles
- `bookings`: sin INSERT/UPDATE directo de cliente; solo por RPC (test 06).
- `box_members.role`: sin UPDATE/INSERT/DELETE directo; cambios por RPC que exige `owner` (test 05).
- `billing.*`: escrituras **solo `service_role`** desde Edge Functions tras verificar firma.

## 7. Superficie minima
- `PGRST_DB_SCHEMAS=api`. `pg_graphql` desactivado si no se usa (lo comprueba el test 02).
