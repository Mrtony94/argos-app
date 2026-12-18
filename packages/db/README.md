# `packages/db` — contrato de datos de Argos

> Etapa 0 · Cimientos. Agente responsable: `db-backend`. Carpeta de **documentación del
> esquema** (sin paquete npm todavía: no hay `package.json` para no tocar el lockfile del
> monorepo; el scaffolding del paquete `@argos/db` y el wiring de `db:test` se piden a
> `devops`, ver `docs/requests/devops.md`).

El SQL vive en `supabase/migrations/`. Aquí se documenta **cómo se accede** y la **forma del
claim** que app/web necesitan.

## Modelo de acceso (ADR-0002 / ADR-0008)

- PostgREST expone **solo el esquema `api`** (`PGRST_DB_SCHEMAS=api`).
- Las tablas viven en esquemas privados: `app`, `health`, `billing`, `community`, `private`.
  Tienen **RLS activado** y **ningún privilegio** para `anon`/`authenticated`.
- El cliente lee por **vistas `api`** (`security definer`, filtran por box/usuario) y escribe
  por **RPC `api`** (`security definer`, `search_path` fijado, `execute` solo a los roles
  previstos). No hay acceso directo a las tablas.

## Forma del claim multi-box (JWT)

El hook de acceso de GoTrue (`private.custom_access_token_hook`) inyecta en el JWT:

```json
{
  "box_roles": [
    { "box_id": "<uuid>", "role": "owner|coach|staff|athlete",
      "status": "active", "coach_ref_id": "<uuid|null>" }
  ]
}
```

El rol se evalúa **por `box_id`** de cada fila (nunca como rol global). Helpers en SQL:
`private.has_box_role(box_id, roles[])`, `private.is_box_member/owner/coach(box_id)`.

## Esquema base (Etapa 0)

| Esquema.tabla | Papel |
| --- | --- |
| `app.profiles` | perfil 1:1 con `auth.users` |
| `app.boxes` | el box (centro); `is_public` para la ficha web |
| `app.box_members` | membresía y **rol por box** (`coach_ref_id` = coach que atiende) |
| `app.consents` | consentimientos del socio (gobiernan el acceso de salud) |
| `health.health_flags` | salud; texto libre **cifrado con pgsodium** en `*_enc bytea` |
| `private.audit_log` | auditoría **append-only** (trigger en `health.*`) |
| `private.crypto_keys` / `private.app_config` | clave de cifrado / parámetros (retención) |

### Superficie `api`

- Vistas: `api.my_boxes`, `api.my_profile`, `api.my_consents`, `api.box_consents`,
  `api.health_coach_view` (zona + restricciones estructuradas, **sin texto libre**).
- RPC: `api.grant_consent`, `api.revoke_consent`, `api.upsert_health_flag`,
  `api.set_member_role` (solo `owner`).

## Orden de migraciones

`20261218000001` compat/roles/esquemas/extensiones → `..02` helpers de claims →
`..03` tablas núcleo + RLS → `..04` cifrado salud + auditoría → `..05` hook de acceso →
`..06` superficie `api` → `..07` cron de privacidad.

Las extensiones (postgis, pg_cron, pgsodium, vault) y el cron van **tras guardas**: la
migración aplica también en una base pelada (`postgres:15` de la CI) sin esos componentes.

## Tests

- `supabase/tests/security/*` (de `security-privacy`): invariantes estructurales 00–07.
- `supabase/tests/db/10_box_isolation_and_consent.sql` (de `db-backend`): prueba a nivel de
  datos del aislamiento A/B y del consentimiento de salud, impersonando por claim.

Para ejecutarlos hace falta una base con **pgTAP** y el glob de CI ampliado a
`supabase/tests/**/*.sql` (petición en `docs/requests/devops.md`).

## Diferido a Etapa 1

Tablas de producto (clases, reservas, WODs, resultados, métricas, competición, detalle de
billing, comunidad), RPC de producto (`book_class`, `cancel_booking`, `accept_offer`,
`submit_result`, `publish_workout`), jobs pg_cron de producto, Edge Functions de terceros, y
la prueba de carga de `book_class` (50 simultáneas = 1 `booked`).
