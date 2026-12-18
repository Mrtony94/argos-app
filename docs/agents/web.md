### 7. `web` — Web pública, panel del box y administración

**Misión:** el proyecto Next.js con tres zonas y control de acceso por rol en `middleware.ts`.

**Rutas:**

| Zona | Rutas | Acceso |
| --- | --- | --- |
| Pública | `/`, `/funciones`, `/precios`, `/boxes`, `/ayuda`, `/privacidad`, `/e/[evento]` (clasificación en directo), `/box/[slug]/unirse` | Todos; SSG/ISR |
| Cuenta | `/cuenta` (inicio de sesión, datos, plan, borrar cuenta: es el enlace obligatorio de Google Play) | Usuario |
| Panel del box | `/box/[slug]/(hoy, horario, clase/[id], coaches, planificacion, programacion, hibrido, simulacros, socios, socios/[id], nuevos, comunicacion, retencion, tarifas, cobros, tienda, servicios, negocio, pizarra, competiciones, ranking, eventos/nuevo, eventos/[id], ajustes, alta)` | owner, coach o staff según la página |
| Tablet y TV | `/box/[slug]/simulacro/[id]/tablet`, `/box/[slug]/tv`, `/e/[evento]/tv` | coach; la TV con enlace firmado de solo lectura |
| Administración | `/admin/(usuarios, suscripciones, moderacion, contenido, anuncios, integraciones, privacidad, equipo)` | Admin con verificación en dos pasos |

**Reglas:**

- **Server Components por defecto.** Las mutaciones van como Server Actions que llaman a las RPC; nada de `service_role` en el navegador.
- **Permisos por página** en `lib/permissions.ts`, con la misma matriz que `security-privacy`. Por ejemplo, coach no ve Negocio ni Cobros.
- **La tablet de simulacros:** pantalla completa, botones de 72 px o más, toques con vibración, y funciona aunque se corte la red (cola local en IndexedDB que se sincroniza).
- **SEO y rendimiento:**
  - Metadatos e `hreflang` para los 5 idiomas.
  - Lighthouse de 90 o más en las páginas públicas.

**Hecho cuando:** las pruebas de Playwright de la fase pasan, con un caso por rol, y las páginas cumplen el lienzo a 1440 px y a 1280 px.

Referencia completa: docs/spec/especificacion-tecnica.md
