# ADR-0009 — Decisiones de seguridad de la Etapa 0

- **Estado:** Aceptada
- **Fecha:** 2026-12-18
- **Decide:** Antonio

## Contexto

El agente `security-privacy` entregó el modelo de amenazas, la matriz de permisos y
varias dudas abiertas (`docs/security/threat-model.md` §7, `hardening.md`). Estas
decisiones son competencia de Antonio y quedan aquí registradas tras su aprobación.

## Decisión

1. **Modelo de amenazas aprobado** como puerta de seguridad de la Etapa 0
   (`docs/security/threat-model.md`). Ninguna etapa se cierra sin esta puerta.
2. **2FA (TOTP) obligatorio** en GoTrue para los roles `owner`, `coach`, `staff` y
   `admin`; reautenticación (AAL2) en acciones sensibles. Los socios (`athlete`) no
   están obligados (opcional). 2FA en las cuentas de proveedor: GitHub ahora; Stripe,
   Apple y Google cuando entren en juego.
3. **Captcha: Cloudflare Turnstile** (decisión de Antonio, 2026-12-18), coherente con el
   uso que ya se hace de Cloudflare en el homelab (DNS, túnel, Access geo-ES de ADR-0004).
   Rate-limiting en GoTrue/Kong desde el primer día como complemento. Las claves de
   Turnstile se tratan como **secretos** (la *secret key* nunca en repo/app; la *site key*
   pública va por variable de entorno del front). Excepción gestionada a ADR-0001, ya
   admitida de facto al usar Cloudflare para el dominio (ADR-0004). Cloudflare es además el
   lugar donde vive el **firewall perimetral geo-España** de los hosts de Argos.
4. **Retención clínica:** 5 años desde el alta de cada proceso por defecto,
   **parametrizable por CCAA** (`private.app_config`), y borrado posterior. Confírmese
   con asesoría legal el plazo exacto por comunidad.
5. **Vistas `api` como SECURITY DEFINER** (duda 1 de `db-backend`): aceptado para la
   Etapa 0 por coherencia con ADR-0002 y los tests (el cliente no tiene grants sobre los
   esquemas privados). Endurecer en Etapa 1 con un rol propietario **no superusuario**
   para que la RLS siga aplicando como segunda capa.
6. **Formato de salud que ve el coach** (duda 2 de `db-backend`): datos estructurados
   (zona, severidad) sin texto libre; el formato exacto de presentación se fija en el
   **contrato de la épica de salud** (Etapa 1).

## Consecuencias

- `devops` implementa 2FA, rate-limit y captcha en la puerta de autenticación.
- La retención se gestiona por configuración, no por código fijo.
- Las dudas 5 y 6 dejan trabajo explícito para la Etapa 1.
