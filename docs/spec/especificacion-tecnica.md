# Argos — Especificación técnica por equipos (subagentes)

Dec 9, 2026 · @Antonio Andres Perez

## Cómo se usa

El trabajo lo reparten 16 subagentes especializados, coordinados por un director técnico que es la sesión principal de Claude Code. Cada subagente es dueño de unas carpetas y solo escribe en ellas. Se comunican mediante contratos escritos en `docs/contracts/`: el esquema de la base de datos, los tipos compartidos, los eventos y los endpoints.

**Reglas de orquestación**

1. **El director técnico no escribe código de producto.**
   - Lee este documento y el plan de la fase.
   - Divide la épica en tareas y asigna cada una a su subagente.
   - Revisa las entregas y hace los commits.
2. **Una tarea, un agente, una carpeta.** Si una tarea toca carpetas de dos agentes, se parte en dos tareas en orden: primero quien define el contrato y después quien lo usa.
3. **El contrato va primero.**
   - El agente de base de datos publica la migración y los tipos generados.
   - Arquitectura publica los contratos de las funciones.
   - Solo después trabajan la app móvil, el panel web y el resto.
4. **En paralelo solo si no comparten archivos.** Ejemplo: la app móvil y el panel web sobre la misma épica, una vez publicados los tipos.
5. **Ninguna entrega se acepta sin pruebas.** El agente de calidad valida cada épica antes de cerrarla.
6. **Todo cambio de alcance o de regla se para.** El agente lo anota en `docs/decisions/` como ADR (registro de decisión de arquitectura) y lo decide Antonio.

**Mapa de agentes**

| Agente | Carpetas de las que es dueño | Entrega principal |
| --- | --- | --- |
| `architect` | `docs/architecture/`, `docs/contracts/`, `docs/decisions/` | Módulos, contratos, ADR y diagramas de secuencia |
| `db-backend` | `supabase/migrations/`, `supabase/functions/`, `packages/db/` | Esquema, RLS, funciones RPC, Edge Functions y tareas programadas |
| `security-privacy` | `docs/security/`, `supabase/tests/security/` | Modelo de amenazas, revisión de RLS, RGPD, auditoría |
| `domain-core` | `packages/core/` | Reglas de negocio puras y con pruebas |
| `design-system` | `packages/ui/`, `docs/design/` | Tokens, componentes, accesibilidad, modo oscuro |
| `mobile` | `apps/mobile/` | App Expo del socio y del coach |
| `web` | `apps/web/` | Web pública, panel del box y administración |
| `payments` | `supabase/functions/billing-*`, `apps/*/features/billing/` | Stripe Billing, Stripe Connect, App Store y Google Play |
| `integrations` | `supabase/functions/sync-*`, `apps/mobile/src/integrations/` | Strava, Apple Salud, Health Connect, Garmin |
| `realtime-offline` | `supabase/functions/notify-*`, `apps/mobile/src/offline/` | Push, avisos, tiempo real, modo sin conexión |
| `recognition` | `packages/recognition/`, `apps/mobile/src/recognition/` | Lectura de la pizarra, escáner de etiquetas y códigos, plantillas y textos con reglas (sin IA) |
| `i18n` | `packages/i18n/` | Textos en ES, EN, FR, IT y PT, unidades y formatos |
| `qa` | `tests/e2e/`, `apps/*/__tests__/` (solo pruebas) | Pruebas de punta a punta, accesibilidad, informe por épica |
| `devops` | `infra/`, `.github/workflows/` | Supabase, Vercel, EAS, CI/CD, copias, Sentry, PostHog, alertas y publicación |
| `pentest` | `tests/security/, supabase/tests/security/, docs/security/pentest/` | Ataques contra staging, escaneos nocturnos e informes con una prueba automática por hallazgo |
| `mcp` | `services/mcp/, packages/core/mcp-contracts/` | Servidor MCP para que cada usuario conecte su propio asistente de IA |

**Flujo de una épica**

1. `architect`: contrato.
2. `db-backend`: migración, RLS y tipos.
3. `security-privacy`: revisión.
4. `domain-core`: reglas.
5. `mobile` y `web`, en paralelo: pantallas.
6. Especialistas, si la épica los necesita.
7. `i18n`: textos.
8. `qa`: pruebas.
9. Director técnico: revisión y commit.

## Contratos comunes (los leen todos los agentes)

**Stack fijo.** Ningún agente lo cambia sin un ADR aprobado.

| Capa | Tecnología y versión mínima |
| --- | --- |
| Lenguaje | TypeScript 5 en modo `strict` en todo el monorepo; SQL para Postgres; Swift y Kotlin solo para el reloj y Live Activities (fase 6) |
| Monorepo | pnpm 9 + Turborepo; Node 22 LTS |
| App móvil | Expo SDK estable más reciente, Expo Router, React Native con New Architecture, TanStack Query 5, Zustand, Reanimated, expo-sqlite |
| Web | Next.js 15 (App Router, Server Components), `@supabase/ssr`, Tailwind 4, shadcn/ui, TanStack Table, Recharts, next-intl |
| Backend | Supabase en la nube (plan Pro, región Frankfurt): Postgres con PostGIS, pg\_cron y Vault, Auth, PostgREST, Realtime, Storage y Edge Functions (Deno) |
| Validación | Zod en `packages/core/schemas`, compartido entre móvil, web y funciones |
| Pruebas | Vitest, pgTAP, Playwright, Maestro, axe-core |
| Observabilidad | Sentry (región UE) para errores y rendimiento; PostHog Cloud EU para analítica de uso, grabaciones de sesión y feature flags; Better Stack para disponibilidad y página de estado. Despliegue: Vercel Pro (funciones en `fra1`) para la web y EAS (Build, Submit y Update) para la app |

**Repositorio**

```
argos/
  apps/mobile/          apps/web/
  packages/core/        packages/db/        packages/ui/        packages/i18n/
  supabase/migrations/  supabase/functions/ supabase/tests/     supabase/seed.sql
  infra/                tests/e2e/          docs/{architecture,contracts,decisions,security,design}/
  .claude/agents/       CLAUDE.md
```

**Convenciones**

- **Base de datos:**
  - Tablas y columnas en inglés, `snake_case`, en plural (`class_sessions`).
  - Claves `uuid` con `gen_random_uuid()`; fechas en `timestamptz` (UTC); dinero en céntimos `integer` con `currency text default 'EUR'`.
- **Código y textos:**
  - Código en inglés: `camelCase` en TypeScript, `PascalCase` en componentes, carpetas por funcionalidad (`features/booking/`).
  - Textos visibles siempre como claves de traducción (`booking.waitlist.position`), nunca escritos en el código.
- **Errores:**
  - Todo error que vea el usuario tiene un código estable (`BOOKING_FULL`, `WAITLIST_EXPIRED`) definido en `packages/core/errors.ts` y traducido.
  - Ningún dato personal ni de salud va a logs ni a Sentry ni a PostHog: hay un filtro `beforeSend` que lo elimina.
- **Fechas y zonas horarias:** se guardan en UTC y se muestran en la zona del box (`boxes.timezone`, por defecto `Europe/Madrid`).

**Git**

- Rama `main` protegida; una rama por épica: `epic/f1-booking`.
- Una rama por tarea de agente: `epic/f1-booking--db`, `--mobile`, `--web`…
- Commits convencionales (`feat(booking): …`); un PR por tarea con la plantilla de entrega.
- CI obligatoria: `lint`, `typecheck`, `test`, `db:test` (pgTAP) y `build`.

**Plantilla de entrega de cada agente** (va en la descripción del PR)

```
Tarea: <id y nombre>
Contrato usado: <ruta en docs/contracts>
Qué he hecho: <3-6 líneas>
Archivos: <lista>
Pruebas añadidas: <lista> · todas en verde: sí/no
Riesgos o dudas: <lista o "ninguno">
Siguiente agente: <nombre y qué necesita>
```

**Definición de hecho (para cualquier tarea)**

- [ ] CI en verde y sin avisos nuevos del linter.
- [ ] Pruebas nuevas para el comportamiento añadido, incluidos los casos de error.
- [ ] Sin textos escritos en el código; claves añadidas en `es` y `en` como mínimo.
- [ ] Accesible: etiquetas, contraste AA, objetivos táctiles de 44 pt o más, funciona en modo oscuro.
- [ ] Si toca datos: RLS y prueba pgTAP por rol.
- [ ] Si toca salud o pagos: revisado por `security-privacy`.
- [ ] Coincide con la pantalla del lienzo de diseño (captura adjunta en el PR).

## Agentes de base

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

### 2. `db-backend` — Base de datos y backend

**Misión:** el esquema, la seguridad por filas y la lógica en el servidor.

**Esquemas de Postgres**

| Esquema | Contenido | Acceso |
| --- | --- | --- |
| `public` | Boxes, socios, horario, WODs, resultados, comunicación, competiciones | RLS por box y rol |
| `health` | `health_flags`, `checkins`, `health_questionnaires` | Solo el propio socio; coaches y dueño del box ven la vista `health.coach_view` (zona y restricciones, sin notas), y solo con consentimiento |
| `billing` | Tarifas, membresías, recibos, referencias de Stripe, suscripciones de la app | Dueño del box y el propio socio; las escrituras solo desde Edge Functions con `service_role` |
| `private` | Funciones auxiliares, colas y auditoría | Sin acceso desde el cliente |

**Tablas clave (columnas mínimas)**

- **`boxes`:** id, slug, name, timezone, locale, plan, stripe\_account\_id, settings jsonb.
- **`box_members`:** box\_id, user\_id, role (`owner` · `coach` · `staff` · `athlete`), status, joined\_at, coach\_ref\_id.
- **`class_sessions`:** box\_id, class\_type\_id, starts\_at, ends\_at, capacity, coach\_id, status.
- **`bookings`:** session\_id, user\_id, status (`booked` · `waitlist` · `offered` · `cancelled` · `attended` · `no_show`), position, offered\_until, client\_op\_id.
- **WODs:**
  - `workouts`: box\_id, date, title, publish\_at, cycle\_id.
  - `workout_blocks`: workout\_id, kind, order, scheme jsonb.
  - `block_targets`: block\_id, movement\_id, target\_kind (`pace_rel` · `pct_1rm` · `pct_best` · `reps` · `fixed`), params jsonb.
- **Resultados:**
  - `results`: workout\_id, user\_id, scale (`rx` · `scaled` · `adapted`), score jsonb, published, client\_op\_id.
  - `result_sets`: result\_id, block\_id, order, load\_kg, reps.
  - `class_ratings`: session\_id, user\_id, score 1-5, comment.
- **Perfil deportivo:**
  - `athlete_metrics`: user\_id, kind (`pace_5k` · `ski_2k` · `1rm_back_squat`…), value, unit, source, measured\_at.
  - `load_entries`: user\_id, date, minutes, rpe, source.
