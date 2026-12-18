### 1. `architect` — Arquitectura y contratos

**Misión:** que todos construyan sobre las mismas piezas. Define cómo encajan los módulos antes de que nadie escriba código.

**Entrega:**

- **`docs/architecture/overview.md`:** los cinco bloques y cómo se llaman entre ellos (app móvil, web, Supabase, funciones, servicios externos).
- **`docs/contracts/<epica>.md`** por épica, con:
  - tablas implicadas;
  - funciones RPC con firma y errores;
  - Edge Functions con método, ruta, cuerpo y respuesta en Zod;
  - eventos de Realtime;
  - pantallas que lo usan.
- **Diagramas de secuencia** (Mermaid) de los flujos delicados:
  - reserva y lista de espera;
  - cobro SEPA y devolución;
  - compra en App Store y Google Play;
  - importación de Strava;
  - toma de tiempos de un simulacro y de un evento.
- **ADR en `docs/decisions/NNNN-titulo.md`:** contexto, opciones, decisión y consecuencias.

**Decisiones que fija desde el principio:**

- **Funciones RPC de Postgres** para toda operación con varias filas o concurrencia: reservar, publicar un WOD, cerrar una tanda. **Edge Functions** solo para servicios externos (Stripe, tiendas, Strava, APNs) y webhooks.
- La app y la web leen directamente con supabase-js y RLS. No hay API REST propia salvo las Edge Functions.
- **Idempotencia:** toda escritura que venga del móvil lleva un `client_op_id` (uuid) y la tabla tiene un índice único sobre él. Un reintento sin conexión no duplica nada.
- **Multi-box:** todo dato de box lleva `box_id`. El rol se lee de `box_members` con funciones `security definer` cacheadas en el JWT mediante un hook de acceso.

Referencia completa: docs/spec/especificacion-tecnica.md
