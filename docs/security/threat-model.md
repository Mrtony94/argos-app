# Modelo de amenazas de Argos — Etapa 0 · Cimientos

> **Estado: para aprobación de Antonio (director).** Este documento es la **puerta de
> seguridad de la Etapa 0**: la etapa no se cierra hasta que Antonio lo aprueba.
>
> Metodología: identificación de actores y activos, enumeración de amenazas (STRIDE +
> abuso de negocio), puntuación con **CVSS 4.0** y mitigación en **defensa en profundidad**
> (cada amenaza con al menos dos barreras independientes). Referencias: `CLAUDE.md`,
> `docs/architecture/overview.md`, `docs/decisions/ADR-0002` y `ADR-0008`, y el spec
> §«Seguridad frente a ataques».
>
> Alcance: diseño. `db-backend` aún no ha creado el esquema; las mitigaciones de RLS/RPC son
> requisitos que esta matriz y los tests de `supabase/tests/security/` imponen a `db-backend`
> y `devops`.

## 1. Actores (quién)

### Legítimos
| Actor | Descripción | Confianza |
| --- | --- | --- |
| `anon` | Visitante sin sesión (web pública, registro, login) | Nula |
| `athlete` (socio) | Miembro de uno o más boxes con rol `athlete` en `box_members` | Baja: solo lo suyo y lo de su box que le toca |
| `coach` | Entrenador de un box; puede atender a socios concretos (`coach_ref_id`) | Media, acotada a su box |
| `staff` | Personal administrativo del box (sin datos de salud) | Media, acotada a su box |
| `owner` | Dueño del box | Alta dentro de su box; nunca fuera |
| `admin` (plataforma) | Administración de Argos (panel `/admin`) | Alta en operaciones de plataforma; **nunca** «entrar como usuario» |
| `service_role` | Edge Functions y tareas de servidor | Máxima; solo en servidor, nunca en cliente |

### Adversarios
- **Socio malicioso autenticado:** usa la app/web legítimas o llama a `api`/Realtime con su
  propio JWT intentando leer o escribir datos de otro socio, de otro box o cambiar su rol.
- **Profesional/coach malicioso:** intenta ver datos de salud de socios que no atiende o de
  otro box.
- **Atacante externo sin sesión:** fuerza bruta de login, explora la API, prueba webhooks
  falsos, busca secretos en la APK/bundle.
- **Atacante con el binario:** desmonta la APK o el bundle web buscando claves o endpoints.
- **Tercero suplantado:** finge ser Stripe/App Store/Strava enviando webhooks falsos.
- **Insider / cuenta de proveedor comprometida:** acceso a GitHub, al homelab o al panel.
- **Bot / abuso de negocio:** spam de registros, salto de lista de espera, fraude de referidos.

## 2. Activos (qué protegemos), por sensibilidad

| Nivel | Activos | Esquema |
| --- | --- | --- |
| **Crítico — salud** | `health_flags`, `checkins`, `health_questionnaires`, documentos clínicos, consentimientos | `health`, `private.consents` |
| **Crítico — dinero** | Tarifas, membresías, recibos, referencias de Stripe, IBAN/mandatos, suscripciones | `billing` |
| **Crítico — identidad** | Credenciales, sesiones, tokens de refresco, factores 2FA, tokens de terceros | GoTrue, Vault |
| **Alto** | Datos personales del socio (perfil, contacto), auditoría | `app`, `private.audit_log` |
| **Alto — media** | Vídeos de competición, fotos de pizarra, documentos (Storage) | Buckets privados |
| **Medio** | Resultados, métricas deportivas, reservas, WODs, comunidad (posts/comentarios) | `app`, `community` |
| **Secretos de infraestructura** | `service_role`/`JWT_SECRET`, contraseña de Postgres, secretos de webhooks, claves de terceros | Entorno + Vault |

## 3. Superficies de ataque
1. **PostgREST (`api`)** — única superficie de datos; solo esquema `api` expuesto.
2. **Realtime** — canales (riesgo: suscripción a canal ajeno).
3. **Storage** — buckets privados y enlaces firmados.
4. **GoTrue (Auth)** — registro, login, recuperación, 2FA, sesiones.
5. **Edge Functions / webhooks** — entrada de terceros.
6. **Web Next.js** — SSR, Server Actions, cabeceras.
7. **APK / bundle** — código que el cliente puede desmontar.
8. **Infraestructura** — Kong, Postgres, Vault, CI/CD, homelab, NAS.

