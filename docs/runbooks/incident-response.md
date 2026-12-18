# Runbook — Respuesta a incidencias de seguridad y privacidad (Argos)

> Petición de `security-privacy` (Etapa 0): flags de apagado y **notificación a la AEPD < 72 h**.
> Borrador del director; **pendiente de revisión de `security-privacy`** (tiene veto).
> Aplica a: filtración de secretos, acceso no autorizado, brecha de datos personales/salud, abuso
> (fuerza bruta, scraping), caída con impacto en datos. Datos de salud = categoría especial (art. 9
> RGPD): el listón es más alto.

## 0. Principios

- **Contener primero, investigar después.** Mejor cortar de más que filtrar datos.
- **Nada de PII/salud en los canales de incidencia** (ni en Telegram, ni en tickets, ni en logs):
  se habla de identificadores técnicos, no de contenido personal.
- **Reloj de 72 h**: si hay (o se sospecha) brecha de **datos personales**, el contador para la
  **AEPD** empieza al **conocerla**. Anota la hora de detección.

## 1. Detección (señales → Telegram, ADR-0005)

Picos de login fallido, 401/403 anómalos, rechazos de RLS, exportaciones, accesos a `health.*`,
cambios de rol, caídas en Uptime Kuma, errores nuevos en GlitchTip. Cualquiera abre una incidencia.

## 2. Clasificar (severidad)

| Nivel | Ejemplo | Objetivo de contención |
|---|---|---|
| **SEV-1** | Brecha de datos personales/salud confirmada o muy probable; `service_role`/`JWT_SECRET` filtrado | minutos |
| **SEV-2** | Acceso no autorizado sin exfiltración clara; abuso sostenido | < 1 h |
| **SEV-3** | Intento fallido, vuln sin explotar, config débil | siguiente día hábil |

## 3. Contener (kill switches)

Usa el mínimo que corta el daño:

- **Apagar funciones (feature flags):** desactiva la función afectada (export de datos, registro,
  una integración) con su flag de apagado. (En Etapa 0 el mecanismo de flags se define con `web`/`domain-core`.)
- **Borde (Cloudflare):** subir el muro — `Managed Challenge`/`Block` por IP/ASN/país en la WAF de
  la zona `mrtony.net` (ya hay regla geo-ES de Argos). Activar *Under Attack* si hace falta.
- **Autenticación (GoTrue/Kong):** bajar rate limits de login/registro/recuperación; si procede,
  **invalidar sesiones** rotando `JWT_SECRET` (→ `rotate-keys.md`, invalida todas las sesiones).
- **Claves comprometidas:** revoca/rota de inmediato lo expuesto (`service_role`, `JWT_SECRET`,
  tokens Cloudflare/Proxmox, secretos de Vault) con `rotate-keys.md`. Asume que lo filtrado ya es público.
- **Datos:** si una RPC/vista filtra de más, deshabilítala (revoke execute / quitar del esquema `api`)
  hasta parchear. Nunca abras un esquema privado a `anon`/`authenticated` para "arreglar" rápido.

## 4. Erradicar y recuperar

- Parchea la causa raíz (bug de RLS/RPC, config, dependencia) con el agente dueño de la carpeta;
  `security-privacy` revisa el PR (health/billing/auth tienen revisión obligatoria).
- Si hubo pérdida/corrupción de datos: restaura desde el NAS con `restore.md` (en entorno de prueba
  primero; valida con la **puerta RLS** antes de volver a servicio).
- Verifica que la vía de entrada está cerrada (repite el ataque en staging; `pentest` añade una
  prueba automática del hallazgo).

## 5. Notificar

- **Interno:** estado en Telegram (sin PII), responsable asignado, cronología.
- **AEPD (< 72 h):** si hay brecha de datos personales con riesgo para los derechos de las personas,
  notificación a la Agencia Española de Protección de Datos. Para **datos de salud** el umbral de
  riesgo es bajo: ante la duda, se notifica. Preparar: qué datos, cuántas personas, consecuencias,
  medidas tomadas. (El contenido legal lo lleva el RAT/EIPD en `docs/security/legal/`.)
- **Afectados:** si el riesgo es alto, comunicación a las personas afectadas sin demora indebida.
- **Encargados de tratamiento:** avisar según el contrato (`docs/security/legal/contrato-encargado-tratamiento.md`).

## 6. Cierre y postmortem (sin culpa)

- Cronología (detección → contención → erradicación → recuperación), causa raíz, impacto real
  (nº de personas, categorías de datos), y **acciones** con dueño y fecha.
- Si cambia una regla/alcance/decisión → **ADR** en `docs/decisions/` (lo decide Antonio).
- Añadir detección/prueba para que no vuelva a pasar en silencio (alerta nueva, test de `pentest`/`qa`).

## Contactos y referencias

- Rotación de secretos: `docs/runbooks/rotate-keys.md`
- Restauración de datos: `docs/runbooks/restore.md`
- Firewall de borde: `docs/runbooks/cloudflare-firewall-geo-es.md`
- Legal (RAT, EIPD salud, encargado): `docs/security/legal/`
- Modelo de amenazas y privacidad: `docs/security/threat-model.md`, `docs/security/privacy.md`

## Registro de incidencias

| Fecha detección | Severidad | Resumen (sin PII) | ¿AEPD? | Cierre | ADR |
|---|---|---|---|---|---|
| _(pendiente)_ | | | | | |
