# ADR-0008: Modelo de acceso a datos (esquema `api`, RPC, Edge Functions, idempotencia, multi-box)

- Estado: Aceptada
- Fecha: 2026-12-18
- Decididor: Tony (propietario del proyecto), propuesto por `architect`

## Contexto

Todos los agentes necesitan una sola forma de leer y escribir datos. El spec fija que la
app y la web usan `supabase-js` con RLS y que no hay API REST propia salvo Edge Functions,
pero no consolida en un único sitio **cómo** se accede: qué esquema se expone, cuándo se usa
una RPC frente a una Edge Function, cómo se evita la duplicación en reintentos offline y cómo
se resuelve el rol en un sistema multi-box. ADR-0002 ya fijó esquemas privados + solo `api`
expuesto con RLS en todas las tablas; esta ADR formaliza el modelo de acceso completo encima
de esa base.

## Opciones consideradas

1. **API REST/Node propia por delante de Postgres.** Más código, otra superficie que
   mantener y asegurar, y duplica lo que PostgREST + RLS ya dan. Descartada.
2. **`supabase-js` directo contra tablas en `public` con RLS.** Simple, pero mayor
   superficie y lógica de concurrencia repartida por el cliente. Descartada (coherente con
   ADR-0002).
3. **`supabase-js` contra el único esquema `api`, con RPC para concurrencia y Edge
   Functions solo para terceros.** Elegida.

## Decisión

- **Superficie única:** la app y la web usan `supabase-js` contra el **único esquema expuesto
  por PostgREST, `api`** (vistas y funciones `security definer` sobre los esquemas privados
  `app`, `health`, `billing`, `community`, `private`). **RLS activado en todas las tablas**,
  también en las privadas (defensa en profundidad). **No hay API REST propia**; la única
  superficie HTTP adicional son las Edge Functions.
- **RPC vs Edge Functions:**
  - **RPC de Postgres** (`security definer`, transaccional) para **toda operación multi-fila
    o con concurrencia**: reservar, lista de espera, publicar WOD, cerrar una tanda, mover
    plazas. Usa bloqueos (`for update`, advisory locks) dentro de la misma transacción.
  - **Edge Functions (Deno)** solo para **servicios externos** (Stripe, tiendas, Strava,
    APNs/FCM) y **webhooks entrantes**. Leen secretos de entorno/Vault y escriben con
    `service_role`.
- **Idempotencia:** toda escritura que venga del móvil lleva `client_op_id` (uuid) generado
  en el dispositivo; índice único sobre `(client_op_id)` (o `(box_id, client_op_id)`). Las
  RPC, si ya existe la operación, devuelven el resultado previo sin repetir el efecto. La
  cola offline reintenta con el mismo `client_op_id`.
- **Multi-box:** todo dato de box lleva `box_id`; RLS y vistas `api` filtran por él. El rol
  se lee de `box_members` con funciones `security definer` (p. ej. `api.current_box_role`)
  **cacheadas en el JWT** mediante un **hook de acceso** (custom access token hook de
  GoTrue). Visibilidad: un profesional solo ve pacientes de su centro que atiende; un socio
  solo ve lo suyo y lo de su box que le toca.

## Consecuencias

- `db-backend` crea el esquema `api` (vistas + RPC `security definer` con `search_path`
  fijado y `grant execute` restringido) y el hook de acceso; expone `PGRST_DB_SCHEMAS=api`.
- Los contratos de épica (`docs/contracts/<epica>.md`) describen cada RPC (firma + errores),
  cada Edge Function (método/ruta/cuerpo/respuesta en Zod) y los eventos de Realtime.
- La CI bloquea tablas sin RLS y secretos (puertas de `devops`).
- La lógica con riesgo de carrera vive en Postgres, no en el cliente ni en Edge Functions.
- Los clientes nunca ven las tablas privadas; cualquier dato nuevo expuesto requiere una
  vista/función en `api`.

## Alternativas descartadas

Ver §Opciones: API propia (sobrecoste y superficie) y `public`+RLS (mayor superficie,
concurrencia en cliente).
