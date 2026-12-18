# Arquitectura de Argos — visión general

> Documento base de la Etapa 0 · Cimientos. Describe los cinco bloques del sistema,
> cómo se llaman entre sí y las reglas transversales de acceso a datos y despliegue.
>
> **Prevalencia:** cuando este documento o el spec mencionen la nube, mandan las ADR
> `ADR-0001..0008`. El despliegue de Argos es **100 % auto-alojado** en el homelab.

## 1. Los cinco bloques

| # | Bloque | Tecnología | Papel |
|---|--------|-----------|-------|
| 1 | **App móvil** | Expo SDK estable, Expo Router, React Native (New Architecture), TanStack Query 5, Zustand, Reanimated, expo-sqlite | App del socio y modo coach. Lee/escribe por `supabase-js`. Cola offline con idempotencia. |
| 2 | **Web** | Next.js 15 (App Router, Server Components), `@supabase/ssr`, Tailwind 4, shadcn/ui, next-intl | Web pública, panel del box, panel del profesional (Nutri/Fisio) y administración. |
| 3 | **Supabase self-hosted** | Postgres 15 + PostGIS + pg_cron + Vault, GoTrue (Auth), PostgREST (expone solo `api`), Realtime, Storage, Kong (gateway), Studio, Edge Functions (Deno) | Único backend. Base de datos, auth, tiempo real, ficheros y la superficie de datos. |
| 4 | **Funciones** | RPC de Postgres (SQL/plpgsql, `security definer`) + Edge Functions (Deno/TypeScript) | Lógica de servidor. RPC para concurrencia/multi-fila; Edge Functions solo para terceros y webhooks. |
| 5 | **Servicios externos** | Stripe, App Store / Google Play, Strava, Apple Salud / Health Connect / Garmin, APNs/FCM, Telegram, GitHub | Pagos, tiendas, deporte/salud, push, alertas y código/CI. Siempre vía Edge Functions o webhooks, nunca desde el cliente con secretos. |

## 2. Diagrama de contexto

```mermaid
graph TD
  subgraph Clientes
    M[App movil Expo]
    W[Web Next.js]
  end

  subgraph Supabase self-hosted en VM Proxmox
    K[Kong gateway]
    A[GoTrue Auth]
    P[PostgREST - solo esquema api]
    R[Realtime]
    S[Storage]
    EF[Edge Functions Deno]
    subgraph Postgres 15
      API[(esquema api - vistas y RPC security definer)]
      PRIV[(esquemas privados: app health billing community private)]
      CRON[pg_cron]
      VAULT[Vault]
    end
  end

  subgraph Externos
    ST[Stripe]
    STORES[App Store / Google Play]
    STRAVA[Strava / Salud / Garmin]
    PUSH[APNs / FCM]
    TG[Telegram]
    GH[GitHub + Actions]
  end

  M -->|supabase-js JWT| K
  W -->|supabase-js + ssr JWT| K
  K --> A
  K --> P
  K --> R
  K --> S
  K --> EF
  P --> API
  API -. security definer .-> PRIV
  EF -->|service_role| API
  EF --> PRIV
  CRON --> PRIV
  EF --> ST
  EF --> STORES
  EF --> STRAVA
  EF --> PUSH
  ST -->|webhook| EF
  STORES -->|webhook server-to-server| EF
  STRAVA -->|webhook| EF
  EF -. alertas .-> TG
  GH -->|deploy / build| K
```

## 3. Modelo de acceso a datos

Regla única: **nadie toca las tablas directamente.** La app y la web usan `supabase-js`
contra el **único esquema expuesto por PostgREST: `api`**. Los datos viven en esquemas
privados (`app`, `health`, `billing`, `community`, `private`) que PostgREST no publica
(ver ADR-0002 y ADR-0008).

- **Lecturas:** vistas del esquema `api` sobre las tablas privadas. La vista aplica el
  filtrado por box/rol; las tablas por debajo tienen **RLS activado igualmente** (defensa
  en profundidad: ninguna tabla sin RLS, lo verifica la CI).
- **Escrituras sencillas de una fila propia:** por vista `api` con RLS, o por RPC.
- **Escrituras complejas:** siempre por **RPC** (ver §4).
- **No hay API REST propia.** La única superficie HTTP adicional son las Edge Functions,
  reservadas a terceros y webhooks.
- Las funciones `security definer` del esquema `api` son el puente controlado hacia los
  esquemas privados: `search_path` fijado, `SET search_path = ''` o cualificación total de
  nombres, `revoke execute from public` y `grant execute` solo a los roles previstos
  (`authenticated`, y `anon` cuando proceda).

## 4. RPC de Postgres vs Edge Functions

