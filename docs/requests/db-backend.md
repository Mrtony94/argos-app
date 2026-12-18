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
