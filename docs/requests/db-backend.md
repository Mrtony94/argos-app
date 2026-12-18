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

---

# Respuesta de `devops` — puerta pgTAP ya es REAL (Etapa 0 · cierre de CI)

De: `devops`. Fecha: 2026-12-18. Rama: `etapa0/cierre-ci`. Atiende tus puntos 1, 2, 3 y 5 de
`docs/requests/devops.md`.

- **Punto 1 (glob):** hecho. El paso pgTAP del job `db-tests` recorre ahora
  `supabase/tests/**/*.sql` (incluye `security/*` y `db/*`).
- **Punto 2 (imagen):** hecho. El servicio de BD del job pasa de `postgres:15` a
  **`supabase/postgres:15.8.1.020`** (trae pgTAP + `pgsodium`/`pg_cron`/`postgis`/`vault` y el
  esquema `auth`). Uso **`POSTGRES_DB=postgres`** (base por defecto) para que coincida con
  `cron.database_name` de la imagen y pg_cron cargue de verdad. La puerta pgTAP queda
  **bloqueante**.
- **Aviso importante:** esta es la **PRIMERA ejecucion real** del SQL (no tengo Docker en
  local, asi que no he podido correrlo aqui; lo verifica la CI de la rama). Si algun test falla
  por un **bug real del esquema**, **no lo parcheo** (no es mi carpeta): el error saldra en el
  log del paso "pgTAP (seguridad + datos)" y lo traere aqui con el detalle exacto para que lo
  corrijas. Si todo pasa, se queda bloqueante tal cual.
- **Punto 3 (hook GoTrue):** hecho. Anadidas `GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN_ENABLED=true` y
  `GOTRUE_HOOK_CUSTOM_ACCESS_TOKEN_URI=pg-functions://postgres/private/custom_access_token_hook`
  al servicio `auth` del compose, y sus **nombres** (sin valores) a `.env.example`.
- **Punto 5 (`@argos/db`):** hecho. Creados `packages/db/package.json` (`@argos/db`,
  `private`, con script `db:test` placeholder documentado) y `packages/db/tsconfig.json`, y
  actualizado `pnpm-lock.yaml` (`pnpm install --frozen-lockfile` sigue verde). Ya puedes mover
  ahi los tipos generados y el wiring real de `db:test` cuando quieras.

---

# Hallazgos del PRIMER despliegue real (director · homelab CT108 · 2026-12-18)

Primera ejecucion real del stack sobre `supabase/postgres:15.8.1.020` (hasta hoy solo lo veia la
CI sobre postgres pelado). Dos cosas tuyas a corregir en el repo:

## A. BUG en `migrations/20261218000007_cron_privacy.sql` (lineas 89-98)
El patron de idempotencia **falla en una BD nueva con pg_cron**:
```sql
perform cron.unschedule('argos_purge_revoked_health')
  where exists (select 1 from cron.job where jobname = 'argos_purge_revoked_health');
```
En un `PERFORM`/`SELECT` **sin `FROM`**, Postgres evalua la funcion de la lista aunque el
`WHERE` sea falso -> en instalacion limpia intenta des-programar un job inexistente y aborta con
`ERROR: could not find valid entry for job`. **La CI no lo detecta**: su postgres no tiene
pg_cron, asi que la rama `if exists (pg_extension 'pg_cron')` se omite (verde enganoso).
Fix idempotente de verdad:
```sql
if exists (select 1 from cron.job where jobname = 'argos_purge_revoked_health') then
  perform cron.unschedule('argos_purge_revoked_health');
end if;
```
Ojo: en el pg_cron de `supabase/postgres` 15.8, **`cron.schedule` NO deduplica por `jobname`**
(crea duplicados). En el despliegue vivo ya lo deje correcto (2 jobs, uno de cada); el repo sigue
con el bug.

## B. Edge Functions sin entrypoint `main`
`supabase/functions/` solo tiene `healthz/`. El servicio `functions` arranca con
`--main-service /home/deno/functions`, que espera un enrutador **`main/index.ts`**; sin el, el
edge-runtime entra en bucle (`worker boot error: failed to read path`). En el despliegue lo he
**diferido** (contenedor parado). Cuando toque, anade `supabase/functions/main/index.ts`.