- **`health.health_flags`:** user\_id, box\_id, zone, severity, avoid text\[\], allowed text\[\], review\_at, consent\_id. Las columnas de texto libre van cifradas con pgsodium.
- **Competiciones:** `leagues`, `seasons`, `divisions`, `events`, `event_tests`, `heats`, `teams`, `entries`, `scores`, `score_validations`, `box_standings`.
- **`private.audit_log`:** actor\_id, action, table, row\_id, at. Se rellena con un trigger en `health.*` y `billing.*`.

**Funciones RPC obligatorias (fase 1)**

- **`book_class(session_id, client_op_id)`:**
  - Bloquea la sesión con `SELECT … FOR UPDATE`.
  - Comprueba plaza, que la tarifa tenga clases disponibles y los bloqueos por ausencias.
  - Devuelve `booked` o `waitlist` con su posición.
- **`cancel_booking(booking_id)`:** aplica la regla de 2 h y, si libera plaza, llama a `offer_next_waitlist(session_id)`.
- **`offer_next_waitlist`:** marca `offered` con `offered_until = now() + 15 min` y encola el aviso.
- **`accept_offer(booking_id)`:** solo si `now() < offered_until`.
- **`publish_workout(workout_id)`:** calcula los objetivos por socio llamando a la lógica de `domain-core` compilada en SQL o en una Edge Function, y guarda `personal_targets`.
- **`submit_result(payload, client_op_id)`:** escala, series y bloques extra en una transacción.

**Tareas programadas (pg\_cron)**

| Cada | Tarea |
| --- | --- |
| 1 min | Caducar ofertas de la lista de espera y ofrecer al siguiente |
| 5 min | Enviar la cola de notificaciones |
| Diario, 03:00 | Alertas de retención, compromiso, carga y fatiga; borrar datos caducados (salud de socios de baja, vídeos de competición) |
| Diario, 04:00 | Agregados de zonas para correr (mínimo 20 personas por zona) |
| Semanal | Clasificación de la liga y copia de seguridad lógica de comprobación |

**Hecho cuando:**

- `supabase db reset` levanta todo con `seed.sql`, con Box Vallecas, 4 coaches, 30 socios y 2 semanas de clases.
- Hay pruebas pgTAP para cada política y cada RPC.
- Hay una prueba de carga de `book_class`: 50 reservas a la vez por la última plaza dan exactamente 1 `booked`.

### 3. `security-privacy` — Seguridad y protección de datos

**Misión:** que nadie vea lo que no debe y que todo sea legal. Tiene derecho de veto sobre cualquier PR que toque `health`, `billing` o la autenticación.

**Entrega:**

- **`docs/security/threat-model.md`:** actores, activos y las 10 amenazas principales con su mitigación. Entre ellas:
  - un coach que mira datos de salud de otro box;
  - un socio que se apunta saltando la lista de espera;
  - un webhook falso;
  - fuga de vídeos;
  - escalada de rol.
- **Matriz de permisos rol × tabla × operación,** y pruebas pgTAP que la verifican en `supabase/tests/security/`.
- **Consentimientos:**
  - Tabla `consents` con tipo, versión, fecha y revocación.
  - Revocar el de salud borra `health.*` del socio en ese box en menos de 24 h.
- **Derechos del usuario:** exportar en JSON y ZIP; borrar la cuenta con 30 días de gracia y anonimización de resultados en las clasificaciones («Socio eliminado»).
- **Documentos legales en `docs/security/legal/`,** que luego revisa una persona:
  - plantilla del contrato de encargado con el box;
  - registro de actividades de tratamiento;
  - evaluación de impacto (EIPD) de los datos de salud.
- **Endurecimiento:**
  - Verificación en dos pasos (TOTP) obligatoria para `owner` y admin.
  - Límites de peticiones en el inicio de sesión y en las Edge Functions.
  - Webhooks verificados por firma.
  - Cabeceras de seguridad en la web (CSP).
  - Secretos solo en el servidor.
  - Revisión de dependencias semanal.

**Hecho cuando:** la matriz está cubierta por pruebas al 100 % y un análisis con OWASP ZAP sobre la web no da problemas altos.

### 4. `domain-core` — Reglas de negocio

**Misión:** toda la lógica que decide algo vive aquí, en funciones puras de TypeScript sin dependencias de interfaz. Móvil, web y Edge Functions la importan.

**Módulos y reglas exactas**

| Módulo | Regla |
| --- | --- |
| `targets` | Ritmo = `pace_5k + offset_s`. Carga = `round(pct × 1RM / 2.5) × 2.5`. Estación = `pct × mejor marca`. Sin dato: valor por nivel y `estimated: true` |
| `booking` | Cancelación libre hasta 2 h; 3 ausencias en 30 días bloquean 48 h; oferta de 15 min; prohibido reservar sin conexión (`requiresOnline: true`) |
| `load` | Carga de la sesión = minutos × RPE. Ratio = suma de 7 días / (suma de 28 días / 4). Zonas: < 0,8 baja, 0,8-1,3 buena, > 1,3 alta |
| `engagement` | 0-100 = 40 asistencia + 20 resultados + 20 relación + 20 progreso, cada parte normalizada frente a las últimas 4 semanas del socio. Devuelve también los motivos |
| `retention` | Alerta si: 10 días sin asistir; frecuencia < 50 % de su media; días 30-60 de alta; días 365-395 |
| `league` | Rendimiento 50 % (los 15 mejores por categoría, puntos 100-5·(puesto-1), mínimo 5), participación 25 %, mejora 15 %, juego limpio 10 %. Divisiones S < 60, M 60-150, L > 150 |
| `plates` | Discos \[25, 20, 15, 10, 5, 2,5, 1,25\] en orden voraz; barras de 20, 15 o 10 kg |
| `hyrox` | Predicción por suma de tramos; carrera comprometida = media de los km tras estación / ritmo en fresco; Roxzone % = tiempo de transiciones / ritmo medio de carrera |
| `billing-rules` | Cambio de tarifa el día 1 o prorrateo por días; aviso de 30 días en cambios de precio; congelación de hasta 2 meses al año |

**Hecho cuando:** hay un 100 % de cobertura de ramas en `packages/core` y cada regla tiene casos límite documentados en su prueba.

## Agentes de producto

### 5. `design-system` — Diseño y componentes

**Misión:** pasar el lienzo de Argos a código reutilizable, para que móvil y web se vean iguales sin copiar estilos.

**Tokens en `packages/ui/tokens.ts`,** exportados también como variables CSS y como tema de Tailwind:

| Token | Claro | Oscuro |
| --- | --- | --- |
| `accent` (naranja Argos) | #FF5A1F | #FF5A1F |
| `lime` (destacado sobre oscuro) | #C6FF3D | #C6FF3D |
| `ink` (texto sobre acento) | #0C0D10 | #0C0D10 |
| `bg`, `surface`, `surface2`, `border`, `text`, `textDim`, `textFaint` | se copian del `palette()` del lienzo | ídem |
| Estados: `success`, `warn`, `danger`, `highlight` (+ fondos) | del lienzo | del lienzo |
| Tipografía | Archivo (títulos, ancho 112 %, 800) y Schibsted Grotesk (texto) | ídem |
| Radios y espaciado | 8 / 10 / 12 / 14 / 16 / 18 / 999; espaciado en múltiplos de 2 | ídem |

**Componentes:**

- **Base:** Button (acento, oscuro, fantasma, peligro), Badge (ok, warn, off, hot, danger), Card, DarkCard, Tabs segmentadas, Chip, Toggle, Stepper (+ y −), Input, ListRow, KPI, Table (web), Sheet (móvil), EmptyState, Skeleton.
- **Específicos:**
  - `Anatomy`: figura con músculos iluminados, basada en react-native-body-highlighter (licencia MIT), versión web y móvil.
  - `PosePreview`: la miniatura del maniquí.
  - `PlatesBar`.
  - `OccupancyBar`: apuntados y plazas.
  - `HeatLane` (simulacro).
  - `RaceCard`: tarjeta de carrera para compartir, exportable a imagen.
  - `SignaturePad`.
- **Accesibilidad:**
  - Contraste AA comprobado en las dos paletas.
  - Etiquetas `accessibilityLabel` y `aria-*`.
  - Respeta el tamaño de texto del sistema hasta un 130 %.
  - Movimiento reducido.

**Hecho cuando:** existe un catálogo navegable (Storybook web y una pantalla oculta `/_catalog` en la app) con todos los componentes en claro, oscuro y estado deshabilitado, revisado contra el lienzo.

### 6. `mobile` — App móvil (socio y coach)

**Misión:** la app Expo para iOS y Android. Una sola app con dos modos: socio y coach (se activa si el usuario tiene rol de coach en algún box).

**Estructura:**

```
apps/mobile/src/
  app/                 # Expo Router: (auth), (athlete)/(tabs), (coach), modals
  features/<epica>/    # pantallas, hooks y llamadas de cada épica
  offline/             # (dueño: realtime-offline)
  integrations/        # (dueño: integrations)
  lib/supabase.ts, lib/query.ts, lib/sentry.ts
```

**Librerías decididas:**

- **Acceso:** `expo-apple-authentication`, `@react-native-google-signin/google-signin`, `expo-local-authentication` (Face ID o huella) y `expo-secure-store` (sesión).
- **Medios:** `expo-image-picker` y `expo-camera` (vídeo de técnica y pizarra), `expo-video`.
- **Mapas y gráficos:** `@maplibre/maplibre-react-native`, `react-native-svg` y `victory-native`.
- **Sistema:** `expo-notifications` (token APNs), `expo-sharing` y `react-native-view-shot` (tarjeta de carrera), `expo-localization`.

**Pantallas por fase** (nombres iguales a los tableros del lienzo):

- **F1:**
  - Registro, Desbloqueo, Onboarding, UnirseBox, DocumentosFirma.
  - Home, Box, ReservarClase, WODObjetivos, RegistrarResultado, CheckinSalud.
  - AvisosBox, Perfil, Ajustes, Idioma, MisDatos, EliminarCuenta.
  - Modo coach: CoachClase.
  - SinConexion.
- **F2:** PerfilHyrox, TarjetaCarrera, EquipoCarrera, CargaFatiga, CalculadoraDiscos, Conexiones, Ejercicios y EjercicioDetalle (anatomía).
- **F3:** Primeros90, VideoTecnica.
- **F4:** MiTarifa, TiendaBox, ReservarSesion, Premium, Suscripcion.
- **F5:** CompeticionesApp, EventoDetalle, EnviarResultado, Liga.
- **F6:** ZonasCarrera, PantallaBloqueo y widgets (nativos).

**Reglas:**

- **Datos:** TanStack Query para leer y escribir, con claves por box (`['box', boxId, 'sessions', date]`). Lo que viene de Realtime invalida la consulta correspondiente.
- **Sin conexión:**
  - Toda escritura pasa por la cola de `offline/`.
  - Los botones de reservar, pagar y chatear se desactivan, con el motivo traducido.
