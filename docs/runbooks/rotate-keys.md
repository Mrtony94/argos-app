# Runbook — Rotación de claves y secretos (Argos)

> Petición de `security-privacy` (Etapa 0): rotación **< 30 min**, **ensayada una vez por etapa**.
> Borrador del director; **pendiente de revisión de `security-privacy`** (tiene veto).
> Principio: **ningún secreto vive en el repo** (`.env.example` solo nombres). Los secretos reales
> están en el `.env` de la VM (entorno de contenedor) y, los de datos/terceros, en **Vault** de
> Supabase (ADR-0002/0008).

## Cuándo rotar

- **Programado:** ensayo una vez por etapa; rotación real al menos cada 90 días de los secretos de borde.
- **Inmediato (incidente):** sospecha de filtración, salida de una persona con acceso, aparición de
  un secreto en un log/telemetría/PR, o cualquier `cfat_`/`service_role`/JWT visto fuera de su sitio.
  Enlaza con `docs/runbooks/incident-response.md`.

## Inventario de secretos (dónde vive cada uno)

| Secreto (nombre en `.env.example`) | Dónde vive | Impacto al rotar | Quién lo usa |
|---|---|---|---|
| `POSTGRES_PASSWORD` | `.env` VM | Reinicio de `db` y de todo lo que conecta | Postgres y servicios del stack |
| `JWT_SECRET` | `.env` VM | **Invalida TODAS las sesiones** y obliga a regenerar `ANON_KEY` y `SERVICE_ROLE_KEY` | GoTrue, PostgREST, Realtime, Storage |
| `ANON_KEY` / `SERVICE_ROLE_KEY` | `.env` VM | JWTs firmados con `JWT_SECRET`; cambian si cambia el secreto | web/app (anon) · Edge Functions (service_role) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` / `EXPO_PUBLIC_SUPABASE_ANON_KEY` | build web/app | Hay que **reconstruir y redeploy** web + APK | clientes |
| `DASHBOARD_USERNAME` / `DASHBOARD_PASSWORD` | `.env` VM | Acceso a Studio/Kong | admin |
| Secretos de terceros (Stripe, APNs/FCM, Strava…) | **Vault** | Solo afecta a la integración | Edge Functions (SQL que lee Vault) |
| `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID` | `.env` VM | Alertas (ADR-0005) | GlitchTip/Uptime Kuma/alertas |
| `GLITCHTIP_DSN` | `.env` VM + build | Telemetría de errores | web/app |
| Token API **Cloudflare** | fichero fuera del repo (efímero) | Borde/WAF/DNS | operaciones (este runbook) |
| Token API **Proxmox** (`webpanel`) | fichero fuera del repo (efímero) | Gestión de la VM | despliegue |
| Clave privada **age** de backups | **fuera** de VM y NAS | Sin ella no se restaura (ver `restore.md`) | restauración |

## Procedimiento general (objetivo < 30 min)

1. **Avisa**: anota en el canal de Telegram que empieza una rotación (ventana de posible corte).
2. **Genera** el nuevo valor (ver recetas abajo). Nunca lo pegues en chat, PR, issue ni log.
3. **Sustituye** en el `.env` de la VM (o en Vault) — nunca en el repo.
4. **Aplica**: `docker compose up -d` de los servicios afectados (o `restart`).
5. **Verifica** (abajo) y **revoca el valor antiguo** (clave vieja fuera de servicio).
6. **Registra** la rotación en la tabla del final (sin el valor).

## Recetas por tipo

### `JWT_SECRET` (+ `ANON_KEY` / `SERVICE_ROLE_KEY`) — el más delicado
`ANON_KEY` y `SERVICE_ROLE_KEY` son **JWTs firmados con `JWT_SECRET`**: si rotas el secreto, hay
que **regenerar ambos** y actualizar todos los clientes. **Invalida todas las sesiones** (los
usuarios vuelven a iniciar sesión).

1. Genera `JWT_SECRET` nuevo (≥ 40 chars aleatorios): `openssl rand -base64 48`.
2. Firma los dos JWTs (`role: anon` y `role: service_role`, `iss: supabase`) con el nuevo secreto
   (script de Supabase self-hosted o `jwt` CLI). 
3. Actualiza en el `.env` de la VM: `JWT_SECRET`, `ANON_KEY`, `SERVICE_ROLE_KEY`.
4. **Reconstruye y redeploy** web (`NEXT_PUBLIC_SUPABASE_ANON_KEY`) y **APK** (`EXPO_PUBLIC_SUPABASE_ANON_KEY`).
5. `docker compose up -d` (auth, rest, realtime, storage, functions, kong).
6. Verifica login nuevo y que los JWT viejos ya **no** valen.

### `POSTGRES_PASSWORD`
1. `ALTER ROLE ... WITH PASSWORD` del nuevo valor (o recrear con el compose en entorno controlado).
2. Actualiza `.env`, reinicia `db` y los servicios que conectan. Verifica conexiones.

### Secretos de terceros (Vault)
1. Rota la clave en el proveedor (Stripe, etc.).
2. Actualiza el secreto **en Vault** (no en `.env` ni en el repo). La Edge Function lo lee de Vault.
3. Verifica la integración con una llamada de prueba.

### Tokens Cloudflare / Proxmox
1. Crea el token nuevo (acotado) → fichero **fuera del repo** → úsalo → **borra el fichero**.
2. **Elimina/revoca** el token antiguo en el panel del proveedor.

### `TELEGRAM_BOT_TOKEN` / `GLITCHTIP_DSN` / dashboard
1. Regenera en el proveedor (BotFather / GlitchTip / credenciales de Studio).
2. Actualiza `.env`, reinicia el servicio, verifica que llega una alerta/erro de prueba.

## Verificación (criterio de aceptación)

- [ ] El servicio afectado levanta sin errores (`docker compose ps`, logs limpios).
- [ ] Login nuevo funciona; tras rotar `JWT_SECRET`, un token viejo recibe 401.
- [ ] La web y la app conectan con la nueva `ANON_KEY`.
- [ ] Una alerta de prueba llega a Telegram.
- [ ] El valor **antiguo** queda revocado/inservible.
- [ ] Ningún secreto apareció en logs, telemetría (GlitchTip/Umami) ni en el repo.
- [ ] Tiempo total anotado (objetivo < 30 min).

## Registro de rotaciones

| Fecha | Secreto(s) | Motivo (programado/incidente) | Duración | Quién | Notas |
|---|---|---|---|---|---|
| _(pendiente)_ | | | | | Primer ensayo para cerrar la Etapa 0 |

## Notas

- La CI bloquea secretos en el código y (pendiente) en el **paquete compilado** (gitleaks + escaneo
  del bundle). Si la rotación es por filtración en el repo, además **reescribe el historial** del
  secreto filtrado y asume que ya es público (rotar siempre, no solo borrar el commit).
- Nunca con prefijo `NEXT_PUBLIC_`/`EXPO_PUBLIC_` a `service_role`/`JWT_SECRET` (regla de `security-privacy`).
