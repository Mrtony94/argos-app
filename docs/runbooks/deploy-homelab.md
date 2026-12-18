# Runbook — Despliegue de Argos en el homelab (Etapa 0, perfil recortado)

> Plan de despliegue para la Etapa 0 **con la RAM actual del nodo `.90`**. Pendiente de
> ejecutar; **nada desplegado todavía**. Varias piezas son desviaciones de ADR-0001 motivadas
> por la RAM → se consolidan en **ADR-0010** (lo decide Antonio).
> Contexto de RAM: ver [`cloudflare`/estado](../etapa-0-estado-cierre.md) y la memoria del nodo.

## 0. Realidad de RAM (por qué "recortado")

Tras la **Fase A** (topes de LXC ajustados), el nodo tiene el compromiso en ~15,25 GB ≈ físico,
con uso real ~8,5 GB y ~4 GB en swap (páginas frías, se dejan). Headroom real para algo nuevo:
**~2–3 GB cómodos**. Por eso en Etapa 0:
- **Se difieren GlitchTip (4 servicios + Redis + su Postgres) y Umami (2 servicios)** — son lo
  más pesado (~1,8 GB juntos). Entran cuando se amplíe la RAM física (antes del piloto, Etapa 1).
- La huella que arranca ahora (Postgres + GoTrue + PostgREST + Kong + Storage + Realtime +
  Functions + web) cabe en **~2–2,5 GB**.

### Desviaciones a consolidar en ADR-0010
1. **Contenedor LXC con Docker** (como CT102/103) **en vez de VM dedicada** (ADR-0001). Motivo:
   un LXC usa RAM **dinámica** (no la reserva como una VM qemu), que es lo que necesita un nodo
   tan justo. Trade-off: menos aislamiento que una VM; Antonio ya corre Docker en LXC. Alternativa:
   VM qemu de 4 GB si se prefiere aislamiento, asumiendo que reserva esos 4 GB.
