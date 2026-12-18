# Matriz de permisos — rol × esquema/tabla × operación (diseño)

> **Estado: diseño de la Etapa 0.** `db-backend` aún no ha creado el esquema; esta matriz
> **guía** las políticas RLS, las vistas y las RPC del esquema `api`, y la codifican los
> tests de `supabase/tests/security/`. Referencias: ADR-0002, ADR-0008,
> `docs/architecture/overview.md`, spec §«Seguridad frente a ataques» (puntos 1 y 4).
>
> Regla madre: **nadie toca las tablas directamente.** El cliente solo habla con el esquema
> `api` (vistas `security_invoker=true` + RPC `security definer`). Las tablas privadas tienen
> **RLS activado igualmente** y **todos los privilegios revocados** a `anon`/`authenticated`.

## 1. Roles

| Rol | Origen | Ámbito |
| --- | --- | --- |
| `anon` | sin sesión | Solo contenido público y RPC de registro/consulta pública |
| `authenticated` | cualquier sesión válida | Rol base de Postgres; el rol **de box** va en el JWT |
| `athlete` | `box_members.role` (claim en JWT) | Solo lo suyo y lo de su box que le toca |
| `coach` | `box_members.role` | Su box; salud solo de socios que atiende (`coach_ref_id`) y con consentimiento |
| `staff` | `box_members.role` | Su box, gestión operativa; **sin** datos de salud |
| `owner` | `box_members.role` | Su box completo (incluye billing del box) |
| `admin` | claim de plataforma | Operaciones de plataforma `/admin`; **sin** «entrar como usuario» |
| `service_role` | Edge Functions / cron | Omite RLS; solo en servidor; único que escribe `billing.*` |

Notas de multi-box:
- Un `user_id` puede ser `athlete` en el box A y `coach` en el box B. El rol **se evalúa por
  `box_id`** mediante el claim cacheado en el JWT (hook de acceso de GoTrue, ADR-0008). Toda
  política RLS compara contra el `box_id` de la fila, nunca contra un rol global.
- «Lo de su box que le toca» (socio): sus reservas, sus resultados, el WOD publicado de su
  box, la comunidad de su box según `audience`. «Pacientes que atiende» (coach):
  `box_members.coach_ref_id = auth.uid()`.

## 2. Convenciones de la matriz
- Operaciones: **S** (SELECT/leer), **I** (INSERT), **U** (UPDATE), **D** (DELETE).
- `vía api`: la operación **no** se hace sobre la tabla, sino por **vista `api`** (lectura) o
  **RPC `api`** (escritura). El privilegio directo sobre la tabla es **ninguno** para roles
  de cliente.
- `propio`: solo filas donde `user_id = auth.uid()`.
- `box`: solo filas con un `box_id` del que el usuario es miembro, con el rol indicado.
- `atiende`: además `coach_ref_id = auth.uid()`.
- `—`: sin acceso. `RLS` = la columna/fila la filtra la política aunque la tabla se expusiera.

## 3. Matriz por esquema

### 3.1 `app` — boxes, membresía, clases, reservas, WODs, resultados, métricas, competición