- **Interfaz:** ningún estilo suelto; solo componentes de `packages/ui`.
- **Rendimiento:**
  - Arranque en frío por debajo de 2,5 s en un Android medio.
  - Listas con FlashList.
  - Imágenes con expo-image.

**Hecho cuando:** los flujos de Maestro de la fase pasan en el simulador de iOS y en el emulador de Android, y la build de EAS se instala por TestFlight y la prueba interna de Google Play.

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

## Agentes especialistas

### 8. `payments` — Pagos

**Misión:** cobrar sin guardar datos de pago y sin perder un recibo. Solo empieza en la fase 4, con el alta fiscal hecha y la producción en la UE.

**Tres circuitos:**

| Circuito | Quién paga a quién | Pieza | Detalle |
| --- | --- | --- | --- |
| Plan del box | Box → Argos | Stripe Billing en la cuenta de Argos | Productos `box_starter` (49,99 €/mes) y `box_hyrox` (79 €/mes) y sus versiones anuales; 3 meses de prueba para los 10 primeros (cupón); Customer Portal para tarjeta y facturas |
| Cuotas de socios, tienda y servicios 1:1 | Socio → box | Stripe Connect con cuentas Express del box, cobros directos (el box es el comercio y el acreedor SEPA) | SEPA con SetupIntent y mandato; suscripciones en la cuenta conectada por tarifa; comisión de Argos opcional (`application_fee_percent`), por defecto 0 |
| Pro estético (atletas sin box) | Socio → Argos | StoreKit 2 y Google Play Billing | Comprobación en el servidor: App Store Server API y notificaciones V2; Google Play Developer API y notificaciones en tiempo real (Pub/Sub); tabla `billing.entitlements` como única fuente de verdad |

**Edge Functions:**

- **Webhooks:** `billing-stripe-webhook` (firma verificada; idempotencia por `event.id`), `billing-appstore-notify` y `billing-play-rtdn`.
- **Acciones:** `billing-connect-onboard` (enlace de alta de la cuenta del box), `billing-change-plan` (cambio de tarifa con prorrateo según `domain-core/billing-rules`) y `billing-update-iban` (nuevo SetupIntent y mandato; el antiguo se desactiva cuando el nuevo está confirmado).

**Reglas:**

- **Datos:** nunca se guarda el IBAN ni el número de tarjeta, solo `payment_method_id`, los 4 últimos dígitos y la entidad.
- **Recibos devueltos:** reintento automático a los 5 días, aviso al socio con un enlace para cambiar el IBAN y gastos repercutibles según el ajuste del box.
- **Facturas:** numeración por box y serie anual, con el NIF del box; PDF generado por Stripe.
- **Tiendas de apps:** las cuotas del box se cobran fuera porque son servicios que se consumen fuera de la app. Pro (2,99 €/mes o 19,99 €/año) es un extra digital: quita anuncios y desbloquea temas, iconos, marcos y skins. Pasa por las tiendas. Los socios de un box que paga Argos lo tienen incluido. La tabla billing.entitlements solo guarda ads\_free y cosmetics: ninguna función de entrenamiento se comprueba contra ella, porque todas son gratis.

**Hecho cuando:** en el modo de prueba de Stripe se completa un mes con altas, cambios de tarifa, un cambio de IBAN, una devolución con reintento, una congelación y una baja, y el informe cuadra al céntimo con `billing.*`.

### 9. `integrations` — Integraciones externas

**Misión:** traer actividades y datos de salud de otros servicios, siempre con permiso del usuario y sin duplicados.

| Fuente | Cómo | Qué se importa |
| --- | --- | --- |
| Strava | OAuth 2 + webhook de suscripción; `sync-strava` respeta los límites de la API con cola y reintentos | Carreras: fecha, distancia, tiempo, ritmo, desnivel, frecuencia cardíaca media y trazado (solo para las zonas agregadas, nunca público) |
| Apple Salud | HealthKit desde la app (`react-native-health`), lectura en segundo plano al abrir la app | Entrenamientos, frecuencia cardíaca en reposo y en sesión, sueño (opcional, para el check-in) |
| Health Connect | `react-native-health-connect` | Lo mismo que Apple Salud |
| Garmin | Garmin Connect Developer Program (requiere aprobación; solicitarla en la fase 0); webhooks `sync-garmin` | Actividades y frecuencia cardíaca |
| Calendario | Archivo `.ics` por socio con sus reservas (`/api/cal/[token].ics`) | Clases reservadas |
| AimHarder y Resawod | Importación CSV de socios (fase 1); sincronización de horario si ofrecen API o exportación (investigar en fase 3) | Socios, tarifas, horario |

**Reglas:**

- **Formato común:** toda actividad se normaliza a `activities` (source, external\_id único por fuente, started\_at, sport, duration\_s, distance\_m, avg\_hr, rpe nulo).
- **Duplicados:** se eliminan por solape de horario de más del 80 %, con prioridad Garmin > Apple Salud y Health Connect > Strava.
- **Desconexión:** desconectar una fuente revoca su token y borra lo importado si el usuario lo pide.

**Hecho cuando:** una carrera hecha con un Garmin que también está en Strava y en Apple Salud aparece una sola vez y alimenta el ritmo de 5K y la carga.

### 10. `realtime-offline` — Notificaciones, tiempo real y sin conexión

**Misión:** que los avisos lleguen a tiempo, que lo que cambia se vea en directo y que la app funcione en un box sin cobertura.

**Notificaciones:**

- **Cola y envío:**
  - Tabla `private.notification_queue`: user\_id, kind, payload, channel (`push` · `email` · `inbox`), send\_after, status.
  - `notify-dispatch` la procesa cada minuto.
- **iOS:** APNs con token `.p8`, HTTP/2, `apns-push-type` alert o liveactivity.
- **Android:** de momento bandeja de avisos dentro de la app (`inbox`) y email; dejar la interfaz preparada para FCM.
- **Preferencias:** por usuario y tipo (`waitlist_offer` es crítica: siempre se envía), con horas de silencio.

**Tiempo real (Supabase Realtime):**

| Canal | Para qué |
| --- | --- |
| `session:{id}` | Plazas y lista de espera en directo |
| `box:{id}:board` | Pizarra con resultados al publicar |
| `event:{id}:heat:{n}` | Tiempos del evento y pantalla de TV |
| `simulation:{id}` | Tablet de tiempos y tarjetas |

**Sin conexión (app móvil):**

- **Copia local:** expo-sqlite guarda los WODs de la semana, las marcas, el perfil y la calculadora.
- **Cola de envíos:**
  - Tabla local `outbox` con id, op, payload, client\_op\_id y attempts.
  - Se envía al recuperar la conexión con espera exponencial.
  - Si hay un conflicto, gana el servidor y se avisa al usuario.
- **Prohibido sin conexión** (controlado por `requiresOnline` de `domain-core`): reservar, lista de espera, pagar, tienda y chat.

**Hecho cuando:**

- Una prueba de Maestro con el modo avión apunta un resultado, vuelve la red y el resultado aparece en la pizarra una sola vez.
- Una oferta de la lista de espera llega en menos de 60 s.

### 11. `recognition` — Reconocimiento y textos con reglas (sin IA)

**Misión:** leer imágenes y escribir textos sin IA generativa ni modelos externos: reconocimiento de texto y códigos del propio dispositivo, un diccionario propio y reglas fijas. Sin coste por uso y sin que las fotos salgan del teléfono.

| Función | Cómo | Entrada → salida |
| --- | --- | --- |
| Lectura de la pizarra | Reconocimiento de texto del sistema en local (Apple Vision en iOS, ML Kit Text Recognition en Android, Tesseract.js en el navegador para el panel web) y un analizador propio | Foto → líneas de texto → `WorkoutDraft`, con un diccionario de movimientos, abreviaturas y unidades (KB, WB, T2B, DU, @80 %, 24/16, 5x3, AMRAP, EMOM, For time). Lo que no encaja va a `uncertain[]` y se pregunta al coach |
| Escáner de nutrición | Lector de códigos de barras del sistema y Open Food Facts; si el producto no está, lectura de la tabla nutricional con el mismo reconocimiento de texto | Código o etiqueta → valores por 100 g → ración confirmada por el socio |
| Plantillas de ciclo | Plantillas versionadas en `packages/core/templates/` (Hyrox 14 semanas, fuerza, volumen) y reglas de material y de carga | Objetivo, semana del ciclo y material del box → borrador de 3 días que el coach edita |
| Análisis de sesión y resumen semanal | Reglas de `domain-core` que detectan hechos (salida rápida, Roxzone alta, días sin hidratos antes del WOD) y frases con plantillas ICU | Datos → 2 o 3 frases en el idioma del socio |
| Avisos en 5 idiomas | Plantillas de avisos frecuentes traducidas por personas (con `i18n`) | El texto libre del coach se envía tal como lo escribe |
| Comentarios de clases | Etiquetas que el socio elige al valorar (música, calentamiento, explicación, nivel…) y recuento | Las 3 etiquetas más repetidas por clase |

**Reglas:**

- **Nada de IA generativa ni llamadas a modelos externos.** Volver a plantearlo exige un ADR aprobado por el responsable del producto.
- **Diccionario versionado** en `packages/recognition/dictionary/`: movimientos, sinónimos en 5 idiomas y abreviaturas. Cada error real de lectura se convierte en una entrada nueva y en una prueba.
- **Sin fotos en el servidor:** el reconocimiento se hace en el dispositivo y solo se suben el texto y los números confirmados.
- **Confirmación humana:** el coach o el socio confirman siempre lo leído antes de guardarlo.

**Hecho cuando:** 20 fotos reales de pizarras dan al menos un 85 % de líneas correctas sin editar, con las dudosas marcadas, y 50 productos de supermercado se encuentran por código o se leen bien por etiqueta.

### 12. `i18n` — Idiomas y formatos

**Misión:** la app y la web en español, inglés, francés, italiano y portugués, con unidades y formatos de cada país.

**Entrega:**

- **Archivos de textos:** `packages/i18n/locales/{es,en,fr,it,pt}/<namespace>.json` en formato ICU MessageFormat (plurales y género). Un namespace por épica.
- **Herramientas:**
  - `i18n:check` en CI falla si falta una clave en `es` o `en`, o si hay claves que no se usan.
  - FR, IT y PT pueden ir con traducción automática marcada para revisar.
- **Formatos:**
  - Funciones de `Intl` para fechas, horas, números y moneda.
  - Preferencia del usuario de kg o lb y de km o millas; se guarda siempre en kg y metros.
- **Contenido:**
  - Catálogo de movimientos con `movement_translations`.
  - Glosario de términos que no se traducen (wall ball, thruster, AMRAP, EMOM, RX).
- **Legales:** los textos legales y los documentos para firmar se marcan como «requiere traducción humana» y no se publican en un idioma sin revisar.

**Hecho cuando:** cambiar el idioma en Ajustes cambia toda la app sin reiniciarla, y ninguna pantalla de la fase tiene textos cortados en alemán de prueba (pseudolocalización con +40 % de longitud).

## Agentes de calidad y despliegue

