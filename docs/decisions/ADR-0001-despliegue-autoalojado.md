# ADR-0001: Despliegue auto-alojado en el homelab

- Estado: Aceptada (revisada en parte)
- Fecha: 2026-12-18
- Decididor: Tony (propietario del proyecto)
- Revisada por: **ADR-0010** — la parte de "VM dedicada 8 GB" se sustituye por **LXC recortado**
  (RAM del nodo); el resto (todo auto-alojado) sigue vigente.

## Contexto

La especificación técnica de Argos asume servicios gestionados en la nube de la UE
(Supabase Pro en Frankfurt, Vercel Pro, Sentry, PostHog Cloud, Better Stack, EAS).
El propietario quiere, en cambio, que **todo esté auto-alojado** en su propio homelab
(servidor Proxmox) con las copias de seguridad en su Synology NAS, por control,
privacidad y coste.

## Decisión

Argos se despliega **íntegramente auto-alojado**. Equivalencias respecto al spec:

| Necesidad (spec cloud) | Auto-alojado |
|---|---|
| Supabase Pro (Frankfurt) | Supabase self-hosted (Docker): Postgres 15 + PostGIS + pg_cron + Vault, GoTrue, PostgREST (`api`), Realtime, Storage, Kong, Studio |
| Vercel Pro (Next.js) | Next.js en Docker (`output: standalone`) tras el proxy, en `argos.mrtony.net` |
| Sentry EU | GlitchTip (ver ADR-0003) |
| PostHog Cloud EU | Umami (ver ADR-0003) |
| Better Stack | Uptime Kuma (ver ADR-0003) |
| EAS (build APK) | Build local; tiendas más adelante (ver ADR-0007) |
| Backups gestionados | Synology NAS (ver ADR-0006) |

Se crea una **VM dedicada** nueva en Proxmox (no CT: Docker y el stack de Supabase
funcionan con menos fricción en VM) con Docker Compose.

## Consecuencias

- El trabajo del subagente `devops` se reescribe por completo (provisión de VM,
  Docker Compose, proxy, backups) respecto al spec orientado a cloud.
- **RAM — decidido (2026-12-18):** la VM de Argos se crea con **8 GB**. El nodo `.90`
  tiene 15 GB ya sobre-comprometidos (OOM del 2026-12-13), así que es un ajuste justo; si
  se queda corta, **se ampliará el hardware más adelante** (no se recortan componentes por
  ahora). `devops` lo refleja en el runbook de despliegue y vigila el consumo real.
- La disponibilidad y el mantenimiento (parches, certificados, backups) pasan a ser
  responsabilidad propia, no de un proveedor.
- La observabilidad "desde el primer día" (requisito del spec) se cumple con alternativas
  ligeras (ADR-0003).

## Alternativas consideradas

- **Stack cloud del spec:** descartado por decisión del propietario (control/privacidad/coste).
- **Contenedor LXC (CT) en vez de VM:** descartado; Docker en LXC da problemas con el
  stack de Supabase. Se prefiere VM.