| Tabla | anon | athlete | coach | staff | owner | admin | service_role |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `boxes` | S público (vista) | S box | S box | S box | S/U box | S/U/D | todo |
| `box_members` | — | S propio + compañeros de su box (vista reducida) | S box | S box | S box + **I/U/D vía RPC** (altas/bajas/rol) | S/U/D | todo |
| `class_types` | S público | S box | S box | S box | S/I/U/D box (vía RPC) | S | todo |
| `class_sessions` | S público (horario) | S box | S/I/U box (vía RPC) | S/I/U box | S/I/U/D box | S | todo |
| `bookings` | — | S propio · **I/U solo vía RPC** (`book_class`,`cancel_booking`,`accept_offer`) | S box (lista de clase) | S box | S box | S | todo |
| `workouts` | — | S box (solo `publish_at<=now`) | S/I/U box (vía RPC `publish_workout`) | — | S/I/U/D box | S | todo |
| `workout_blocks` / `block_targets` | — | S box (del WOD publicado) | S/I/U box (vía RPC) | — | S/I/U/D box | S | todo |
| `personal_targets` | — | S propio | S box (de sus socios) | — | S box | S | todo (lo calcula RPC) |
| `results` | — | S/I/U propio (vía RPC `submit_result`) · S box si `published` | S box | — | S box | S | todo |
| `result_sets` | — | S/I propio (vía RPC) | S box | — | S box | S | todo |
| `class_ratings` | — | S/I/U propio (vía RPC) | S box (agregado) | S box | S box | S | todo |
| `athlete_metrics` | — | S/I/U propio (vía RPC) | S box atiende | — | S box | S | todo |
| `load_entries` | — | S/I/U propio (vía RPC) | S box atiende | — | S box | S | todo |
| `leagues`/`seasons`/`divisions`/`events`/`event_tests`/`heats` | S público según evento | S box/evento | S box | S box | S/I/U/D box | S | todo |
| `teams`/`entries`/`scores`/`score_validations`/`box_standings` | S público (ranking publicado) | S propio + público | S box (validar scores vía RPC) | S box | S box | S | todo |

### 3.2 `health` — salud (máxima sensibilidad)

| Tabla / vista | anon | athlete | coach | staff | owner | admin | service_role |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `health_flags` | — | S/I/U/D **propio** (vía RPC) | **—** (solo `coach_view`) | **—** | **—** (solo `coach_view` si también coach) | **—** | todo (cron de borrado) |
| `checkins` | — | S/I/U propio | — | — | — | — | todo |
| `health_questionnaires` | — | S/I/U propio | — | — | — | — | todo |
| **vista `health.coach_view`** (zona + restricciones, **sin notas**) | — | — | **S box + atiende + consentimiento vigente** | — | **S box + consentimiento** | — | todo |
| documentos clínicos (Storage + metadatos) | — | S/I/U/D propio | S si compartido + consentimiento (registro de apertura) | — | — | — | todo |

Reglas duras de `health`:
- Texto libre (`avoid`, `allowed`, notas) **cifrado con pgsodium**; la vista del coach **no**
  lo devuelve.
- Toda lectura/escritura de `health.*` deja rastro en `private.audit_log` (trigger) y dispara
  la alerta de seguridad.
- El acceso del coach cae **inmediatamente** si el socio revoca el consentimiento, se va del
  box o deja de ser atendido por ese coach.
- Revocar el consentimiento de salud borra `health.*` del socio en ese box en **< 24 h**
  (cron). Retención clínica: **5 años** desde el alta del proceso, luego borrado.

### 3.3 `billing` — tarifas, membresías, recibos, Stripe, IBAN, suscripciones

| Tabla | anon | athlete | coach | staff | owner | admin | service_role |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `plans`/tarifas del box | S público (precios) | S box | S box | S box | S/I/U/D box (vía RPC) | S | todo |
| `memberships` | — | S **propio** | — | S box (operativa, sin datos de pago sensibles) | S box | S | todo |
| `invoices`/recibos | — | S **propio** | — | S box (importe/estado) | S box | S | todo |
| `stripe_refs` / `mandates` / IBAN | — | — (solo gestiona por Edge+Stripe) | — | — | S box (referencias, no datos de tarjeta) | — | **I/U/D solo service_role** |
| `app_subscriptions` | — | S propio | — | — | S box | S | todo |

Reglas duras de `billing`:
- **Todas las escrituras** vienen de **Edge Functions con `service_role`** tras **verificar
  firma** del webhook (Stripe/tiendas). El cliente **nunca** escribe `billing`.
- Datos de tarjeta/IBAN: solo **referencias** de Stripe; nunca el PAN. Cambio de IBAN por
  SetupIntent; el mandato antiguo se desactiva al confirmar el nuevo.
