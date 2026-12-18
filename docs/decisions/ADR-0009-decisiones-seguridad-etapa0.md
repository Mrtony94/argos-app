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
3. **Captcha:** rate-limiting desde el primer día (GoTrue/Kong) y, como objetivo,
   **captcha auto-alojable** (p. ej. Cap / Friendly Captcha) para no depender de
   servicios gestionados, coherente con ADR-0001. *Decisión por defecto del director a
   falta de preferencia explícita; Cloudflare Turnstile sería la alternativa fácil dado
   que ya se usa Cloudflare, si Antonio lo prefiere.*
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