| Criterio | RPC de Postgres | Edge Function (Deno) |
|----------|-----------------|----------------------|
| Cuándo | Toda operación **multi-fila** o con **concurrencia**: reservar, entrar en lista de espera, publicar un WOD, cerrar una tanda, mover plazas | Solo **servicios externos** (Stripe, tiendas, Strava, APNs/FCM) y **webhooks** entrantes |
| Por qué | Transacción + bloqueos (`select ... for update`, `advisory locks`) en la misma base; atomicidad; sin saltos de red | Necesita secretos de terceros, llamadas salientes HTTP y verificación de firmas de webhook |
| Secretos | Ninguno del cliente; corre como `security definer` | Lee secretos de variables de entorno / Vault; usa `service_role` para escribir en la BD |

Consecuencia: la lógica de negocio con riesgo de carrera vive **dentro de Postgres**, no en
el cliente ni en una Edge Function.

## 5. Idempotencia

Toda escritura que venga del móvil lleva un **`client_op_id` (uuid)** generado en el
dispositivo. La tabla destino (o una tabla de operaciones) tiene un **índice único** sobre
`(client_op_id)` — o `(box_id, client_op_id)` cuando aplique — de modo que un reintento sin
conexión no duplica nada. Las RPC reciben `client_op_id` como parámetro y, si ya existe,
devuelven el resultado previo en vez de repetir el efecto. La cola offline de la app
reintenta con el mismo `client_op_id`.

## 6. Multi-box

- **Todo dato de box lleva `box_id`.** Las políticas RLS y las vistas `api` filtran por él.
- El **rol** se lee de `box_members` mediante funciones `security definer` (p. ej.
  `api.current_box_role(box_id)`), **cacheadas en el JWT** por un **hook de acceso**
  (custom access token hook de GoTrue) para no consultar `box_members` en cada petición.
- Reglas de visibilidad (no negociables): un profesional solo ve pacientes de su centro que
  atiende; un socio solo ve lo suyo y lo de su box que le toca. Esto se materializa en RLS +
  vistas, y lo prueban `db-backend` (pgTAP por rol) y `security-privacy`.

## 7. Topología de despliegue auto-alojado

- **VM dedicada en Proxmox** (no CT) con **Docker Compose** (ADR-0001). Riesgo abierto de
  RAM: confirmar ~8 GB en el checkpoint de `devops`.
- **Next.js** en contenedor (`output: standalone`) tras un **proxy** en `argos.mrtony.net`.
- **Supabase self-hosted**: Kong publica Auth/PostgREST/Realtime/Storage/Edge Functions bajo
  `api.argos.mrtony.net` (ADR-0004). Cloudflare (DNS + túnel) delante, como el resto del
  homelab.
- **Observabilidad desde el primer día** (ADR-0003): **GlitchTip** (errores, SDK de Sentry),
  **Umami** (producto, sin cookies), **Uptime Kuma** (disponibilidad).
- **Backups** al **Synology NAS** (ADR-0006). **Alertas** por **Telegram** (ADR-0005).
- **Código y CI** en **GitHub privado** (`Mrtony94/argos-app`); **APK** build local (ADR-0007).

```mermaid
graph TD
  subgraph Internet
    U[Usuarios / dispositivos]
    CF[Cloudflare DNS + tunel]
  end

  subgraph Proxmox nodo homelab
    subgraph VM Argos - Docker Compose
      PROXY[Proxy reverso]
      WEB[Next.js standalone]
      KONG[Kong gateway]
      GOTRUE[GoTrue]
      REST[PostgREST]
      RT[Realtime]
      STO[Storage]
      EDGE[Edge Functions Deno]
      PG[(Postgres 15 + PostGIS + pg_cron + Vault)]
      GT[GlitchTip]
      UM[Umami]
    end
  end

  subgraph Otros nodos homelab
    UK[Uptime Kuma]
  end

  NAS[(Synology NAS - backups)]
  TG[Telegram]
  GH[GitHub Actions]

  U --> CF --> PROXY
  PROXY --> WEB
  PROXY --> KONG
  KONG --> GOTRUE
  KONG --> REST --> PG
  KONG --> RT --> PG
  KONG --> STO
  KONG --> EDGE --> PG
  WEB --> KONG
  PG -->|dump cifrado| NAS
  STO -->|snapshot| NAS
  UK -. sondea .-> PROXY
  UK -. alerta .-> TG
  GT -. alerta .-> TG
  GH -->|deploy| PROXY
```

## 8. Secretos y privacidad

- **Secretos nunca en el repo.** Viven en variables de entorno de los contenedores y, para
  los secretos de datos (claves de terceros usadas en SQL), en **Vault** de Supabase. El
  repo solo contiene `.env.example` con **nombres de variable sin valores**.
- La CI bloquea secretos y tablas sin RLS (puertas de `devops`).
- **Nada de PII ni datos de salud en GlitchTip ni en Umami.** El SDK de errores lleva un
  filtro `beforeSend` que elimina cuerpos, cabeceras sensibles y campos personales/clínicos.
  Umami no usa cookies ni identificadores personales. Ningún dato personal o de salud en logs.
- **Todo texto visible es una clave de traducción**; los códigos de error son estables
  (`packages/core/errors.ts`) y se traducen.