## 4. Las 10 amenazas principales

Severidad orientativa con CVSS 4.0 (vector resumido). SLA de arreglo: Crítica 24 h ·
Alta 7 días · Media 30 días · Baja siguiente etapa.

---

### T-01 · Un coach mira datos de salud de otro box (o de un socio que no atiende)
- **STRIDE:** Information Disclosure · Elevation of Privilege.
- **Severidad:** **Crítica** (CVSS 4.0 ≈ 8.7; datos de salud, confidencialidad alta).
- **Escenario:** un coach del box A llama a `api.get_health_coach_view(athlete_id)` o a la
  vista de salud con el `user_id`/`box_id` del box B, o de un socio de su box al que no está
  asignado.
- **Barreras (defensa en profundidad):**
  1. **RLS en `health.*`**: política que exige `auth.uid()` pertenezca al mismo `box_id`,
     con rol `coach`/`owner`, y `coach_ref_id = auth.uid()` para el acceso del coach que
     atiende. El rol/box se leen del JWT (hook de acceso, ADR-0008), no de parámetros.
  2. **Solo vista `health.coach_view`** (zona y restricciones, **sin notas de texto libre**),
     y **solo si existe consentimiento de salud vigente** (`private.consents`) del socio para
     ese box.
  3. **Texto libre cifrado** con pgsodium; la vista del coach nunca lo devuelve.
  4. **Auditoría obligatoria**: toda lectura de `health.*` escribe en `private.audit_log`
     (trigger), y dispara alerta de telemetría de seguridad.
- **Test:** `supabase/tests/security/04_health_consent.sql`, `03_two_box_isolation.sql`.

### T-02 · Un socio se apunta saltando la lista de espera
- **STRIDE:** Tampering · abuso de negocio.
- **Severidad:** **Alta** (CVSS 4.0 ≈ 6.5; integridad de negocio, sin datos sensibles).
- **Escenario:** el socio no usa `api.book_class()` sino que intenta insertar/actualizar
  `app.bookings` directamente con `status='booked'` y `position` manipulada, o reutiliza una
  oferta caducada.
- **Barreras:**
  1. **Sin escritura directa:** `anon`/`authenticated` no tienen `INSERT/UPDATE` sobre
     `app.bookings`; solo pueden llamar a la RPC `book_class`/`accept_offer`.
  2. **RPC transaccional** con `SELECT … FOR UPDATE` de la sesión: decide `booked`/`waitlist`
     y la posición en el servidor; `accept_offer` exige `now() < offered_until`.
  3. **RLS** sobre `bookings`: el socio solo ve/afecta filas con su `user_id`.
  4. **Idempotencia** por `client_op_id` para que un reintento no duplique plaza.
- **Test:** `supabase/tests/security/06_waitlist_bypass.sql`.

### T-03 · Webhook falso (Stripe/tienda/Strava suplantado)
- **STRIDE:** Spoofing · Tampering.
- **Severidad:** **Crítica** (CVSS 4.0 ≈ 8.3; puede alterar `billing.*`/membresías).
- **Escenario:** el atacante envía a la Edge Function de webhook un cuerpo fabricado («pago
  confirmado», «suscripción activa») sin ser el proveedor.
- **Barreras:**
  1. **Verificación de firma** obligatoria con el secreto del webhook (Stripe `Stripe-Signature`,
     etc.) antes de procesar; secreto en Vault/entorno, nunca en el repo.
  2. **Idempotencia** por id de evento del proveedor (índice único) para no reprocesar.
  3. **Lista de IP/origen** cuando el proveedor la publica; rechazo de método/ruta no previstos.
  4. **Escrituras de `billing` solo con `service_role`** desde la Edge Function verificada;
     el cliente nunca escribe billing. Auditoría de cada cambio.
- **Test:** pendiente (necesita Edge Functions desplegadas) → `docs/requests/devops.md`.

### T-04 · Fuga de vídeos / fotos / documentos (Storage)
- **STRIDE:** Information Disclosure.
- **Severidad:** **Alta** (CVSS 4.0 ≈ 7.1; media personal e imagen; algunos documentos de salud → Crítica).
- **Escenario:** acceso a objetos de otro usuario/box por URL adivinada, bucket público por
  error, o enlace firmado que no caduca.
