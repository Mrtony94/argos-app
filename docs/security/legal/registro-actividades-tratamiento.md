# Registro de actividades de tratamiento (RAT, art. 30 RGPD) — PLANTILLA

> Borrador técnico para revisión legal. Una entrada por actividad de tratamiento. Argos actúa
> como **encargado** por cuenta de cada box (responsable) y como **responsable** de las cuentas
> de usuario de la propia plataforma.

## Datos del responsable/encargado
- Responsable (por box): `<Box>`. Encargado: `<Titular de Argos>`. Contacto DPD (si aplica): `<...>`.

## Actividades

### A1 · Gestión de socios y membresía
- **Fines:** alta, perfil, pertenencia a box, roles.
- **Categorías de interesados:** socios, coaches, staff, owners.
- **Categorías de datos:** identificativos, contacto, rol, estado.
- **Base jurídica:** ejecución de contrato.
- **Destinatarios:** el box; nadie externo.
- **Conservación:** mientras dure la membresía + plazos legales; borrado de cuenta con 30 días
  de gracia (ver `privacy.md`).
- **Medidas:** RLS por box/rol, 2FA para staff+, auditoría.

### A2 · Reservas, clases, WODs y resultados
- **Fines:** operativa deportiva.
- **Datos:** reservas, resultados, métricas deportivas.
- **Base jurídica:** ejecución de contrato / interés legítimo del box.
- **Conservación:** vigencia + anonimización en rankings al borrar cuenta.

### A3 · Datos de salud deportiva (categoría especial)
- **Fines:** adaptar entrenamiento; restricciones y zonas.
- **Datos:** `health_flags`, checkins, cuestionarios, documentos clínicos.
- **Base jurídica:** **consentimiento explícito** (art. 9.2.a).
- **Destinatarios:** el propio socio; coach que atiende, solo zona/restricciones vía
  `coach_view` y con consentimiento vigente.
- **Conservación:** **5 años** desde el alta del proceso (o lo que exija la CCAA); revocación
  del consentimiento → borrado en < 24 h.
- **Medidas:** cifrado (pgsodium), auditoría de cada lectura, EIPD firmada.

### A4 · Facturación y pagos
- **Fines:** cobro de cuotas, recibos, mandatos.
- **Datos:** membresías, recibos, referencias de Stripe, IBAN (solo referencias/mandato).
- **Base jurídica:** ejecución de contrato y obligación legal (fiscal).
- **Destinatarios/subencargado:** **Stripe** (pagos). `<DPA de Stripe>`.
- **Conservación:** plazo legal mercantil/fiscal.
- **Medidas:** escrituras solo `service_role` tras verificar firma; sin datos de tarjeta; auditoría.

### A5 · Comunidad y comunicación
- **Fines:** publicaciones, comentarios, notificaciones, seguimiento.
- **Base jurídica:** ejecución de contrato / consentimiento (marketing).
- **Conservación:** vigencia; anonimización al borrar cuenta.

### A6 · Integraciones deportivas (Etapa 2)
- **Datos:** Strava/Garmin/Apple Salud, con tokens cifrados y revocables.
- **Base jurídica:** consentimiento.

### A7 · Observabilidad (responsable: Argos)
- **Fines:** errores (GlitchTip) y uso (Umami) **sin PII ni salud**.
- **Base jurídica:** interés legítimo; Umami sin cookies.
- **Conservación:** retención corta de errores.

> Mantener esta lista actualizada al añadir tratamientos en etapas posteriores.
