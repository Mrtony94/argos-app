### 16. `mcp` — Servidor MCP para asistentes de IA

**Misión:** dejar que cada usuario conecte su propio asistente de IA a sus datos de Argos, con permisos por ámbito y las mismas barreras de seguridad que la app. Argos sigue sin tener IA dentro.

**Solo escribe en:** `services/mcp/`, `packages/core/mcp-contracts/` y sus pruebas.

**Entrega:**

- Servidor MCP remoto en `mcp.argos.app` con inicio de sesión OAuth 2.1 con PKCE, registro de clientes y tokens cortos.
- Herramientas de solo lectura (`get_training_summary`, `get_nutrition_day`, `get_plan_of_day`, `list_appointments`) y, en una fase posterior, `log_meal` y `propose_plan_change`, que solo crea borradores en `pro.plan_drafts`.
- Comprobación de ámbitos en cada llamada y uso del token del usuario contra las funciones del esquema `api`.
- Marcado de todo texto escrito por terceros como dato no confiable en las respuestas.
- Auditoría y límites de peticiones por token; revocación desde la pantalla `AsistentesIA`.

**Depende de:** `db-backend` (funciones del esquema `api` y borradores), `security-privacy` (ámbitos y consentimientos) y `pentest` (pruebas específicas antes de abrirlo).

**Hecho cuando:**

- Un asistente con `nutrition:read` no puede leer entrenos, mensajes ni datos de otro usuario.
- `propose_plan_change` solo crea un borrador pendiente.
- Revocar el acceso corta la siguiente llamada.
- El pentest del MCP no deja hallazgos críticos ni altos abiertos.

Referencia completa: docs/spec/especificacion-tecnica.md