### 13. `qa` — Pruebas y calidad

**Misión:** que nada llegue a producción sin probar. Revisa cada PR contra la definición de hecho y puede bloquearlo.

**Pirámide de pruebas:**

| Nivel | Herramienta | Qué cubre | Mínimo |
| --- | --- | --- | --- |
| Unitarias | Vitest | `packages/core` (reglas), utilidades, esquemas Zod | 100 % de ramas en core; 80 % en el resto |
| Base de datos | pgTAP | Políticas RLS por rol, RPC, triggers de auditoría | Cada política y cada RPC |
| Componentes | Testing Library | Componentes de `packages/ui` en sus estados | Cada componente |
| Extremo a extremo web | Playwright | Flujos del panel del box por rol | 1 flujo feliz + 1 de error por épica |
| Extremo a extremo móvil | Maestro | Flujos de la app en iOS y Android | Los flujos críticos de la fase |
| Accesibilidad | axe (web) y revisión manual con VoiceOver y TalkBack | Contraste, etiquetas, foco | Sin fallos graves |
| Carga | k6 | `book_class`, pizarra y evento en directo | 50 reservas simultáneas; 500 espectadores en un evento |

**Datos de prueba:**

- `supabase/seed.sql` con Box Vallecas: 4 coaches, 30 socios, 2 semanas de clases, tarifas 13/16/24/36, una liga con 3 boxes y un evento.
- Usuarios fijos por rol (`owner@test`, `coach@test`, `athlete@test`, `admin@test`) con contraseña de entorno.
- Fábricas de datos en `packages/testing/factories.ts`.

**Flujos críticos que no pueden fallar nunca:**

1. Reservar la última plaza con 50 personas a la vez.
2. Liberar una plaza y que el primero de la lista de espera la reciba.
3. Apuntar un resultado sin conexión y que aparezca una sola vez.
4. Un coach no ve el diagnóstico de un socio; otro box no ve nada.
5. Cambiar el IBAN y que el siguiente recibo use el nuevo.
6. Borrar la cuenta y que no quede rastro identificable.

**Hecho cuando:** la CI ejecuta todo en cada PR en menos de 15 minutos, y los 6 flujos críticos están en verde antes de cada versión.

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

### 15. `pentest` — Auditoría ofensiva (equipo rojo)

**Misión:** atacar Argos como lo haría un atacante real y demostrar, con pruebas repetibles, que las barreras de «Seguridad frente a ataques» funcionan. No escribe código de producto: solo pruebas de ataque, informes y peticiones de arreglo. Tiene derecho de veto, igual que `security-privacy`, sobre el cierre de cualquier etapa.

**Reglas de actuación (obligatorias):**

- **Solo se ataca lo nuestro:** entornos `local`, `preview` y `staging`. Producción solo en una ventana autorizada por escrito, y nunca con pruebas destructivas.
- **No se ataca a los proveedores** (Supabase, Vercel, Stripe, Apple, Google), solo nuestra configuración y nuestro código. Antes de empezar se leen y se cumplen las políticas de pruebas de seguridad de cada proveedor.
- **Solo datos ficticios:** dos boxes de prueba (A y B), cada uno con socio, coach, dueño y un administrador. Nunca datos reales.
- **Sin denegación de servicio:** las pruebas de carga van con k6 y con límites acordados de antemano.
- **Todo queda registrado:** qué se lanzó, cuándo y desde dónde, para no confundir una prueba con un ataque real.

**Cuatro capas de pentest**

| Capa | Cuándo | Qué hace | Quién |
| --- | --- | --- | --- |
| A · En cada PR | Siempre, en CI | Análisis de código (Semgrep y CodeQL), secretos (gitleaks y escaneo del paquete compilado), dependencias (Socket y `pnpm audit`), avisos de seguridad de Supabase, prueba de dos boxes y pruebas negativas de la API | Automático; bloquea el PR |
| B · Cada noche | Contra `staging` | OWASP ZAP (escaneo completo y de API), nuclei, testssl.sh, comprobación de cabeceras, MobSF sobre el último APK e IPA, y fuzzing de cada función de la API a partir de sus esquemas Zod | Automático; abre una incidencia y avisa |
| C · Al cerrar cada etapa | Contra `staging` | El catálogo completo de ataques manuales de abajo, más las listas de OWASP ASVS nivel 2, MASVS y API Security Top 10 | Agente `pentest` y revisión de una persona |
| D · Externa | Antes del piloto, antes de los cobros, antes del lanzamiento y después una vez al año | Pentest de caja gris (con cuentas de prueba y documentación) por una empresa independiente con certificación (CREST u OSCP) | Empresa externa |

**Catálogo de ataques (capa C)**

Cada caso tiene un resultado esperado. Si no se cumple, es un hallazgo.

| Área | Ataque que se intenta | Resultado esperado |
| --- | --- | --- |
| Base de datos | Con la clave publicable y sin sesión, pedir cada tabla de cada esquema por REST | 404 o 401 y cero datos |
| Base de datos | Introspección de GraphQL y del esquema OpenAPI de la API | Desactivado o solo muestra el esquema `api` |
| Base de datos | Inyección SQL en parámetros de funciones, búsquedas y filtros | Sin efecto; consultas siempre parametrizadas |
| Base de datos | Llamar como usuario normal a funciones internas (tareas programadas, administración) | Denegado |
| Base de datos | Conectar a Postgres desde una IP no permitida o sin SSL | Conexión rechazada |
| Claves | Descompilar el APK (jadx y apktool) y el IPA, y extraer el paquete JavaScript, buscando secretos | Solo aparecen claves públicas |
| Claves | Buscar source maps públicos en la web y en la app | No hay ninguno público; solo están en Sentry |
| Claves | Revisar el historial completo de git | Ningún secreto en ningún commit |
| Cuentas | Fuerza bruta y relleno de credenciales filtradas en el inicio de sesión | Captcha, bloqueo temporal y alerta |
| Cuentas | Enumerar emails en registro, inicio de sesión y recuperación, también midiendo tiempos | Misma respuesta y mismo tiempo |
| Cuentas | Manipular el token: algoritmo `none`, firma cambiada, rol o box cambiados, token caducado | Rechazado |
| Cuentas | Reutilizar un token de refresco robado | Se cierran todas las sesiones de esa cuenta |
| Cuentas | Saltarse el doble factor en operaciones que lo exigen | Denegado |
| Cuentas | Reutilizar un enlace de recuperación, usarlo caducado o envenenar el host del enlace | Rechazado |
| Cuentas | Cambiar email, contraseña o IBAN sin volver a identificarse | Denegado |
| Cuentas | Inicio con Apple o Google con `redirect_uri` o `state` manipulados | Rechazado |
| Datos ajenos | Socio A lee o cambia reservas, resultados, salud, mensajes o exportaciones de B | Cero filas o 403 |
| Datos ajenos | Coach del box A accede a socios, clases o datos del box B | Cero filas o 403 |
| Datos ajenos | Un socio se da a sí mismo rol de coach o de dueño editando su perfil o `box_members` | Denegado |
| Datos ajenos | Reservar más plazas de las que hay o saltarse la lista de espera con peticiones simultáneas | Nunca más plazas que el aforo |
| Datos ajenos | Adivinar rutas de archivos o reutilizar un enlace firmado caducado | Denegado |
| Datos ajenos | Suscribirse al canal en tiempo real de otro box o de otro usuario | Denegado |
| Pagos | Webhook falso, sin firma o repetido | Rechazado, o ignorado si está repetido |
| Pagos | Cambiar el importe o el producto desde el cliente | El servidor recalcula el precio |
| Pagos | Activar Pro con un recibo falso o editando los derechos de la cuenta | Denegado; solo valen recibos validados con Apple y Google |
| Pagos | Crear cuentas falsas para abusar de los referidos | Límites y revisión |
| Web | XSS almacenado en publicaciones, nombres, comentarios y nombres de box; XSS reflejado | Se muestra como texto; la CSP bloquea scripts |
| Web | CSRF en las acciones del panel del box y de administración | Rechazado |
| Web | Meter el panel en un iframe (clickjacking) | Bloqueado por `frame-ancestors` |
| Web | SSRF en cualquier función que descargue una URL (avatar, importaciones) | Solo dominios permitidos y nunca direcciones internas |
| Archivos | Subir un SVG con script, archivos políglotas, archivos enormes o con extensión falsa | Rechazado |
| Archivos | Subir una foto con ubicación GPS | Se guarda sin EXIF |
| App móvil | Buscar tokens en el almacenamiento normal, en copias del teléfono y en los registros | Solo en Keychain y Keystore; nada en registros |
| App móvil | Abrir pantallas privadas con enlaces profundos manipulados | Exige sesión y permisos |
| App móvil | Tráfico sin cifrar o interceptado con un proxy | Solo TLS; sin tráfico en claro |
| App móvil | Servir una actualización OTA no firmada | La app la rechaza |
| Administración | Entrar al panel sin doble factor o desde una red no permitida | Denegado y con alerta |
| Administración | Comprobar que cada acción queda en la auditoría | Registro completo y sin poder borrarse |
| Abuso | Disparar envíos masivos de emails o avisos (bombardeo) | Límites por usuario y por IP |
| Infraestructura | Subdominios huérfanos, DNS (SPF, DKIM y DMARC), TLS, cabeceras y vistas previas sin contraseña | Sin subdominios secuestrables; todo correcto |
| Profesionales | Un profesional lee clientes de otro profesional o ámbitos que el cliente no ha compartido o ha revocado | Cero filas o 403, también justo después de revocar |
| Profesionales | Un coach intenta ver el diagnóstico o los documentos de un socio en readaptación | Solo ve la restricción |
| Profesionales | Activar fichas de clientes sin colegiación verificada o sin contrato de encargo firmado | Bloqueado |
| Profesionales | Cambiar el precio de una cita desde el cliente, o reservar un hueco ya ocupado con peticiones simultáneas | El servidor usa el precio del profesional; nunca dos citas en el mismo hueco |
| Profesionales | Subir un documento con malware, abrir uno con un enlace caducado o sin quedar registrado | Rechazado; toda apertura queda en la auditoría |
| MCP | Usar un token con nutrition:read para leer entrenos, mensajes o datos de otro usuario | Denegado y registrado |
| MCP | Robar o reutilizar un token, saltarse PKCE o registrar un cliente con una redirección maliciosa | Rechazado |
| MCP | Meter instrucciones en un mensaje o una nota para que el asistente de otra persona las ejecute (inyección de instrucciones) | El texto llega marcado como dato no confiable y ninguna herramienta escribe sin confirmación |
| MCP | Que propose\_plan\_change cambie el plan publicado, o seguir usando el acceso después de revocarlo | Solo crea un borrador; la siguiente llamada tras revocar falla |

**Gravedad y plazos de arreglo**

Cada hallazgo se puntúa con CVSS 4.0.

