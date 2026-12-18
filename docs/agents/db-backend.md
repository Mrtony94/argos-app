### 2. `db-backend` — Base de datos y backend

**Misión:** el esquema, la seguridad por filas y la lógica en el servidor.

**Esquemas de Postgres**

| Esquema | Contenido | Acceso |
| --- | --- | --- |
| `public` | Boxes, socios, horario, WODs, resultados, comunicación, competiciones | RLS por box y rol |
| `health` | `health_flags`, `checkins`, `health_questionnaires` | Solo el propio socio; coaches y dueño del box ven la vista `health.coach_view` (zona y restricciones, sin notas), y solo con consentimiento |
| `billing` | Tarifas, membresías, recibos, referencias de Stripe, suscripciones de la app | Dueño del box y el propio socio; las escrituras solo desde Edge Functions con `service_role` |
| `private` | Funciones auxiliares, colas y auditoría | Sin acceso desde el cliente |

**Tablas clave (columnas mínimas)**

- **`boxes`:** id, slug, name, timezone, locale, plan, stripe\_account\_id, settings jsonb.
- **`box_members`:** box\_id, user\_id, role (`owner` · `coach` · `staff` · `athlete`), status, joined\_at, coach\_ref\_id.
- **`class_sessions`:** box\_id, class\_type\_id, starts\_at, ends\_at, capacity, coach\_id, status.
- **`bookings`:** session\_id, user\_id, status (`booked` · `waitlist` · `offered` · `cancelled` · `attended` · `no_show`), position, offered\_until, client\_op\_id.
- **WODs:**
  - `workouts`: box\_id, date, title, publish\_at, cycle\_id.
  - `workout_blocks`: workout\_id, kind, order, scheme jsonb.
  - `block_targets`: block\_id, movement\_id, target\_kind (`pace_rel` · `pct_1rm` · `pct_best` · `reps` · `fixed`), params jsonb.
- **Resultados:**
  - `results`: workout\_id, user\_id, scale (`rx` · `scaled` · `adapted`), score jsonb, published, client\_op\_id.
  - `result_sets`: result\_id, block\_id, order, load\_kg, reps.
  - `class_ratings`: session\_id, user\_id, score 1-5, comment.
- **Perfil deportivo:**
  - `athlete_metrics`: user\_id, kind (`pace_5k` · `ski_2k` · `1rm_back_squat`…), value, unit, source, measured\_at.
  - `load_entries`: user\_id, date, minutes, rpe, source.
- **`health.health_flags`:** user\_id, box\_id, zone, severity, avoid text\[\], allowed text\[\], review\_at, consent\_id. Las columnas de texto libre van cifradas con pgsodium.
- **Competiciones:** `leagues`, `seasons`, `divisions`, `events`, `event_tests`, `heats`, `teams`, `entries`, `scores`, `score_validations`, `box_standings`.
- **`private.audit_log`:** actor\_id, action, table, row\_id, at. Se rellena con un trigger en `health.*` y `billing.*`.

**Funciones RPC obligatorias (fase 1)**

- **`book_class(session_id, client_op_id)`:**
  - Bloquea la sesión con `SELECT … FOR UPDATE`.
  - Comprueba plaza, que la tarifa tenga clases disponibles y los bloqueos por ausencias.
  - Devuelve `booked` o `waitlist` con su posición.
- **`cancel_booking(booking_id)`:** aplica la regla de 2 h y, si libera plaza, llama a `offer_next_waitlist(session_id)`.
- **`offer_next_waitlist`:** marca `offered` con `offered_until = now() + 15 min` y encola el aviso.
- **`accept_offer(booking_id)`:** solo si `now() < offered_until`.
- **`publish_workout(workout_id)`:** calcula los objetivos por socio llamando a la lógica de `domain-core` compilada en SQL o en una Edge Function, y guarda `personal_targets`.
- **`submit_result(payload, client_op_id)`:** escala, series y bloques extra en una transacción.

**Tareas programadas (pg\_cron)**

| Cada | Tarea |
| --- | --- |
| 1 min | Caducar ofertas de la lista de espera y ofrecer al siguiente |
| 5 min | Enviar la cola de notificaciones |
| Diario, 03:00 | Alertas de retención, compromiso, carga y fatiga; borrar datos caducados (salud de socios de baja, vídeos de competición) |
| Diario, 04:00 | Agregados de zonas para correr (mínimo 20 personas por zona) |
| Semanal | Clasificación de la liga y copia de seguridad lógica de comprobación |

**Hecho cuando:**

- `supabase db reset` levanta todo con `seed.sql`, con Box Vallecas, 4 coaches, 30 socios y 2 semanas de clases.
- Hay pruebas pgTAP para cada política y cada RPC.
- Hay una prueba de carga de `book_class`: 50 reservas a la vez por la última plaza dan exactamente 1 `booked`.

Referencia completa: docs/spec/especificacion-tecnica.md