- **Barreras:**
  1. **Buckets privados** con rutas `{box_id}/{user_id}/…` y **políticas de Storage** por
     usuario y box (mismas reglas que RLS).
  2. **Enlaces firmados de 5 minutos**; nada sensible en buckets públicos.
  3. **Documentos de salud cifrados** y con registro de cada apertura (auditoría).
  4. **EXIF/GPS eliminados** antes de subir y de nuevo en el servidor; verificación de tipo real y tamaño.
- **Test:** pendiente (Storage desplegado) → `docs/requests/devops.md`; política de nombres en matriz.

### T-05 · Escalada de rol
- **STRIDE:** Elevation of Privilege.
- **Severidad:** **Crítica** (CVSS 4.0 ≈ 8.8; de `athlete` a `owner`/`coach` abre todo el box).
- **Escenario:** el socio intenta `UPDATE app.box_members SET role='owner'` sobre su fila, o
  forjar el claim de rol en el JWT, o llamar a una RPC de administración.
- **Barreras:**
  1. **`box_members` sin UPDATE de `role` por el propio usuario:** cambios de rol solo por
     RPC `security definer` que exige que el llamante sea `owner` de ese box; RLS lo refuerza.
  2. **El rol vive en el JWT** firmado por el **hook de acceso** de GoTrue (ADR-0008), no en
     datos que el cliente controle; el JWT va firmado con `JWT_SECRET` (en servidor/Vault).
  3. **`grant execute` restringido** por rol en cada RPC; `revoke execute from public`.
  4. **Alerta y auditoría** en cada cambio de rol (`private.audit_log` + telemetría de seguridad).
- **Test:** `supabase/tests/security/05_role_escalation.sql`.

### T-06 · Lectura directa de la base de datos (tabla no expuesta / RLS ausente)
- **STRIDE:** Information Disclosure.
- **Severidad:** **Crítica** (CVSS 4.0 ≈ 9.1; objetivo nº1 del spec).
- **Escenario:** el cliente pide una tabla privada por PostgREST, o una tabla queda sin RLS
  y una vista la filtra mal.
- **Barreras:**
  1. **Solo `api` expuesto** (`PGRST_DB_SCHEMAS=api`); tablas en esquemas privados no publicados.
  2. **RLS activado en TODAS las tablas** privadas (defensa en profundidad); puerta de CI
     (`infra/ci/rls-check.sql`) falla si falta.
  3. **`revoke all` a `anon`/`authenticated`** sobre tablas privadas; solo `grant execute` a RPC.
  4. **`pg_graphql` desactivado** si no se usa; sin conexiones directas a Postgres salvo SSL+IP de CI.
- **Test:** `00_rls_enabled.sql`, `01_no_grants_anon_authenticated.sql`, `02_api_only_exposed.sql`.

### T-07 · Robo de cuenta (fuerza bruta, relleno de credenciales, robo de token)
- **STRIDE:** Spoofing.
- **Severidad:** **Alta** (CVSS 4.0 ≈ 7.3).
- **Escenario:** login a fuerza bruta, contraseñas filtradas, o robo de token de refresco.
- **Barreras:**
  1. **Captcha** en registro/login/recuperación, **límite de intentos por IP y cuenta**,
     contraseñas ≥10 con rechazo de filtradas, mensajes que no revelan si un email existe.
  2. **2FA (TOTP) obligatorio** para `owner`, `coach`, `staff` y `admin`; recomendado al socio.
  3. **Sesiones:** tokens de acceso cortos, **rotación de refresco con detección de reutilización**
     (si se usa dos veces, se cierran todas las sesiones); almacenamiento seguro (Keychain/Keystore;
     cookies `HttpOnly`/`Secure`/`SameSite`).
  4. **Avisos** de dispositivo nuevo y de cambios sensibles con enlace «No he sido yo».
- **Test:** pendiente (GoTrue desplegado) → `docs/requests/devops.md`.

### T-08 · Suscripción a canal de Realtime ajeno
- **STRIDE:** Information Disclosure.
- **Severidad:** **Alta** (CVSS 4.0 ≈ 6.9).
- **Escenario:** un socio se suscribe al canal de otro box/usuario y recibe eventos ajenos.
- **Barreras:**
  1. **Solo canales privados con autorización** (Realtime Authorization / RLS sobre
     `realtime.messages`), filtrando por `box_id` y `auth.uid()`.
  2. **Nombres de canal con `box_id`** validados server-side; nunca comodines abiertos.