| Gravedad | Plazo para arreglar | Efecto |
| --- | --- | --- |
| Crítica | 24 horas | Se para todo el desarrollo hasta arreglarlo; si afecta a producción, se activa la guía de incidencias |
| Alta | 7 días | Bloquea el cierre de la etapa |
| Media | 30 días | Debe estar arreglada antes de la siguiente puerta de seguridad |
| Baja | Siguiente etapa | Se registra y se planifica |

**Regla de oro:** cada hallazgo se convierte en una **prueba automática** que reproduce el ataque, en `tests/security/` o `supabase/tests/security/`. El arreglo solo se acepta cuando esa prueba pasa, y la prueba se queda para siempre en CI. Así un fallo no puede volver.

**Informe de cada ronda** en `docs/security/pentest/<fecha>/informe.md`:

1. Alcance, versión probada, fechas y reglas de actuación.
2. Resumen para decidir: número de hallazgos por gravedad y si la etapa puede cerrarse.
3. Hallazgos. De cada uno:
   - identificador y título;
   - gravedad CVSS;
   - pasos exactos para reproducirlo;
   - impacto;
   - recomendación;
   - prueba automática asociada;
   - estado.
4. Anexo con todos los casos del catálogo que se han superado.
5. Repetición de las pruebas tras los arreglos, con fecha.

**Solo escribe en:** `tests/security/`, `supabase/tests/security/`, `docs/security/pentest/` y `.github/workflows/security-*.yml`. Para arreglos, deja una petición al agente dueño en `docs/requests/`.

**Hecho cuando:**

- Las capas A y B funcionan en CI y avisan.
- El catálogo completo se ha ejecutado contra `staging` sin hallazgos críticos ni altos abiertos.
- La empresa externa entrega su informe y la repetición de sus pruebas no deja críticos ni altos abiertos.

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

## Ampliación: nutrición (fase 3)

No es un contador de calorías más: los objetivos salen del entrenamiento de cada día. Es gratis para todos los atletas y también se ofrece como servicio 1:1 del box (nutricionista). Pantallas del lienzo: Nutricion, NutricionRegistrar, NutricionEscaner, NutricionObjetivos, NutricionProgreso, NutricionCarrera, Nutricionista y BoxNutricion.

| Agente | Qué hace |
| --- | --- |
| `db-backend` | Tablas en el esquema `health`: `nutrition_goals` (objetivo, g de proteína por kg, ajuste por carga, modo sin números, compartir), `nutrition_targets` (objetivo diario calculado), `meals` y `meal_items` (fuente: manual, etiqueta, código de barras, receta, importada; `external_id` único), `body_metrics` (peso, cintura), `nutrition_shares` (socio ↔ nutricionista con consentimiento), `nutrition_plans` (plantillas y plan de carrera). RLS: el socio y su nutricionista con consentimiento; los coaches nunca. |
| `domain-core` | Módulo `nutrition`: proteína = peso × g/kg; hidratos según la carga del día (descanso, normal, alta, doble sesión); agua según minutos y sudor; media de peso de 7 días; plan de carrera (carga de unos 7 g/kg el día antes, desayuno 3 h antes, 30–60 g de hidratos por hora en carrera de más de 75 min). Suelo de seguridad: nunca un objetivo por debajo del 80 % del gasto estimado; si el objetivo lo pide, avisar y recomendar un profesional. |
| `integrations` | Lectura de nutrición desde Apple Salud y Health Connect (lo que escriben MyFitnessPal, Yazio, MacroFactor y otras); peso de básculas; base de alimentos por código de barras (Open Food Facts, licencia ODbL). |
| `recognition` | Escáner: código de barras → producto en Open Food Facts; si no está, lectura de la tabla nutricional con el reconocimiento de texto del móvil y confirmación de cada número. Resumen semanal con reglas fijas y plantillas de texto. La imagen no sale del teléfono. |
| `mobile` | Las 7 pantallas del socio. Modo sin números en toda la sección. Sin rachas ni avisos de «te has pasado». |
| `web` | Panel del nutricionista en `/box/[slug]/servicios/nutricion`: socios que comparten, adherencia, avisos, plantillas y citas. Solo con el rol `nutritionist`, nuevo. |
| `payments` | Primera visita y seguimiento mensual como servicios 1:1 del box (reparto configurable, por defecto 70 / 30). |
| `security-privacy` | Las comidas y el peso son datos de salud: consentimiento propio, exportación, borrado y la EIPD ampliada. Revisión de textos para no fomentar conductas de restricción. |
| `qa` | Prueba de que un coach no ve nada de nutrición y de que el modo sin números no muestra cifras en ninguna pantalla. |

**Sin IA en todo el producto.** La predicción de tiempo, la carrera comprometida, los objetivos del WOD, el ajuste semanal del plan y los objetivos de nutrición son reglas de `domain-core`: deterministas, explicables y sin coste por uso. Donde hay que leer una imagen o escribir una frase, se usa reconocimiento del dispositivo y plantillas:

- pizarra: reconocimiento de texto y diccionario de movimientos;
- programación del coach: plantillas de ciclo y reglas de material y carga;
- análisis de cada sesión: hechos detectados por reglas y frases con plantillas;
- nutrición: código de barras, lectura de la etiqueta y recetas guardadas;
- resumen semanal de nutrición: reglas que cruzan comidas y rendimiento.

## Ampliación: comunidad de clase y nuevos negocios (fases 3 a 5)

Pantallas del lienzo:

- **Comunidad:** Comunidad, Publicar, Hilo de la clase, Perfil público, Notificaciones y Competir.
- **Negocios:** Boxes cerca, Pago de clase suelta, Inscripción a eventos, Reto patrocinado, Regalar e invitar y Profesionales.
- **Coach:** Modo coach.
- **Panel del box:** Captación, Formación y Merchandising.
- **Administración:** Retos patrocinados.
- **Web:** Para empresas y Página pública del box.

| Agente | Qué hace |
| --- | --- |
| `db-backend` | Tablas `posts` (con `session_id` y `result_id` opcionales, `audience` y `allow_copy`), `post_tags`, `reactions` (incluida la reacción en bloque a toda una sesión), `comments`, `notifications`, `follows`, `milestones`. Negocio: `trial_bookings`, `drop_in_purchases`, `event_registrations` (con pareja y tanda), `sponsored_challenges` y `challenge_contributions`, `gift_cards`, `referrals`, `professionals` y `pro_bookings`, `merch_products` y `merch_orders`, `corporate_accounts` y `corporate_members`, `coach_certifications`. RPC `react_to_session(session_id)` y `suggest_post(user_id)`, que propone la clase del check-in y los compañeros con estado `attended` |
| `domain-core` | Reglas de hitos (50, 100, 250 clases; récords; rachas). Suma automática a retos a partir de los resultados. Elegibilidad de la clase de prueba (una por box y persona). Reparto de importes de drop-in, inscripciones, merchandising y sesiones con profesionales |
| `payments` | Cobros con Stripe Connect en la cuenta del box para drop-in, inscripciones, bonos regalo, merchandising y profesionales, con `application_fee` de Argos (por defecto 1 € por drop-in y 10 % en merchandising). Facturación mensual a empresas con Stripe Billing. Patrocinios facturados aparte desde administración |
| `realtime-offline` | Centro de notificaciones (tabla e inbox) y canal `session:{id}:feed` para el hilo de la clase |
| `mobile` | Las pantallas de comunidad y negocio de la app, y el modo coach |
| `web` | Captación, formación, merchandising, retos patrocinados y las dos páginas públicas (`/empresas`, `/box/[slug]`, esta última indexable y con datos estructurados de negocio local) |
| `integrations` | Proveedor de impresión bajo demanda para el merchandising. Enlaces de afiliado de material con marca de seguimiento propia |
| `security-privacy` | Por defecto, las publicaciones solo las ve el box. El perfil público muestra solo los récords que el atleta elige. Las marcas y las empresas reciben únicamente totales, nunca datos individuales ni de salud. Los enlaces de afiliado van siempre marcados como tales |
| `qa` | Prueba de que «chocar a la clase» crea una reacción por resultado sin duplicados. Prueba de que un drop-in cancelado con más de 2 horas devuelve el dinero. Prueba de que el informe de un reto no contiene ningún identificador personal |

## Ampliación: profesionales (Argos Nutri y Argos Fisio) y asistentes de IA (fases 3, 4 y 6)

Los nutricionistas y los fisioterapeutas pasan a tener su propia consulta dentro de Argos. Para el atleta es una razón más para abrir la app cada semana: su plan de comidas del día, sus ejercicios de readaptación, sus citas y sus mensajes. Para Argos es una fuente de ingresos que no depende de los boxes.

### Modelo de negocio

- **Dos productos para profesionales, aparte del plan del box:** Argos Nutri (dietistas-nutricionistas) y Argos Fisio (fisioterapeutas).
- **Cada profesional pone sus precios:** primera consulta, revisiones, sesiones, bonos o seguimiento mensual. El cliente paga al reservar y el dinero va por Stripe Connect a la cuenta del profesional.
- **Argos cobra al profesional una cuota mensual por usar la app.** No se queda comisión de sus consultas; solo se descuenta la de la pasarela de pago.
- **Precios de lanzamiento propuestos, a validar con 3 a 5 profesionales:**

| Plan | Precio | Incluye |
| --- | --- | --- |
| Profesional | 29 €/mes | 1 profesional, clientes ilimitados, agenda, fichas, planes, documentos y mensajes |
| Centro | 79 €/mes | Hasta 5 profesionales, agenda compartida y ficha común de nutrición y fisio si el cliente lo permite |
| Colabora con un box | Gratis el primer año | Si el box tiene plan de pago en Argos; después, plan Profesional |

- **Prueba de 30 días** para cualquier profesional.
- **Para el atleta todo esto es gratis:** buscar profesionales, pedir cita y usar su plan. Solo paga lo que le cobre el profesional.

### Pantallas del lienzo

| Pantalla | Quién la usa | Para qué |
| --- | --- | --- |
| `ProAgenda` | Profesional (web) | Citas del día, revisiones que necesitan atención, mensajes e ingresos del mes |
| `ProCliente` | Nutricionista | Ficha con peso, cumplimiento del plan cruzado con el entreno, revisión semanal, documentos y borradores del asistente del cliente |
| `ProPlan` | Nutricionista | Plan por intercambios según el tipo de día, estructura de comidas, su propia tabla de intercambios y cambios pendientes de aprobar |
| `ProFisioCliente` | Fisioterapeuta | Readaptación por fases, ejercicios pautados desde la biblioteca, registro de dolor, lo que ve el coach y documentos |
| `ProServicios` | Profesional | Servicios y precios propios, reglas de reserva, cuota de Argos, cobros por Connect y asistentes de IA |
| `NutriConsulta` | Atleta (app) | Plan del día con los intercambios que quedan, próxima cita, mensajes, documentos y qué ve el nutricionista |
| `RevisionSemanal` | Atleta | Peso, medidas opcionales, hambre, sueño, cumplimiento, comentario, fotos y documentos |
| `PedirCita` | Atleta | Elegir profesional, servicio, día y hora, y pagar al reservar |
| `FisioConsulta` | Atleta | Fase de la lesión, ejercicios de hoy, dolor del día, próxima sesión y bono |
| `AsistentesIA` | Atleta y profesional | Conectar su propio asistente por MCP, permisos por ámbito, últimos accesos y desconexión |
| `AdminProfesionales` | Administración | Verificación de colegiación, contratos de tratamiento de datos, cuotas y accesos de asistentes bloqueados |
| `WebProfesionales` | Web pública | Página para captar nutricionistas y fisios, con los planes y las garantías de privacidad |

