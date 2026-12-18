# Integracion con Cloudflare (DNS + tunel) — Argos

> Andamiaje / runbook. NO se ejecuta desde el repo. Lo aplica Tony en el homelab.
> Dominio provisional `*.argos.mrtony.net` (ADR-0004); migrar cuando haya dominio propio.

## Topologia

```
Internet -> Cloudflare (DNS + TLS de borde + tunel cloudflared) -> Caddy (VM Argos) -> contenedores
```

Cloudflare ya gestiona `mrtony.net` (DNS + tunel) en el homelab. Argos reutiliza ese tunel.

## 1. DNS (Cloudflare)

Registros CNAME proxied (nube naranja) hacia el tunel existente:

| Host | Destino (origen del tunel) |
|---|---|
| `argos.mrtony.net` | Caddy :80 -> `web:3000` |
| `api.argos.mrtony.net` | Caddy :80 -> `kong:8000` |
| `studio.argos.mrtony.net` | Caddy :80 -> `kong:8000` (Studio) |
| `glitchtip.argos.mrtony.net` | Caddy :80 -> `glitchtip-web:8080` |
| `umami.argos.mrtony.net` | Caddy :80 -> `umami:3000` |

## 2. Tunel (cloudflared)

En la config del tunel (ingress), anadir reglas que apunten al Caddy de la VM Argos:

```yaml
ingress:
  - hostname: argos.mrtony.net
    service: http://<IP_VM_ARGOS>:80
  - hostname: api.argos.mrtony.net
    service: http://<IP_VM_ARGOS>:80
  - hostname: studio.argos.mrtony.net
    service: http://<IP_VM_ARGOS>:80
  - hostname: glitchtip.argos.mrtony.net
    service: http://<IP_VM_ARGOS>:80
  - hostname: umami.argos.mrtony.net
    service: http://<IP_VM_ARGOS>:80
  - service: http_status:404
```

Caddy decide el backend por `Host` (ver `Caddyfile`).

## 3. Auth / CORS / certificados

- GoTrue: `SITE_URL=https://argos.mrtony.net`, `API_EXTERNAL_URL=https://api.argos.mrtony.net`.
  URLs de redireccion y allow-list contra `*.argos.mrtony.net`.
- CORS: Kong aplica el plugin `cors`; permitir el origen `https://argos.mrtony.net`.
- TLS: lo termina Cloudflare (borde). Caddy queda en HTTP tras el tunel.

## 4. Cloudflare Access (Zero Trust)

- `studio.*`, `glitchtip.*`, `umami.*` y cualquier panel: proteger con Cloudflare Access
  (politica como el resto del homelab: tu + Sara, geo ES). La API publica (`api.*`) NO se
  protege con Access (la usan la app y la web con JWT).

## 5. Hairpin / acceso desde la LAN

Recordatorio del homelab: `*.mrtony.net` puede fallar desde la LAN por NAT hairpin.
Para Uptime Kuma y pruebas internas, apuntar a la IP interna o usar split-horizon en AdGuard
(igual que el resto de servicios del homelab).
