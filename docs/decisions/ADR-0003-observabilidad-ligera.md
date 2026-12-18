# ADR-0003: Observabilidad ligera auto-alojada

- Estado: Aceptada
- Fecha: 2026-12-18
- Decididor: Tony (propietario del proyecto)

## Contexto

El spec usa Sentry (errores), PostHog Cloud (producto) y Better Stack (uptime). Al pasar
a auto-alojado (ADR-0001) y con RAM limitada en el homelab, Sentry self-hosted (~8 GB) y
PostHog self-hosted (ClickHouse + Kafka, muy pesado) no son viables. El spec exige, aun
así, **observabilidad desde el primer día**.

## Decisión

- **Errores:** GlitchTip — compatible con el SDK de Sentry (`@sentry/*`), consumo mucho menor.
- **Producto / analítica:** Umami — ligero, privado, sin cookies.
- **Uptime:** Uptime Kuma (ya existente en el homelab).
- **Canal de alertas:** Telegram (ver ADR-0005).

## Consecuencias

- El criterio de salida de Etapa 0 se mide contra GlitchTip ("error provocado → aparece
  en < 2 min con la línea de código") y Umami ("panel de activación").
- El SDK de Sentry en el código apunta al DSN de GlitchTip; si en el futuro se migra a
  Sentry, el código apenas cambia.
- Umami ofrece analítica básica; si se necesitara analítica de producto avanzada se
  revisará (PostHog Cloud EU u otra) en una ADR posterior.

## Alternativas consideradas

- **Sentry + PostHog self-hosted:** descartados por consumo de RAM.
- **Plausible** en vez de Umami: equivalente; se elige Umami por autoalojado sencillo.