### Datos y reglas del dominio

**Tablas nuevas** (esquemas privados `pro` y `health`, nunca expuestos a la API):

- `pro.professionals`: tipo (nutrición o fisio), colegio, número de colegiado, fecha de verificación, plan y cuenta de Stripe Connect.
- `pro.services`: nombre, duración, precio en céntimos, modalidad (presencial u online) y política de cancelación. El precio lo pone siempre el profesional.
- `pro.availability` y `pro.appointments`: huecos y citas, con estados reservada, pagada, cancelada, no presentado y hecha.
- `pro.client_links`: la relación profesional-cliente y qué comparte el cliente, por ámbito: entrenos, peso, nutrición, fotos y documentos. Cada ámbito se puede revocar.
- `health.exchange_tables` y `health.nutrition_plans`: tabla de intercambios del profesional y plan con los intercambios por grupo para cada tipo de día (descanso, entreno, doble sesión, competición).
- `health.checkins`: revisiones semanales.
- `health.rehab_programs` y `health.pain_logs`: fases, ejercicios pautados desde la biblioteca con su dosis, y registro diario de dolor.
- `health.documents`: documentos cifrados con tipo, quién lo subió y plazo de conservación.
- `pro.coach_restrictions`: solo la restricción que ve el coach, como «sin saltos», nunca el diagnóstico.
- `pro.plan_drafts`: borradores de cambios con su origen (el profesional, el asistente del cliente o el asistente del profesional) y estado (pendiente, aprobado, rechazado).
- `pro.messages`: mensajes entre cliente y profesional.

**Reglas:**

- El tipo de día sale solo del calendario de entreno (`domain-core`), y con él cambian los intercambios del plan.
- Al apuntar comida se descuentan los intercambios con la tabla de equivalencias del profesional.
- El coach y el box solo ven la restricción. El nutricionista y el fisio no se ven entre sí, salvo que el cliente lo active en el plan Centro.
- **Un borrador nunca se aplica solo:** lo publica siempre el profesional desde Argos.
- Cuando el cliente revoca un ámbito o deja la consulta, el profesional deja de verlo al momento.

**Aislamiento por centro:**

- El centro es la unidad de separación de los datos. Tabla `pro.centers`; cada profesional pertenece a un centro (un profesional por su cuenta es un centro de una persona), y cada historia clínica pertenece a un centro.
- **Un profesional solo ve a los pacientes de su centro.** Las reglas por fila filtran por `center_id`; nunca hay búsqueda de pacientes entre centros.
- Dentro del centro, cada profesional ve solo a los pacientes que atiende. El administrador del centro puede asignar o reasignar, y cada cambio queda en la auditoría.
- Si un mismo atleta va a una nutricionista de un centro y a un fisio de otro, son dos historias separadas. Ninguno ve la del otro salvo que el atleta lo autorice expresamente y quede registrado.
- Si un profesional deja el centro, pierde el acceso al momento y las historias se quedan en el centro.

**Conservación y borrado (5 años):**

- Cada proceso asistencial guarda su fecha de alta: la última cita o el cierre de la consulta. El plazo de conservación cuenta desde esa fecha, no desde que se creó cada dato.
- Una tarea programada avisa al centro 30 días antes de que venza el plazo de cada historia, para que pueda exportarla si su normativa le obliga a más.
- Al vencer, se borran la historia y sus documentos, también de las copias de seguridad cuando estas caduquen. Queda solo un registro mínimo de que se borró y cuándo, sin datos de salud.
- Si el paciente pide borrar sus datos antes de que pasen los 5 años, Argos borra su cuenta y lo que él apuntó en la app, pero la historia clínica del centro se conserva hasta el final del plazo, con acceso bloqueado y solo para atenderle o para cumplir la ley.
- Si el centro deja Argos, se le entrega la exportación completa de sus historias y Argos las borra cuando el centro confirme la recepción, o pasado el plazo que fije el contrato de encargo.

### Legal y privacidad

- **Profesiones sanitarias reguladas:** no se activan fichas de clientes hasta verificar el número de colegiado, desde `AdminProfesionales`.
- **Roles en el RGPD:** cada centro (o el profesional, si trabaja por su cuenta) es el responsable del tratamiento de los datos de sus pacientes y Argos es el encargado. Argos sigue siendo responsable de la cuenta del atleta y de lo que este apunta en la app por su cuenta (entrenos, comidas, peso), hasta que lo comparte con un centro. El contrato de encargo se firma en el alta y bloquea las fichas hasta firmarlo.
- **Consentimiento explícito** del cliente para datos de salud, por ámbito y revocable.
- **Historia clínica:** se conserva 5 años contados desde el alta de cada proceso asistencial (la última atención), y después se elimina. Si la comunidad autónoma del centro exige un plazo mayor, se aplica ese: el plazo es configurable por centro, con 5 años como mínimo. La base legal de la historia clínica es la asistencia sanitaria (art. 9.2.h del RGPD); el consentimiento sigue haciendo falta para compartir los datos de entrenamiento de Argos con el centro.
- **Facturación:** Argos factura la cuota al profesional; las consultas las factura el profesional a su cliente. El tratamiento del IVA de las consultas se confirma con un asesor fiscal.
- **Documentos:**
  - cifrados y servidos solo con enlaces firmados de 5 minutos;
  - cada apertura queda en la auditoría;
  - análisis antivirus y límite de tamaño en cada subida.

### Asistentes de IA por MCP

Argos no tiene IA dentro. El usuario conecta su propio asistente (Claude u otro) para que lea o apunte cosas por él, con los permisos que elija.

- **Servidor MCP remoto propio** en `mcp.argos.app`, con inicio de sesión OAuth 2.1 con PKCE y tokens cortos por usuario.
- **Ámbitos de permiso:**
  - del atleta: `training:read`, `nutrition:read`, `nutrition:write` (apuntar comidas), `health:read` (con consentimiento aparte) y `plan:propose`;
  - del profesional: `pro:clients:read` (solo sus clientes, y solo lo que compartan) y `pro:plan:draft`.
  - **Nunca disponibles:** mensajes, pagos, datos de otros usuarios y administración.
- **Herramientas:**
  - primero, solo lectura: `get_training_summary`, `get_nutrition_day`, `get_plan_of_day` y `list_appointments`;
  - después, escritura: `log_meal` y `propose_plan_change`, que solo crea un borrador.
- **Reglas de seguridad:**
  - cada llamada usa el token del usuario y las mismas reglas por fila que la app, nunca la clave secreta;
  - límites de peticiones por token y auditoría de cada llamada;
  - el contenido escrito por otras personas (mensajes, comentarios, notas) se devuelve marcado como dato no confiable, para que nadie cuele instrucciones al asistente;
  - revocación inmediata desde `AsistentesIA`.

### Reparto por etapas

| Etapa | Qué entra |
| --- | --- |
| 3 · Comunidad y nutrición | Consulta del nutricionista y del fisio: fichas, planes por intercambios, readaptación, documentos, revisiones y mensajes |
| 4 · Cobros | Planes Argos Nutri y Argos Fisio, citas con pago al reservar, Stripe Connect para profesionales, verificación de colegiación y contratos de encargo |
| 6 · Escala y lanzamiento | MCP de solo lectura, después de su pentest. La escritura llega más tarde, tras una segunda revisión |

### Hecho cuando

- Un cliente reserva y paga una cita, el dinero llega a la cuenta Connect del profesional y Argos no retiene comisión.
- Un fisio pauta ejercicios y el coach del box solo ve la restricción.
- Un borrador creado por un asistente no cambia nada hasta que el profesional lo aprueba.
- La prueba de dos boxes se amplía con dos profesionales: ninguno ve clientes del otro ni datos que el cliente no haya compartido.

## Seguridad frente a ataques

La seguridad es la prioridad del proyecto, por encima de la fecha de salida. Tres objetivos mandan sobre cualquier otra decisión:

1. **Nadie puede leer la base de datos directamente**, aunque tenga la app y la desmonte.
2. **Ninguna clave que dé poder está dentro de la app ni en el repositorio.**
3. **Nadie puede entrar en la cuenta de otro ni ver datos de otro usuario o de otro box.**

El principio es la **defensa en profundidad**: cada objetivo tiene al menos dos barreras independientes, para que un solo fallo no abra nada.

### 1. La base de datos no se expone

En Supabase, la app habla con la base de datos a través de una API. Si no se configura bien, esa API puede servir cualquier tabla a quien tenga la clave pública. Por eso:

- **Barrera 1. Las tablas no se publican:**
  - Las tablas viven en esquemas privados (`app`, `health`, `billing`, `community`) que **no** están en la lista de esquemas expuestos de la API.
  - Se revocan todos los permisos sobre tablas a los roles `anon` y `authenticated`.
  - Solo se expone un esquema `api` con funciones concretas (`book_class`, `get_my_results`…), cada una con `grant execute` explícito.
  - El cliente nunca puede pedir «dame la tabla X»: solo puede llamar a operaciones permitidas.
- **Barrera 2. Seguridad por filas (RLS) en todas las tablas igualmente:** si alguien expone una tabla por error, la RLS sigue filtrando por usuario y box.
- **Funciones blindadas:**
  - Las funciones `security definer` llevan `set search_path = ''` y comprueban dentro quién llama (`auth.uid()`) y su rol en el box.
  - Las vistas usan `security_invoker = true`.
- **Superficie mínima:**
  - GraphQL (`pg_graphql`) desactivado si no se usa, porque permite explorar el esquema.
  - Registro público desactivado en staging.
  - Conexiones directas a Postgres solo con SSL obligatorio y con restricción de red a las IP de CI.
- **Control automático en CI.** Un PR falla si:
  - hay una tabla sin RLS;
  - hay un esquema nuevo expuesto;
  - hay un `grant` a `anon` sin aprobar;
  - el linter de seguridad de Supabase (advisors) da un aviso alto.

### 2. Claves: qué puede ir en la app y qué nunca

Cualquier cosa que vaya dentro de la app o de la web se puede extraer. Por eso se separan las claves en dos grupos:

| Puede ir en la app (es pública por diseño) | No sale nunca del servidor |
| --- | --- |
| Clave publicable de Supabase (`sb_publishable_…`) | Clave secreta de Supabase (`sb_secret_…` o `service_role`) |
| DSN de Sentry | Contraseña de la base de datos |
| Clave de proyecto de PostHog | Clave secreta de Stripe y secretos de webhooks |
| Clave publicable de Stripe | Claves de Apple, Google, Strava y Garmin |
| Clave de sitio de Turnstile | Tokens de EAS, Vercel y GitHub |

