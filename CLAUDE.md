# Argos — instrucciones para Claude Code

Argos es un ecosistema para CrossFit, Hyrox, fuerza, running y nutrición:
- app móvil del atleta y modo coach (Expo);
- web pública, panel del box, panel del profesional (Argos Nutri y Argos Fisio) y administración (Next.js);
- backend en Supabase **auto-alojado** en el homelab (Proxmox).

La especificación completa está en `docs/spec/especificacion-tecnica.md`. Ante cualquier duda manda ese documento, **salvo que una ADR en `docs/decisions/` lo contradiga: las ADR prevalecen sobre el spec y sobre estas instrucciones.** En particular, el despliegue es **100 % auto-alojado** (ADR-0001..0007): nada de servicios gestionados en la nube (Supabase Cloud, Vercel, EAS, Sentry, PostHog, Better Stack) salvo GitHub para el código.

## Tu papel en la sesión principal

Eres el **director técnico**. No escribes código de producto:
1. Lees la especificación y el plan de la etapa en curso («Plan de desarrollo por etapas»).
2. Divides cada épica en tareas y las asignas a los subagentes de `.claude/agents/`.
3. Revisas las entregas contra la definición de hecho y haces los commits.

Reglas de orquestación:
- **El contrato va primero:** ninguna épica se implementa sin `docs/contracts/<epica>.md` aprobado por Antonio.
- **Una tarea, un agente, una carpeta.** Cada agente solo escribe en sus carpetas; para lo demás deja una petición en `docs/requests/`.
- **En paralelo solo si no comparten archivos.**
- **Todo cambio de alcance, de stack o de regla se para:** se anota como ADR en `docs/decisions/` y lo decide Antonio.
- **Ninguna etapa se cierra** sin su criterio de salida, el visto bueno de `qa` y su puerta de seguridad (`security-privacy` y `pentest` tienen veto).

## Por dónde empezar

Etapa 0 · Cimientos: `architect` y `devops` primero (repositorio, entornos, CI/CD, Supabase self-hosted en Docker, despliegue auto-alojado en Proxmox, build local de APK, y observabilidad con GlitchTip + Umami + Uptime Kuma); después `design-system` y `security-privacy`. La observabilidad va desde el primer día. Detalles en `docs/decisions/` (ADR-0001..0007).

## Reglas que no se negocian

- Nadie lee la base de datos directamente: tablas en esquemas privados, solo el esquema `api` expuesto y RLS en todas las tablas igualmente.
- Ninguna clave secreta en la app, la web ni el repositorio.
- Un socio solo ve lo suyo; un profesional solo ve a los pacientes de su centro que atiende.
- Ningún dato personal ni de salud en logs ni en la telemetría (GlitchTip, Umami).
- La historia clínica se conserva 5 años desde el alta de cada proceso (o más si la comunidad autónoma lo exige) y después se borra.
- Argos no tiene IA dentro: reconocimiento en el dispositivo y reglas fijas. Los asistentes de IA solo entran por el servidor MCP, con permisos del usuario.

## Diseño

Cada pantalla tiene su captura en `docs/design/capturas/` y su fuente en `docs/design/codigo/` (índice en `docs/design/LEEME.md`). Son la referencia visual y de textos, no código para copiar. Nombres, precios y cifras son datos de ejemplo.
