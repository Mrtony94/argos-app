# Decisiones de arquitectura (ADR)

Registro de decisiones que se apartan de la especificación o que resuelven una ambigüedad.
Formato: Estado · Fecha · Contexto · Decisión · Consecuencias · Alternativas.

| ADR | Título | Estado |
|-----|--------|--------|
| [0001](ADR-0001-despliegue-autoalojado.md) | Despliegue auto-alojado en el homelab | Aceptada |
| [0002](ADR-0002-esquemas-privados-api.md) | Esquemas privados + solo `api` expuesto | Aceptada |
| [0003](ADR-0003-observabilidad-ligera.md) | Observabilidad ligera auto-alojada | Aceptada |
| [0004](ADR-0004-dominio-provisional.md) | Dominio provisional `argos.mrtony.net` | Aceptada |
| [0005](ADR-0005-alertas-telegram.md) | Alertas por Telegram | Aceptada |
| [0006](ADR-0006-backups-synology.md) | Copias de seguridad en Synology NAS | Aceptada |
| [0007](ADR-0007-codigo-github-apk-local.md) | Código en GitHub + build de APK local | Aceptada |
| [0008](ADR-0008-modelo-acceso-datos.md) | Modelo de acceso a datos (`api`, RPC, Edge Functions, idempotencia, multi-box) | Aceptada |
| [0009](ADR-0009-decisiones-seguridad-etapa0.md) | Decisiones de seguridad de la Etapa 0 (2FA, captcha, retención, dudas de BD) | Aceptada |
| [0010](ADR-0010-lxc-recortado-observabilidad-diferida.md) | Despliegue en LXC recortado + observabilidad diferida (revisa 0001) | Aceptada |
| [0011](ADR-0011-copia-offsite-backups.md) | Copia off-site de backups: nodo remoto por Tailscale, regla 3-2-1 (revisa 0006) | Aceptada |