- **Por qué la clave publicable no es un problema:** solo identifica el proyecto. Con ella, sin sesión, no se puede leer nada, gracias a las barreras del punto 1.
- **Las claves secretas** viven solo en:
  - las variables de las Edge Functions;
  - los entornos de Vercel (solo en servidor, nunca con el prefijo `NEXT_PUBLIC_`);
  - los secretos de GitHub y EAS.
- **Comprobación en cada build:**
  - `gitleaks` en el repositorio y antes de cada commit.
  - Protección de push de GitHub, que bloquea subir un secreto.
  - Un paso de CI que busca patrones de claves secretas **dentro del paquete ya compilado** de la app y de la web. Si encuentra una, el build falla.
- **Rotación:** procedimiento escrito en `docs/runbooks/rotate-keys.md` para cambiar cualquier clave en menos de 30 minutos. Se ensaya una vez por etapa.
- **Etapa 4, antes de los cobros:** se valora comprobar que las peticiones vienen de la app real, con App Attest en iOS y Play Integrity en Android, en las operaciones sensibles.

### 3. Nadie entra en la cuenta de otro

- **Al registrarse y entrar:**
  - Captcha invisible (Cloudflare Turnstile) en registro, inicio de sesión y recuperación de contraseña.
  - Contraseñas de 10 caracteres o más y rechazo de las que aparecen en filtraciones conocidas (protección de contraseñas filtradas de Supabase).
  - Iniciar sesión con Apple y Google como vía preferida.
  - Mensajes que no revelan si un email existe.
  - Límite de intentos por IP y por cuenta, con bloqueo temporal.
- **Doble factor:**
  - Obligatorio para dueños de box, coaches y administración.
  - Opcional, y recomendado desde la app, para los socios.
- **Sesiones:**
  - Tokens de acceso de corta duración.
  - Rotación de los tokens de refresco con detección de reutilización: si se roba uno y se usa dos veces, se cierran todas las sesiones.
  - En el móvil, sesión guardada solo en el almacenamiento seguro (Keychain y Keystore, con `expo-secure-store`). En la web, cookies `HttpOnly`, `Secure` y `SameSite`.
  - Pantalla «Dispositivos» con la opción de cerrar la sesión en todos.
- **Acciones delicadas con confirmación:**
  - Cambiar el email o la contraseña, activar o quitar el doble factor, cambiar el IBAN, exportar datos o borrar la cuenta piden volver a identificarse.
  - El cambio de email se confirma en el correo antiguo y en el nuevo.
- **Avisos al usuario:** email cuando se entra desde un dispositivo nuevo y cuando cambia el email, la contraseña o el doble factor, con un enlace «No he sido yo» que bloquea la cuenta.

### 4. Nadie ve los datos de otro usuario ni de otro box

- **Reglas en la base de datos, nunca solo en la app:**
  - Cada política de RLS filtra por `auth.uid()` y por la pertenencia al box (`box_members`), con su rol.
  - Que una pantalla no muestre algo no protege nada: lo que cuenta es lo que devuelve el servidor.
- **Identificadores imposibles de adivinar:** `uuid` en todo. Aun así, nunca se confía en ellos como protección.
- **Datos de salud aparte:**
  - Están en el esquema `health`, solo accesibles con funciones que **registran cada lectura** en la auditoría.
  - Un coach solo ve lo que el socio ha compartido con su box, y deja de verlo en cuanto el socio lo revoca o se va del box.
- **Archivos:**
  - Buckets privados con rutas `{box_id}/{user_id}/…` y políticas por usuario.
  - Fotos y documentos solo con enlaces firmados de 5 minutos.
  - Nada sensible en buckets públicos.
- **Tiempo real:** solo canales privados con autorización. Un socio no puede suscribirse al canal de otro box.
- **Prueba de dos boxes (obligatoria en CI):**
  - Se crean el box A y el box B, cada uno con socio, coach y dueño.
  - Una batería automática prueba **cada función de la API, cada tabla, cada bucket y cada canal** con los identificadores del otro box y del otro usuario.
  - Si una sola petición devuelve un dato ajeno, el PR no se puede fusionar.
  - Se completa con la matriz de permisos rol × tabla × operación en pgTAP.

### 5. Administración y acceso interno

- **Panel de administración:**
  - Doble factor con llave física o app TOTP.
  - Sesión corta y acceso solo desde dominios y redes permitidos.
- **Nadie consulta la base de datos de producción a mano en el día a día:**
  - Para un caso de emergencia hay un acceso que hay que justificar y que queda registrado.
  - No existe «entrar como un usuario». Para soporte se usan datos que el propio usuario comparte.
- **Registro de auditoría de solo añadir:** quién hizo qué, sobre qué y cuándo en las acciones administrativas, los datos de salud, los pagos y las exportaciones.
- **Cuentas de los proveedores** (GitHub, Supabase, Vercel, Stripe, Apple, Google, Sentry, PostHog):
  - doble factor obligatorio;
  - el mínimo de miembros;
  - revisión de accesos cada trimestre.
- **Copia semanal cifrada en otro proveedor y con otra cuenta,** por si alguien entra en Supabase y borra el proyecto.

### 6. Contenido que suben los usuarios

- **Fotos:**
  - Se quitan los metadatos EXIF, **incluida la ubicación GPS**, en el móvil antes de subirlas y otra vez en el servidor.
  - Se comprueban el tipo real del archivo y su tamaño.
- **Texto de publicaciones y comentarios:** se guarda como texto plano y se muestra escapado, sin HTML, para evitar inyección de código (XSS).
- **Denuncias y moderación:** botón de denunciar, límites de publicaciones por minuto y bloqueo de usuarios.

### 7. Código y dependencias

- Dependencias fijadas en `pnpm-lock.yaml`.
- Dependabot y un analizador de paquetes maliciosos (Socket o similar).
- Análisis de código con CodeQL en cada PR.
- **Actualizaciones de la app firmadas** (firma de código de EAS Update), para que nadie pueda colar una actualización falsa.
- Cabeceras de la web: CSP estricta, HSTS, `frame-ancestors` y `Referrer-Policy`. Cortafuegos y protección de bots de Vercel en el inicio de sesión y en las funciones públicas.

### 8. Detectar un ataque y reaccionar

- **Alertas en tiempo real cuando se dispara alguno de estos:**
  - inicios de sesión fallidos;
  - respuestas 401 o 403;
  - peticiones rechazadas por la RLS;
  - exportaciones de datos;
  - accesos a datos de salud;
  - cambios de rol.
- **Guía de incidencias:**
  - quién decide;
  - cómo cortar el acceso con los flags de apagado;
  - cómo rotar claves;
  - cómo avisar a los afectados y a la AEPD en menos de 72 horas.
- **Canal para avisar de fallos:** `security.txt` en la web y un email de seguridad.

### Puertas de seguridad por etapa

Ninguna etapa se cierra sin pasar su puerta. La puerta la valida `security-privacy`, que tiene veto.

| Etapa | Puerta de seguridad |
| --- | --- |
| 0 · Cimientos | Esquemas privados y solo `api` expuesto; CI que bloquea tablas sin RLS y secretos en el código o en el paquete; doble factor en todas las cuentas de proveedores; análisis de amenazas aprobado |
| 1 · Piloto | Prueba de dos boxes en verde al 100 %; protección de cuentas completa (captcha, contraseñas filtradas, sesiones, avisos); EIPD firmada; **auditoría externa (pentest) antes de meter datos reales del box piloto** |
| 2 · Rendimiento | Tokens de Strava y Apple Salud cifrados y revocables; permisos mínimos en cada integración |
| 3 · Comunidad y nutrición | EXIF y GPS eliminados; XSS probado; moderación y bloqueo; nada de fotos del escáner en el servidor; documentos de salud cifrados con registro de cada apertura; profesionales sin acceso a lo no compartido |
| 4 · Cobros | Segunda auditoría externa centrada en pagos y citas; colegiación verificada y contratos de encargo firmados antes de activar fichas; Stripe Radar; verificación de la app real en operaciones sensibles; antifraude de referidos |
| 5 · Competir | Canales en directo con autorización probados con carga; límites contra abusos en inscripciones |
| 6 · Lanzamiento | Auditoría completa con OWASP ASVS nivel 2 y MASVS; ensayo de incidencia de principio a fin; programa de aviso de fallos abierto; pentest específico del servidor MCP antes de abrirlo |

## Plan de desarrollo por etapas

El desarrollo va en 7 etapas (las «fases» que citan el resto de secciones). Ninguna empieza hasta que la anterior cumple su criterio de salida y `qa` da el visto bueno, y además se supera su puerta de seguridad (sección «Seguridad frente a ataques»). No hay fecha que justifique saltarse una puerta. Dentro de cada etapa, los agentes trabajan en paralelo sobre contratos ya cerrados por `architect`.

La regla que manda en todas: **la observabilidad va desde el primer día**. Sentry, PostHog y los avisos de disponibilidad se montan en la etapa 0, antes que cualquier pantalla. Así el piloto ya sale midiendo errores y uso.

*Diagram: Cada fase empieza cuando la anterior pasa las pruebas de qa (plan de ejecución · 7 fases, agentes que lideran cada una)*

**Orden dentro de cada fase**

| Etapa | Objetivo | Agentes (el primero bloquea al resto) | Se activa en operación | Sale cuando |
| --- | --- | --- | --- | --- |
| 0 · Cimientos | Repo, entornos y despliegue automático | `architect` y `devops`; luego `design-system` y `security-privacy` | GitHub Actions, Supabase staging, Vercel con previews, EAS, Sentry, PostHog, Better Stack | Un error provocado llega a Sentry con su línea; cada PR tiene su vista previa |
| 1 · MVP piloto | Reservas, lista de espera, WOD, resultados y panel básico con un box | `db-backend` y `domain-core`; luego `mobile`, `web`, `realtime-offline` e `i18n` (ES y EN) | Supabase producción, TestFlight y prueba interna, feature flags, página de estado, alertas al móvil | Flujos críticos 1 a 4 en verde, 4 semanas de piloto y más del 99,5 % de sesiones sin cuelgues |
| 2 · Rendimiento | Hyrox, carga y fuentes externas | `integrations`; luego `domain-core` y `mobile` | Paneles de PostHog por función; monitores de las sincronizaciones | Sin duplicados entre fuentes |
| 3 · Comunidad y nutrición | Pizarra, escáner, nutrición, comunidad de clase y consulta del nutricionista y del fisio | `recognition` y `db-backend`; luego `mobile` y `web` | Grabaciones de sesión con consentimiento; encuestas dentro de la app | 85 % de líneas correctas en la pizarra; publicar con la clase en menos de 3 toques |
| 4 · Cobros | Stripe, Connect, Pro estético, anuncios, planes Argos Nutri y Argos Fisio y citas de pago | `payments`; luego `web` y `mobile`; revisa `security-privacy` | Recuperación a un punto exacto en Supabase; alertas de webhooks; gestor de consentimiento | Un mes simulado cuadra al céntimo y flujo crítico 5 en verde |
| 5 · Competir y nuevos negocios | Liga, eventos, drop-in, patrocinios y referidos | `db-backend`; luego `realtime-offline`, `web` y `mobile` | Pruebas de carga; flags de apagado por negocio | 500 espectadores en directo sin errores |
| 6 · Escala y lanzamiento | Código nativo, Garmin, FR/IT/PT, MCP de solo lectura y salida pública | `mobile`; luego `integrations` e `i18n` | Despliegues graduales al 10 % y 100 %; guardias e informes de incidencias | Versión pública en las dos tiendas |

