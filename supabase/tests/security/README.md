# Tests de seguridad (pgTAP) — Etapa 0

Estos ficheros codifican la **matriz de permisos** (`docs/security/permissions-matrix.md`) y
las mitigaciones del **modelo de amenazas** (`docs/security/threat-model.md`).

## Estado: tolerantes / dormidos

`db-backend` **todavía no ha creado el esquema**. Cada test detecta si existen las tablas que
necesita y, si no, **se omite sin fallar** (patrón `\gset` + `\if` de psql). Así la CI sigue
verde en la Etapa 0 temprana. Cada test **se activa solo** en cuanto `db-backend` cree las
tablas correspondientes. No hay que editar los tests para activarlos.

## Importante para `devops` (CI)

El runner actual (`.github/workflows/ci.yml`) recorre **`supabase/tests/*.sql`**, que **no**
incluye este subdirectorio. Para que estos tests se ejecuten hay que ampliar el glob a
`supabase/tests/**/*.sql` (o añadir `supabase/tests/security/*.sql`). Petición detallada en
`docs/requests/devops.md`. Hasta entonces quedan como especificación ejecutable local.

Para correrlos a mano contra una base con pgTAP:

```sh
psql -v ON_ERROR_STOP=1 -f supabase/tests/security/00_rls_enabled.sql
# …etc. El orden no importa; cada fichero es independiente y hace ROLLBACK.
```

## Inventario

| Fichero | Amenaza / regla | Se activa cuando existe |
| --- | --- | --- |
| `00_rls_enabled.sql` | T-06 · RLS en todas las tablas privadas | cualquier tabla en `app/health/billing/community/private` |
| `01_no_grants_anon_authenticated.sql` | T-06 · sin privilegios directos a `anon`/`authenticated` | ídem |
| `02_api_only_exposed.sql` | T-06 · solo `api` expuesto; pg_graphql off | esquema `api` |
| `03_two_box_isolation.sql` | T-01/T-04 · aislamiento multi-box | `app.boxes`, `app.box_members`, `app.results` |
| `04_health_consent.sql` | T-01 · salud con consentimiento y coach que atiende | `health.health_flags`, `health.coach_view`, `private.consents` |
| `05_role_escalation.sql` | T-05 · sin escalada de rol | `app.box_members` |
| `06_waitlist_bypass.sql` | T-02 · sin salto de lista de espera | `app.bookings`, RPC `book_class` |
| `07_audit_log_append_only.sql` | auditoría append-only | `private.audit_log` |

## Cómo escribir un test tolerante (patrón)

```sql
\set ON_ERROR_STOP on
SELECT (to_regclass('health.health_flags') IS NOT NULL) AS ready \gset
\if :ready
  BEGIN;
  CREATE EXTENSION IF NOT EXISTS pgtap;
  SELECT plan( N );
  -- …asserts…
  SELECT * FROM finish();
  ROLLBACK;
\else
  \echo 'SKIP <fichero>: esquema de db-backend aun no existe (Etapa 0).'
\endif
```

## Pendiente (necesita staging desplegado)
- Webhooks (T-03), Storage (T-04), GoTrue/sesiones (T-07), Realtime (T-08): requieren el
  stack desplegado y van en `tests/security/` del lado de app/Edge o en el pentest. Peticiones
  en `docs/requests/devops.md`.
- Cobertura al 100 % de la matriz y escaneo OWASP ZAP: cuando exista el esquema real y
  `devops` despliegue staging (puerta de la Etapa 1).