- **Test:** pendiente (Realtime desplegado) → `docs/requests/devops.md`.

### T-09 · Secreto que da poder embarcado en la app/web o en el repo
- **STRIDE:** Information Disclosure · Elevation of Privilege.
- **Severidad:** **Crítica** (CVSS 4.0 ≈ 9.0; `service_role` salta toda la RLS).
- **Escenario:** `service_role`/`JWT_SECRET`/secreto de webhook acaba en el bundle, en
  `NEXT_PUBLIC_*`/`EXPO_PUBLIC_*`, en un log o commiteado.
- **Barreras:**
  1. **Separación de claves:** solo la clave publicable y DSN/IDs de telemetría pueden ir en
     cliente; las secretas viven en entorno de contenedor y Vault.
  2. **`gitleaks` en CI y pre-commit**; escaneo de patrones de secretos **dentro del paquete
     compilado**; protección de push de GitHub.
  3. **Runbook de rotación** `<30 min`, ensayado una vez por etapa.
  4. **Sin `service_role` en el navegador** (Server Actions/Edge solo).
- **Test:** puerta de secretos de CI (devops); petición de `rotate-keys.md`.

### T-10 · Fuga de datos personales/salud a logs o telemetría (GlitchTip/Umami)
- **STRIDE:** Information Disclosure · Repudiation.
- **Severidad:** **Alta** (CVSS 4.0 ≈ 7.0; deber legal RGPD).
- **Escenario:** una traza de error incluye el cuerpo de una petición con datos clínicos, o
  Umami registra identificadores personales.
- **Barreras:**
  1. **`beforeSend` del SDK de errores** elimina cuerpos, cabeceras sensibles y campos
     personales/clínicos antes de enviar a GlitchTip.
  2. **Umami sin cookies ni identificadores personales**; ningún PII en nombres de evento.
  3. **Logs sin PII/salud** por política; revisión en revisión de PR (veto de `security-privacy`).
  4. **Códigos de error estables** (`packages/core/errors.ts`) en vez de volcar datos.
- **Test:** revisión de PR + pendiente de verificación sobre staging (devops/qa).

## 5. Resumen por severidad

| Severidad | Amenazas |
| --- | --- |
| Crítica | T-01 salud multi-box · T-03 webhook falso · T-05 escalada de rol · T-06 lectura directa de BD · T-09 secreto filtrado |
| Alta | T-02 salto de lista de espera · T-04 fuga de Storage · T-07 robo de cuenta · T-08 canal ajeno · T-10 fuga a logs/telemetría |

## 6. Amenazas fuera de las 10 (registradas, mitigación en etapas posteriores)
- XSS en posts/comentarios (Etapa 3): texto plano + escapado, sin HTML.
- Fraude de referidos (Etapa 4): antifraude + verificación de app real.
- Abuso de inscripciones/carga en competiciones (Etapa 5): límites.
- Servidor MCP (Etapa 6): pentest específico antes de abrirlo; solo borradores + permiso de usuario.

## 7. Dudas para el director (no resueltas aquí)
1. **Captcha:** el spec cita **Cloudflare Turnstile**. Cloudflare ya se usa (DNS + túnel),
   pero Turnstile es un servicio gestionado y `CLAUDE.md` exige «100 % auto-alojado salvo
   GitHub». ¿Se acepta Turnstile por continuidad con Cloudflare, o se usa una alternativa
   auto-alojable (p. ej. Cap, Friendly Captcha self-host) o solo límite de peticiones?
2. **Alcance de 2FA obligatorio:** la tarea dice «`owner` y admin»; el spec dice «dueños,
   coaches y administración». He adoptado el criterio **más estricto del spec** (owner, coach,
   staff, admin). Confirmar.
3. **App Attest / Play Integrity** (verificar app real) queda para Etapa 4 según el spec; se
   registra aquí para no olvidarlo.

## 8. Acciones que requieren a Antonio
- [ ] **Aprobar este modelo de amenazas** (puerta de seguridad de la Etapa 0).
- [ ] **Activar 2FA obligatorio en las cuentas de proveedor** (GitHub y, cuando entren,
  Stripe/Apple/Google), con el mínimo de miembros y revisión trimestral de accesos.
- [ ] Resolver las dudas de §7 (captcha y alcance de 2FA).