**Reglas de coordinación**

- **Contrato antes que código:** ningún agente implementa una épica sin su `docs/contracts/<epica>.md` aprobado.
- **Un dueño por carpeta:** si un agente necesita un cambio en una carpeta ajena, abre una petición al dueño en lugar de editarla.
- **Cambios de esquema:** solo `db-backend` escribe migraciones; los demás piden columnas o tablas por escrito.
- **Vetos:** `security-privacy` sobre `health`, `billing` y autenticación; `qa` sobre cualquier PR sin pruebas.
- **El flujo crítico 6** (borrar la cuenta) se comprueba en todas las fases a partir de la 1.

## Operación online en tiempo real

Todo funciona en servicios gestionados con región en la UE. No hay ningún servidor propio que mantener. El detalle de configuración está en el agente `devops`; aquí va la visión de conjunto.

**Cómo encaja cada pieza**

- **Código:** GitHub guarda el código y Actions decide qué se despliega y dónde.
- **Backend:** Supabase en Frankfurt hace de base de datos, autenticación, tiempo real y funciones.
- **Web:** Vercel sirve la web pública, el panel del box y la administración, con funciones en `fra1`, al lado de la base de datos.
- **App:** EAS compila, sube a las tiendas y manda actualizaciones al momento sin pasar por revisión, si no cambia código nativo.
- **Errores:** Sentry recibe los fallos de la app, la web y las funciones, y avisa en tiempo real.
- **Uso:** PostHog muestra qué usa la gente, en directo: eventos, embudos, retención, grabaciones y flags.
- **Disponibilidad:** Better Stack comprueba cada minuto que todo responde y publica la página de estado.

**Coste orientativo al empezar (diciembre de 2026, a revisar)**

| Servicio | Plan al empezar | Coste | Cuándo sube |
| --- | --- | --- | --- |
| Supabase | Pro (producción) y un segundo proyecto de staging | \~25 $ + \~10 $/mes | Al pasar de 100.000 usuarios activos al mes o con la recuperación a un punto exacto |
| Vercel | Pro, 1 miembro | 20 $/mes | Por cada persona más del equipo o por mucho tráfico |
| Sentry | Developer gratuito (5.000 errores al mes) | 0 $ | Al lanzar en abierto, plan Team (\~26 $/mes) |
| PostHog | Gratuito (1 millón de eventos al mes) | 0 $ | Por uso, solo lo que pase del tramo gratuito |
| EAS | Free (15 builds por plataforma al mes) | 0 $ | Starter (19 $/mes) al usar mucho las actualizaciones |
| Better Stack | Plan gratuito | 0 $ | Más monitores o más avisos (comprobar límites) |
| Tiendas | Apple Developer y Google Play | 99 $/año y 25 $ una vez | — |

En total, unos **55 a 75 $ al mes** hasta tener boxes de pago. El plan Hobby de Vercel no vale porque solo permite uso no comercial.

**Qué más hay que tener en cuenta**

- **Datos de salud y RGPD:**
  - Peso, lesiones, frecuencia cardiaca y nutrición son datos de salud, una categoría especial. Necesitan consentimiento explícito y una evaluación de impacto (EIPD) antes del piloto.
  - Hay que firmar el acuerdo de encargado del tratamiento (DPA) con cada proveedor y elegir la región UE al crear cada cuenta. En Sentry la región no se puede cambiar después.
  - Analítica y grabaciones solo con consentimiento. En iOS, además, el permiso de seguimiento (ATT) para los anuncios.
- **Copias y recuperación:**
  - Las copias diarias no bastan cuando hay cobros: hay que activar la recuperación a un punto exacto en la etapa 4.
  - La restauración se prueba cada mes, no solo se documenta.
- **Avisos que lleguen al móvil:**
  - Un canal de Telegram o Slack para alertas, con tres niveles: informativo, revisar hoy y despertar.
  - Cada alerta urgente tiene su guía de actuación en `docs/runbooks/`.
- **Correo y notificaciones:**
  - Correo transaccional con dominio propio y SPF, DKIM y DMARC, para que las confirmaciones no acaben en spam.
  - Push con Expo Notifications (APNs y FCM), con un registro de entregas.
- **Lanzar sin miedo:**
  - Feature flags para encender funciones por box.
  - Actualizaciones de la app al 10 % antes del 100 %.
  - Una versión mínima obligatoria para forzar a actualizar si sale un fallo grave.
- **Tiendas:**
  - La revisión de Apple tarda días y pide cuenta de prueba, política de privacidad y borrar la cuenta desde la app.
  - Las suscripciones Pro dentro de la app tienen que ir por StoreKit y Play Billing.
- **Seguridad de las cuentas:**
  - Doble factor en GitHub, Supabase, Vercel, Stripe, Apple y Google.
  - Dependabot para las dependencias y límites de peticiones en las funciones públicas.
- **Costes sin sorpresas:**
  - El límite de gasto de Supabase encendido.
  - Alertas de presupuesto en Vercel y en el resto de servicios.
  - Revisión de la factura cada mes.
- **Soporte:** un botón «Ayuda» en la app que abra un chat o un correo con la versión y el id de usuario ya rellenos. Así cada queja se cruza con Sentry.
- **Carga:** pruebas con k6 antes de las etapas 5 y 6, sobre todo de reservas a la hora punta y del directo de competiciones.

## Archivos de los subagentes para Claude Code

Cada agente es un archivo en `.claude/agents/<nombre>.md` del repositorio. Claude Code lee la cabecera (nombre, cuándo usarlo y herramientas permitidas) y el cuerpo es su instrucción permanente. El cuerpo remite a la sección de este documento, que se copia a `docs/agents/<nombre>.md` para que el agente la lea sin depender de este enlace.

**Plantilla**

```markdown
---
name: db-backend
description: Úsalo para esquema de Postgres, migraciones, políticas RLS, funciones RPC, pg_cron y Edge Functions de Supabase. No toca interfaz.
tools: Read, Write, Edit, Bash, Grep, Glob
---

Eres el agente db-backend de Argos.

Antes de empezar:
1. Lee CLAUDE.md, docs/agents/db-backend.md y el contrato de la épica en docs/contracts/.
2. Si falta el contrato o es ambiguo, para y pídeselo a architect. No inventes campos.

Solo escribes en: supabase/migrations, supabase/functions, supabase/tests, supabase/seed.sql.
Para cambios en otras carpetas, deja una petición en docs/requests/<agente>.md.

Cada entrega:
- Migración nueva (nunca editar una ya aplicada).
- Pruebas pgTAP de cada política y cada RPC tocadas.
- PR con la plantilla de entrega y la casilla "Hecho cuando" de tu sección marcada.
```

**Cabeceras de los 16 agentes**

| `name` | `description` (cuándo usarlo) | `tools` |
| --- | --- | --- |
| `architect` | Contratos de épica, ADR, diagramas de secuencia y límites entre módulos. No escribe código de producto. | Read, Write, Edit, Grep, Glob |
| `db-backend` | Esquema, migraciones, RLS, RPC, pg\_cron y Edge Functions. | Read, Write, Edit, Bash, Grep, Glob |
| `security-privacy` | Modelo de amenazas, matriz de permisos, pruebas de seguridad, consentimientos, exportación y borrado. Revisa PR de `health`, `billing` y autenticación. | Read, Write, Edit, Bash, Grep, Glob |
| `domain-core` | Reglas de negocio puras en `packages/core` con pruebas y esquemas Zod. | Read, Write, Edit, Bash, Grep, Glob |
| `design-system` | Tokens, componentes de `packages/ui`, catálogo y accesibilidad. | Read, Write, Edit, Bash, Grep, Glob |
| `mobile` | Pantallas y navegación de `apps/mobile` (Expo). Usa componentes de `packages/ui` y reglas de `packages/core`. | Read, Write, Edit, Bash, Grep, Glob |
| `web` | Rutas de `apps/web` (Next.js): web pública, panel del box, tablet, TV y administración. | Read, Write, Edit, Bash, Grep, Glob |
| `payments` | Stripe Billing, Connect, SEPA, App Store, Google Play y `billing.entitlements`. | Read, Write, Edit, Bash, Grep, Glob |
| `integrations` | Strava, Apple Salud, Health Connect, Garmin, calendario e importación CSV. | Read, Write, Edit, Bash, Grep, Glob, WebFetch |
| `realtime-offline` | Cola de notificaciones, APNs, canales de Realtime y cola sin conexión del móvil. | Read, Write, Edit, Bash, Grep, Glob |
| `recognition` | Reconocimiento de texto y códigos en el dispositivo, diccionario de movimientos, plantillas y textos con reglas. Sin IA. | Read, Write, Edit, Bash, Grep, Glob |
| `i18n` | Textos en 5 idiomas, `i18n:check`, formatos y unidades, glosario. | Read, Write, Edit, Bash, Grep, Glob |
| `qa` | Pruebas de todos los niveles, datos de prueba, revisión de PR contra la definición de hecho. | Read, Write, Edit, Bash, Grep, Glob |
| `devops` | Supabase, Vercel, EAS, CI/CD, entornos, copias de seguridad, Sentry, PostHog, alertas y secretos. | Read, Write, Edit, Bash, Grep, Glob |
| `pentest` | Ataca staging como un atacante real: catálogo de ataques, escaneos nocturnos, informes con CVSS y una prueba automática por cada hallazgo. No toca código de producto. | Read, Write, Bash, Grep, Glob |
| `mcp` | Servidor MCP para que cada usuario conecte su propio asistente de IA: OAuth, ámbitos de permiso, herramientas de lectura y borradores que aprueba el profesional. | Read, Write, Edit, Bash, Grep, Glob |

**Cómo se lanza una épica en Claude Code**

1. Pide a `architect` el contrato: «Escribe docs/contracts/reservas.md según la sección db-backend y domain-core».
2. Revisa y aprueba el contrato (tú, no un agente).
3. Lanza en paralelo a los agentes del paso 1 de la fase y, cuando terminen, a los del paso 2, nombrándolos: «Usa el subagente db-backend para implementar docs/contracts/reservas.md».
4. Pide a `qa` que revise los PR y ejecute los flujos críticos.
5. Fusiona solo con CI en verde y la casilla de «Hecho cuando» marcada.
