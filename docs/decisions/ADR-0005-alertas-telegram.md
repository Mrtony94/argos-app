# ADR-0005: Alertas por Telegram

- Estado: Aceptada
- Fecha: 2026-12-18
- Decididor: Tony (propietario del proyecto)

## Contexto

Hace falta un canal de notificación para alertas de errores (GlitchTip) y de caídas
(Uptime Kuma). El spec sugería Slack/otros; el propietario prefiere Telegram.

## Decisión

Todas las alertas operativas se envían por **Telegram** (bot + chat propios). El token
del bot es un secreto: va en variables de entorno / gestor de secretos, **nunca en el
repositorio ni en el chat**.

## Consecuencias

- `devops` configura el bot de Telegram como destino en GlitchTip y Uptime Kuma.
- El `TELEGRAM_BOT_TOKEN` y el `chat_id` se tratan como secretos (ver `.env.example`).

## Alternativas consideradas

- **Slack / email:** descartados a favor de Telegram por preferencia del propietario.
