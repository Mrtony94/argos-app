# Endurecimiento (hardening) — Argos

> Diseño de la Etapa 0. La **implementación** de casi todo esto vive en carpetas de `devops`
> (compose, Kong, GoTrue, proxy, CI) y `db-backend` (RPC/límites en SQL); por eso las
> acciones concretas van como petición en `docs/requests/devops.md` y `docs/requests/db-backend.md`.
> Referencias: spec §«Seguridad frente a ataques», ADR-0002/0008, `threat-model.md`.

## 1. Doble factor (2FA / TOTP)
- **Obligatorio** para `owner`, `coach`, `staff` y `admin` de plataforma (criterio del spec,
  más estricto que «owner y admin»; confirmar con el director — duda abierta en el modelo de
  amenazas §7).
- **Opcional y recomendado** para `athlete`, promovido desde la app.
- TOTP vía GoTrue (MFA); el panel `/admin` admite además llave física si se desea.
- **Reautenticación** (AAL2) en acciones sensibles: cambiar email/contraseña, activar/quitar
  2FA, cambiar IBAN, exportar datos, borrar cuenta (ver `privacy.md`).
- **Acción de Antonio:** activar 2FA en las cuentas de **proveedor** (GitHub hoy; Stripe/Apple/
  Google cuando entren), mínimo de miembros, revisión trimestral de accesos.

## 2. Límites de peticiones (rate limiting)
- **Login/registro/recuperación:** límite por IP **y** por cuenta, con bloqueo temporal
  creciente; captcha. Configurable en GoTrue + Kong.
- **Edge Functions y webhooks:** límite por origen/clave; rechazo de ráfagas.
- **RPC sensibles** (export, consent, comunidad): límite por usuario (contador en SQL o Kong).
- **Comunidad:** límite de publicaciones/comentarios por minuto (anti-spam).

## 3. Verificación de firma de webhooks
- Toda Edge Function de webhook **verifica la firma** con el secreto del proveedor
  (Stripe `Stripe-Signature`, tiendas, Strava) **antes** de procesar el cuerpo.
- **Idempotencia** por id de evento del proveedor (índice único).
- Secretos de webhook en **Vault/entorno**, nunca en el repo.
- Escrituras de `billing` solo con `service_role` tras verificar (matriz §3.3, T-03).

## 4. Cabeceras de seguridad en la web (CSP y amigas)
Las aplica el proxy/Next.js (devops). Mínimo:
- **CSP** estricta (sin `unsafe-inline` salvo nonce), `default-src 'self'`, orígenes
  explícitos para Supabase (`api.argos.mrtony.net`), GlitchTip y Umami.
- **HSTS** (`max-age` largo, `includeSubDomains`).
- `frame-ancestors 'none'` (o lista mínima para TV/tablet), `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` restrictiva.
- Cookies de sesión `HttpOnly`, `Secure`, `SameSite`.
- `security.txt` publicado.

## 5. Secretos solo en el servidor
- Separación de claves (matriz de la Etapa 0 y spec §2): en cliente solo clave **publicable**,
  DSN de GlitchTip e IDs de Umami; **nunca** `service_role`, `JWT_SECRET`, contraseña de BD,
  secretos de webhook ni claves de terceros.
- `service_role` solo en Edge Functions y tareas de servidor; **jamás** con prefijo
  `NEXT_PUBLIC_`/`EXPO_PUBLIC_`.
- CI: **gitleaks** (repo y pre-commit), **escaneo del paquete compilado** de app y web,
  protección de push de GitHub. El `.env.example` solo lleva nombres de variable.
- **Rotación:** runbook `docs/runbooks/rotate-keys.md` (<30 min), ensayado una vez por etapa
  (petición a `devops`).

## 6. Revisión de dependencias (semanal)
- `pnpm-lock.yaml` fijado; actualizaciones automatizadas (Dependabot/Renovate) **semanal**.
- Analizador de paquetes maliciosos (Socket o similar) y CodeQL en cada PR.
- Actualizaciones OTA de la app **firmadas** (cuando aplique), para que nadie cuele una falsa.

## 7. Base de datos y superficie mínima
- Solo `api` expuesto (`PGRST_DB_SCHEMAS=api`); `pg_graphql` desactivado si no se usa.
- RLS en todas las tablas; `revoke all` a `anon`/`authenticated` sobre tablas privadas.
- Funciones `security definer` con `set search_path = ''` (o nombres cualificados),
  `revoke execute from public`, `grant execute` solo a los roles previstos.
- Conexiones directas a Postgres solo con **SSL** y restricción de red a IP de CI.
- Registro público desactivable en staging.

## 8. Detección y respuesta (base)
- Alertas (a Telegram, ADR-0005) ante: picos de login fallido, 401/403, rechazos de RLS,
  exportaciones, accesos a salud y cambios de rol.
- Guía de incidencias y flags de apagado: runbook (petición a `devops`).

## 9. Qué queda pendiente (necesita staging) 
- **OWASP ZAP** sobre la web y verificación de CSP/headers reales: cuando `devops` despliegue
  staging (puerta de la Etapa 1). Petición en `docs/requests/devops.md`.
- Pruebas vivas de rate limit, webhooks, sesiones y Realtime: con el stack desplegado.
