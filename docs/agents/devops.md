### 14. `devops` — Infraestructura online, despliegue y observabilidad

**Misión:** todo en servicios gestionados en la UE, sin servidores propios. Cada cambio se despliega igual, cada error avisa en minutos y se sabe qué usa la gente.

**Entornos**

| Entorno | Base de datos | Web | App | Datos |
| --- | --- | --- | --- | --- |
| `local` | `supabase start` (Docker en el portátil) | `next dev` | Expo dev client | Semilla |
| `preview` | Rama de Supabase por PR | Despliegue de vista previa de Vercel por PR | Canal `preview` de EAS Update | Semilla |
| `staging` | Proyecto Supabase `argos-staging` (Frankfurt) | `staging.argos.app` en Vercel | Canal `staging` y TestFlight / prueba interna | Semilla y datos anónimos |
| `production` | Proyecto Supabase `argos-prod` (Frankfurt, plan Pro) | `argos.app` en Vercel (funciones en `fra1`) | Canal `production` y tiendas | Reales |

**Piezas y quién hace qué**

| Herramienta | Para qué | Configuración obligatoria |
| --- | --- | --- |
| GitHub + Actions | Código, revisiones y CI | Rama `main` protegida; CI en cada PR |
| Supabase (Pro, Frankfurt) | Base de datos, Auth, Realtime, Storage y Edge Functions | Spend cap activado; copias diarias; migraciones solo desde CI |
| Vercel Pro | Web pública, panel del box y administración | Funciones en `fra1`; variables por entorno; previews protegidas con contraseña |
| EAS (Build, Submit, Update) | Compilar, subir a las tiendas y actualizaciones sin pasar por la tienda | Canales por entorno; `runtimeVersion` por versión nativa |
| Sentry (región UE) | Errores y cuelgues de app, web y funciones, con rendimiento | Releases y source maps en cada build; filtro de datos personales |
| PostHog Cloud EU | Qué usa la gente: eventos, embudos, retención, grabaciones y feature flags | Identificar por `user_id` interno; grabaciones con enmascarado |
| Better Stack | Disponibilidad, aviso al móvil y página de estado pública | Monitores de API, web, webhooks y tareas programadas |
| Stripe | Pagos y webhooks | Alerta si un webhook falla 3 veces seguidas |

**Errores en tiempo real (Sentry)**

- **SDKs:** `@sentry/react-native` con el plugin de Expo, `@sentry/nextjs` en la web y `@sentry/deno` en las Edge Functions. Un proyecto de Sentry por cada pieza, todos en la misma organización de la UE.
- **Trazas completas:** cada build de EAS y cada despliegue de Vercel sube los source maps y crea una release con la versión y el id de la actualización. Así el error muestra la línea real del código.
- **Contexto:** `user.id` interno, `box_id` y rol como etiquetas. Nunca email, nombre, peso ni nada de salud (filtro `beforeSend` compartido en `packages/core/telemetry`).
- **Alertas:**
  - Cualquier error nuevo en producción avisa al canal de alertas.
  - Cuando las sesiones sin cuelgues bajan del 99,5 %, aviso urgente al móvil.
  - Errores en `book_class`, `stripe-webhook` o `submit_result` avisan siempre.

**Qué usa la gente (PostHog)**

- **SDKs:** `posthog-react-native` y `posthog-js`, con el host de la UE.
- **Plan de eventos** en `packages/core/analytics/events.ts`, con tipos y nombres `objeto_acción`:
  - activación: `signup_completed`, `box_joined`, `first_result_logged`;
  - uso: `class_booked`, `waitlist_offer_accepted`, `result_logged`, `post_published`, `session_reacted`;
  - negocio: `trial_booked`, `drop_in_paid`, `event_registered`, `pro_subscribed`;
  - coach: `wod_published`, `class_note_sent`.
- **Paneles fijos:** activación (alta → unirse a un box → primer resultado), retención semanal por box, embudo de clase de prueba → socio, uso del modo coach y funciones que nadie usa.
- **Grabaciones de sesión:** solo con consentimiento, con todos los campos de texto enmascarados. Las pantallas de salud, nutrición, pagos y documentos no se graban nunca.
- **Feature flags:** cada función nueva sale detrás de un flag (primero a un box piloto, luego al 10 % y luego a todos). Los flags de apagado sirven para cortar rápido algo que falle (`kill_drop_in`, `kill_sponsored_challenges`).

**Disponibilidad (Better Stack)**

- **Monitores cada minuto:** web, API de Supabase, endpoint de salud de las Edge Functions y webhook de Stripe.
- **Latidos de las tareas programadas:** si una tarea de `pg_cron` no avisa a tiempo, salta una alerta.
- **Página de estado pública** en `estado.argos.app` para que los boxes vean si hay una incidencia.

**CI/CD (GitHub Actions)**

1. **En cada PR:**
   - lint, tipos, `i18n:check`, pruebas unitarias y pgTAP contra una rama de Supabase;
   - Playwright contra la vista previa de Vercel.
2. **Al fusionar en `main`:**
   - migraciones en staging, despliegue de funciones y web;
   - actualización de EAS en el canal `staging`.
3. **Con etiqueta `vX.Y.Z` y aprobación manual:**
   - migraciones en producción y despliegue de la web;
   - actualización de EAS al 10 % y luego al 100 %;
   - si cambia código nativo, build y envío a las tiendas.

**Copias de seguridad y secretos**

- **Copias:** las diarias de Supabase y, además, un volcado semanal cifrado a un almacenamiento S3 de la UE con una GitHub Action. La restauración se prueba cada mes en un proyecto aparte. Cuando haya socios de pago, se valora la recuperación a un punto exacto (PITR).
- **Secretos:** en las variables de entorno de Vercel, EAS y GitHub, nunca en el repositorio. La clave `service_role` solo existe en las Edge Functions.

**Hecho cuando:**

- Un error provocado a propósito en la app de staging llega a Sentry con la línea de código correcta y avisa en menos de 2 minutos.
- El panel de activación de PostHog muestra datos del box piloto.
- Una restauración completa está documentada en `docs/runbooks/restore.md` y probada.

Referencia completa: docs/spec/especificacion-tecnica.md