2. **Observabilidad diferida** → el criterio de salida de Etapa 0 ("un error provocado se ve en
   GlitchTip") **no se puede cumplir del todo** hasta desplegar GlitchTip. Opciones: (a) cerrar
   Etapa 0 con observabilidad parcial y una ADR que lo documente, o (b) ampliar RAM y desplegar
   GlitchTip mínimo antes de cerrar. **Decisión de Antonio.**

## 1. Lo que necesito de Antonio (por fichero fuera del repo / consola, nunca por chat)

- **Acceso de ejecución**: una **clave SSH** al host `.90` para que yo cree el contenedor, instale
  Docker y levante el stack; o Antonio ejecuta los pasos en la consola de Proxmox y yo guío/verifico.
  (El token `root@pam!Claudia` me deja **crear** el LXC/VM por API, pero no entrar a instalar dentro.)
- **Dónde generar los secretos** del stack: se generan **en el contenedor** (`.env`), nunca en el repo.
- **Ruta del NAS** para backups (ADR-0006) y la **clave age** (ya cubierto por `restore.md`).
- Confirmar **IP** para el contenedor en `vmbr0` y el **tope de RAM** (propuesta: LXC 4 GB / swap 2 GB).

## 2. Red y borde (ya listo o a configurar)

- **Firewall geo-ES**: ✅ ya activo en Cloudflare para `argos.mrtony.net` y `api.argos.mrtony.net`
  (ver `cloudflare-firewall-geo-es.md`).
- **DNS + túnel Cloudflare**: añadir los dos hosts apuntando al proxy del homelab (como el resto de
  `*.mrtony.net`). Proxy reverso: `infra/proxy/Caddyfile` enruta `argos.*`→web y `api.argos.*`→Kong.
  OJO **hairpin/NAT** desde la LAN: aplicar el patrón split-horizon de AdGuard que ya usa el homelab.

## 3. Pasos de despliegue (perfil recortado)

1. **Crear el contenedor** LXC (Docker) en `.90`, 4 GB RAM / 2 GB swap, disco ~20–30 GB en
   `local-lvm`, IP fija en `vmbr0`. (Puedo crearlo por API con el token root.)
2. **Base del contenedor**: Docker + compose plugin; usuario no-root para el stack; `fstrim` semanal
   (como el resto de guests).
3. **Traer el repo** (o solo `infra/compose`, `supabase/`, `infra/kong`, `infra/proxy`, `infra/web`)
   al contenedor. El repo es privado: deploy key de solo lectura o copia por `scp`.
4. **Secretos**: generar `.env` en el contenedor a partir de `.env.example` (POSTGRES_PASSWORD,
   JWT_SECRET, ANON_KEY, SERVICE_ROLE_KEY firmados con el JWT_SECRET, DASHBOARD_*). **Nunca** en el repo.
5. **Arrancar por fases** (perfil recortado — NO levantar `glitchtip-*` ni `umami-*`):
   - `db` → esperar healthy → aplicar **migraciones** (`supabase/migrations/`), que crean esquemas,
     RLS, hook de acceso, cifrado y cron.
   - `kong`, `auth`, `rest`, `realtime`, `storage`, `meta`, (`studio` opcional), `functions`.
   - `web` (imagen `infra/web/Dockerfile`, Next.js standalone).
   - Recomendado: que `devops` añada `profiles: [observabilidad]` a `glitchtip-*`/`umami-*` en el
     compose, para que el arranque normal los excluya y se activen con `--profile observabilidad`
     cuando haya RAM. (Petición a dejar en `docs/requests/devops.md`.)
6. **Verificar**:
   - `docker compose ps` todo healthy; PostgREST expone **solo `api`** (`PGRST_DB_SCHEMAS=api`).
   - La **puerta RLS** pasa contra la BD desplegada (`infra/ci/rls-check.sql`).
   - Login de prueba por GoTrue; una lectura por una vista `api`.
   - La web responde en `argos.mrtony.net`; Kong en `api.argos.mrtony.net`.
7. **Backups**: cablear `infra/backup/backup.sh` (dump cifrado age → NAS) + cron diario; **probar la
   restauración** (`restore.md`) — es criterio de salida (ADR-0006).

## 4. Observabilidad (diferida en este perfil)

- Uptime Kuma (ya existe en el homelab): añadir monitores de `argos.*` y `api.argos.*` → Telegram.
- GlitchTip + Umami: **cuando se amplíe la RAM**. Hasta entonces, el criterio de salida de errores
  queda parcial (ver §0, desviación 2).

## 5. Qué puedo ejecutar yo vs qué necesita acceso

- **Por API (token root), puedo:** crear el contenedor/VM, fijar RAM/disco/red, arrancarlo.
- **Necesito shell (SSH o consola):** instalar Docker, traer el repo, generar secretos, `docker
  compose up`, aplicar migraciones, verificar. Sin clave SSH, estos pasos los hace Antonio y yo guío.

## 6. Rollback

- Parar el stack (`docker compose down`) y, si procede, borrar el contenedor (su disco en `local-lvm`).
- No toca a los demás guests. La Fase A de RAM es reversible por separado (ver backup de topes).

## Estado

| Paso | Estado |
|---|---|
| Firewall geo-ES | ✅ hecho |
| Fase A RAM (topes) | ✅ hecho |
| Acceso de ejecución (SSH) | ✅ hecho (clave `argos_claude` en root@.90) |
| Decisión LXC vs VM | ✅ **LXC** (pendiente formalizar ADR-0010) |
| Crear contenedor + desplegar núcleo | ✅ hecho y verificado (2026-12-18) |
| Observabilidad (GlitchTip/Umami) | ⛔ diferida (falta RAM) |
| Build/despliegue `web` | ⛔ pendiente (build pesado) |
| Edge Functions | ⛔ diferido (falta `main/`, ver requests/db-backend) |
| API expuesta (`api.argos` → Kong) | ✅ hecho (túnel directo a Kong, 2026-12-18) |
| `argos` → web expuesta | ⛔ pendiente (web sin construir) |
| Backups + restauración probada | ⛔ pendiente (criterio de salida) |

---

## Lo que quedó DESPLEGADO y verificado (2026-12-18)

**Contenedor:** Proxmox nodo .90 → **CT108 `argos`**, LXC unprivileged + Docker (overlayfs),
Debian 13, 4 GB/2 GB swap, 2 vCPU, disco 25 GB (local-lvm), **IP 192.168.0.150**, `onboot=1`,
`keyctl=1,nesting=1`. `vm.swappiness` del nodo bajado a 10. Stack en `/opt/argos` (copia del
repo), secretos en `/opt/argos/infra/compose/.env` (600).

**Servicios arriba** (perfil recortado): `db` (healthy), `kong` (healthy), `meta` (healthy),
`auth`, `rest`, `realtime`, `storage`, `imgproxy`, `analytics_placeholder`. **Diferidos:**
`functions` (parado), `web`, `glitchtip-*`, `umami-*`. Huella ~600 MB; nodo con ~4 GB
MemAvailable tras arrancar. Migraciones 1-7 aplicadas; `api` expone 5 vistas; RLS en 8 tablas;
hook `private.custom_access_token_hook` presente; 2 cron jobs de privacidad. API verificada por
Kong: `auth/v1/health` 200, `storage/v1/status` 200, `rest/v1/` 200 con la anon key, esquemas
privados no expuestos.

### Bootstrap que el compose NO hace solo (aplicado a mano; scriptar — ver requests/devops §Hallazgos)
Tras `docker compose up -d db` (healthy) y aplicar migraciones:
1. `ALTER ROLE supabase_auth_admin|authenticator|supabase_storage_admin|supabase_admin WITH PASSWORD '<POSTGRES_PASSWORD>'`.
2. Reasignar propiedad de las funciones del esquema `auth` a `supabase_auth_admin` (bucle
   `alter function ... owner to supabase_auth_admin`) **antes** de arrancar `auth`.
3. Renderizar `infra/kong/kong.yml` sustituyendo `${ANON_KEY}`/`${SERVICE_ROLE_KEY}` por los
   valores reales (sed/envsubst) y dejarlo en **644** antes de arrancar `kong`.
Luego `docker compose up -d kong auth rest realtime storage imgproxy meta`.

### Persistencia / reinicio
Contenedores con `restart: unless-stopped`, Docker habilitado, CT con `onboot=1` → sobreviven a
reinicio del nodo. `functions` quedó parado a propósito (no se auto-reiniciará hasta el próximo `up`).

### Exposición de la API (2026-12-18)
`api.argos.mrtony.net` se publica por el **túnel Cloudflare `Proxmox-Homelab`** (cloudflared en
CT105) apuntando **directo a Kong** `http://192.168.0.150:8000` (Kong enruta por path `/auth`,
`/rest`, `/storage`…; no hace falta NPM). Se añadió 1 *public hostname* al ingress del túnel
(PUT `/accounts/{acc}/cfd_tunnel/{tun}/configurations` **preservando** las 16 rutas previas +
catch-all) y un **CNAME** `api.argos.mrtony.net → <tun>.cfargotunnel.com` proxied. El WAF geo-ES
ya cubría el host; **ningún Cloudflare Access** lo tapa (solo `stats`/`homelab`). Verificado el
tramo interno CT105→Kong (200); **no es verificable desde la LAN** por el hairpin/split-horizon
de `*.mrtony.net` → probar desde fuera (móvil con datos). `argos.mrtony.net`→web queda pendiente
(web sin construir); acceso LAN a `api.argos`, opcional, requeriría entrada split-horizon en AdGuard.

### Pendiente para cerrar Etapa 0
Build + exposición de `web` (`argos.mrtony.net`), GlitchTip (criterio de salida de
errores, bloqueado por RAM), backups cifrados al NAS + ensayo de restauración, y Edge Functions
(`main/`). (ADR-0010 ya formalizada: LXC recortado + observabilidad diferida.)