- Cada cambio deja rastro en `private.audit_log`.

### 3.4 `community` — posts, reacciones, comentarios, notificaciones, seguimiento

| Tabla | anon | athlete | coach | staff | owner | admin | service_role |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `posts` | S si `audience=public` | S según `audience` + box · I/U/D **propio** (vía RPC) | S box | S box | S box · D (moderación vía RPC) | S/D (moderación) | todo |
| `post_tags` | hereda de post | hereda | hereda | hereda | hereda | hereda | todo |
| `reactions` | — | S · I/D propio (incl. reacción a sesión, vía RPC) | S | S | S | S | todo |
| `comments` | S si post público | S · I/U/D propio · S del hilo visible | S box | S box | D (moderación) | S/D | todo |
| `notifications` | — | S/U **propio** (marcar leído) | S propio | S propio | S propio | S | **I solo service_role/cron** |
| `follows` | — | S/I/D propio | S/I/D propio | S/I/D propio | S/I/D propio | S | todo |
| `milestones` | — | S propio + público del box | S box | S box | S box | S | todo (los calcula cron) |

Reglas duras de `community`:
- Texto de posts/comentarios **plano**, mostrado **escapado** (sin HTML) → anti-XSS.
- Visibilidad por `audience` (`public`/`box`/`followers`/`private`) y por `box_id`.
- Límites por minuto, botón de denuncia y bloqueo de usuarios (moderación, Etapa 3).

### 3.5 `private` — auditoría, colas, consentimientos, funciones internas

| Tabla | anon | athlete | coach | staff | owner | admin | service_role |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `audit_log` (solo añadir) | — | — | — | — | — | S (vía vista `api` de auditoría, propio box) | **I** (trigger) · nunca U/D |
| `consents` | — | S/I/U **propio** (otorgar/revocar vía RPC) | — | — | S box (qué consintió el socio: tipo/versión/fecha, **no** el contenido) | S | todo |
| colas de notificación / jobs de export/borrado | — | — | — | — | — | — | **todo** (cron/Edge) |
| funciones auxiliares | — | — | — | — | — | — | internas |

Reglas duras de `private`:
- Sin acceso de cliente salvo lo expuesto explícitamente por `api` (consentimientos propios,
  vista de auditoría del box para `owner`/`admin`).
- `audit_log` es **append-only**: sin `UPDATE`/`DELETE` para ningún rol (ni `service_role` en
  operación normal); garantizado por política + revocación de privilegios.

## 4. Reglas transversales (invariantes que verifican los tests)
1. **Ninguna tabla privada** concede S/I/U/D directo a `anon` o `authenticated`
   (`01_no_grants_anon_authenticated.sql`).
2. **Toda tabla privada tiene RLS activado** (`00_rls_enabled.sql`, además de la puerta
   `infra/ci/rls-check.sql`).
3. **PostgREST expone solo `api`** y `pg_graphql` está desactivado si no se usa
   (`02_api_only_exposed.sql`).
4. **Aislamiento multi-box:** ningún rol de box lee filas de otro `box_id`
   (`03_two_box_isolation.sql`).
5. **Salud con consentimiento:** `coach_view` solo devuelve filas con consentimiento vigente y
   coach que atiende (`04_health_consent.sql`).
6. **Sin escalada de rol:** el socio no puede cambiar su `role` en `box_members`
   (`05_role_escalation.sql`).
7. **Sin salto de lista de espera:** sin INSERT/UPDATE directo sobre `bookings`
   (`06_waitlist_bypass.sql`).
8. **Auditoría append-only** (`07_audit_log_append_only.sql`).

## 5. Petición a `db-backend`
La implementación de RLS, vistas `api`, RPC `security definer` (con `search_path` fijado y
`grant execute` restringido), hook de acceso y triggers de auditoría según esta matriz se
detalla en `docs/requests/db-backend.md`.
