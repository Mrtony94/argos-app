# Privacidad y derechos del usuario — Argos

> Diseño de la Etapa 0. Implementación por `db-backend` (tablas, RPC, cron) y `devops`
> (jobs, almacenamiento de exportes). Base legal: RGPD/LOPDGDD. Referencias: ADR-0002/0008,
> `docs/security/permissions-matrix.md`, `docs/security/threat-model.md`, spec §«Seguridad».
>
> Principios: minimización de datos, finalidad limitada, privacidad por diseño y por defecto,
> ningún dato personal ni de salud en logs ni en telemetría (GlitchTip/Umami).

## 1. Consentimientos (`consents`)

Tabla de consentimientos (propuesta: `private.consents`, acceso solo por `api`; el socio
gestiona los suyos y el `owner` ve *qué* consintió, no el contenido):

| Columna | Tipo | Nota |
| --- | --- | --- |
| `id` | uuid | PK |
| `user_id` | uuid | sujeto del consentimiento |
| `box_id` | uuid | ámbito; el consentimiento de salud es **por box** |
| `type` | text | `health` · `marketing` · `terms` · `photos` · `data_sharing_pro` … |
| `version` | text | versión del texto consentido (clave de traducción + hash del texto) |
| `granted_at` | timestamptz | fecha de otorgamiento |
| `revoked_at` | timestamptz null | fecha de revocación (null = vigente) |
| `source` | text | app/web; y evidencia (ip/hash) mínima, sin PII extra |

Reglas:
- **Vigente** = `revoked_at IS NULL` y versión aceptada ≥ versión requerida.
- **El consentimiento de salud gobierna el acceso del coach** (ver matriz §3.2): si no hay
  consentimiento vigente del socio para ese box, `health.coach_view` no devuelve nada.
- **Revocar el consentimiento de salud** marca `revoked_at` y encola el **borrado de
  `health.*` del socio en ese box**, que se ejecuta en **< 24 h** (cron diario 03:00 o job
  dedicado). El coach deja de ver los datos **de inmediato** (la vista exige consentimiento
  vigente), y el borrado físico completa la revocación en <24 h.
- Cambios de consentimiento se registran en `private.audit_log`.
- Gestión por RPC `api.grant_consent(type, version, box_id)` y `api.revoke_consent(id)`,
  ambas re-autenticando en acciones sensibles.

## 2. Exportación de datos (derecho de portabilidad/acceso)

- **Formato:** JSON estructurado + **ZIP** con los ficheros (fotos, documentos, vídeos a los
  que el usuario tiene derecho).
- **Alcance:** todos los datos personales del usuario (perfil, reservas, resultados,
  métricas, comunidad propia, consentimientos, facturación propia, salud propia).
- **Flujo:** RPC `api.request_data_export()` → encola job (service_role) que genera el paquete
  en un bucket privado y entrega un **enlace firmado de corta duración**; aviso al usuario.
- **Seguridad:** la exportación **re-autentica** (acción sensible), se **audita**
  (`private.audit_log`) y **dispara alerta** de telemetría de seguridad (spec §8).
- **Privacidad:** el export no incluye datos de terceros (p. ej. notas internas del coach
  sobre otros); los datos de salud del usuario sí, descifrados solo para su propio paquete.

## 3. Borrado de cuenta (derecho de supresión)

- **Flujo:** RPC `api.request_account_deletion()` (re-autentica) → estado `pending_deletion`
  con **30 días de gracia**; el usuario puede cancelar. Aviso por email con «No he sido yo».
- **A los 30 días** (cron): borrado/anonimización efectivos.
- **Anonimización en clasificaciones y comunidad:** los resultados que forman parte de
  rankings/ligas se conservan pero el autor pasa a **«Socio eliminado»** (clave de
  traducción `common.deleted_member`), sin `user_id` ni PII.
- **Datos de salud:** se borran (salvo lo que la retención clínica obligue a conservar, ver §5).
- **Facturación:** los recibos/obligaciones fiscales se conservan el plazo legal mercantil,
  disociados del perfil en lo posible; no se borran antes de ese plazo.
- **Auditoría:** el borrado se audita; el `audit_log` conserva el hecho (actor + acción),
  nunca los datos borrados.

## 4. Retención

| Dato | Retención | Mecanismo |
| --- | --- | --- |
| Historia clínica / salud | **5 años** desde el alta del proceso (o más si la CCAA lo exige), luego borrado | cron diario; `review_at`/alta por proceso |
| Salud de socio de baja | borrado al causar baja, salvo retención clínica aplicable | cron 03:00 (spec §tareas) |
| Vídeos de competición | caducan según política de evento | cron 03:00 |
| Datos tras revocar consentimiento de salud | **< 24 h** | job de revocación |
| Cuenta en `pending_deletion` | 30 días de gracia | cron |
| Recibos/billing | plazo legal mercantil/fiscal | no se borran antes |
| `audit_log` | largo plazo (hecho, no contenido) | append-only |
| Telemetría (GlitchTip/Umami) | sin PII; retención corta de errores | config de devops |

**Duda para el director:** el plazo exacto de 5 años puede variar por comunidad autónoma;
el modelo lo parametriza por `box_id`/CCAA. Confirmar el valor por defecto con asesoría legal.

## 5. Datos de salud: tratamiento especial
- Categoría especial (art. 9 RGPD): base jurídica = **consentimiento explícito** del socio.
- Aparte en el esquema `health`, texto libre **cifrado** (pgsodium), acceso **auditado** en
  cada lectura, coach solo con consentimiento y a quien atiende (matriz §3.2).
- **EIPD obligatoria** antes de tratar datos reales (puerta de la Etapa 1) →
  `docs/security/legal/eipd-datos-salud.md`.

## 6. Minimización en telemetría y logs
- GlitchTip: filtro `beforeSend` borra cuerpos, cabeceras sensibles y campos personales/clínicos.
- Umami: sin cookies ni identificadores personales; eventos sin PII.
- Logs de aplicación/servidor: sin PII ni salud; solo códigos de error estables.

## 7. Canal de privacidad y brechas
- `security.txt` en la web + email de seguridad (spec §8).
- Guía de incidencias: notificación a la **AEPD en < 72 h** y a los afectados cuando proceda
  (ver runbook de incidencias, petición a `devops`).
