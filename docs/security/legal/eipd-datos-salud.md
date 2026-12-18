# Evaluación de impacto (EIPD / DPIA, art. 35 RGPD) — datos de salud — PLANTILLA

> Borrador técnico para revisión legal. Es **obligatorio firmarla antes del piloto** con datos
> reales (puerta de seguridad de la Etapa 1). No es asesoramiento jurídico.

## 1. Descripción del tratamiento
- **Qué:** tratamiento de datos de **salud deportiva** de socios (restricciones, zonas,
  cuestionarios, documentos clínicos) para adaptar el entrenamiento.
- **Por qué una EIPD:** categoría especial (art. 9) + tratamiento a escala del colectivo de
  socios → alto riesgo potencial (art. 35.3.b).
- **Ciclo de vida:** alta por el socio → consultado por el coach que atiende (solo con
  consentimiento, solo zona/restricciones) → conservación 5 años → borrado.

## 2. Necesidad y proporcionalidad
- **Base jurídica:** consentimiento explícito (art. 9.2.a), revocable.
- **Minimización:** el coach ve solo `coach_view` (zona/restricciones), **nunca** el texto
  libre; el resto queda con el socio.
- **Finalidad limitada:** solo adaptación del entrenamiento; prohibido uso secundario.

## 3. Riesgos a los interesados (enlazados al modelo de amenazas)
| Riesgo | Ref. amenaza | Probabilidad | Impacto |
| --- | --- | --- | --- |
| Acceso de un coach a salud de otro box / socio no atendido | T-01 | Baja | Alto |
| Fuga de documentos clínicos (Storage) | T-04 | Baja | Alto |
| Lectura directa de BD | T-06 | Muy baja | Muy alto |
| Fuga a logs/telemetría | T-10 | Baja | Alto |
| Secreto `service_role` filtrado | T-09 | Muy baja | Muy alto |

## 4. Medidas para mitigar (ver `threat-model.md`, `hardening.md`, `permissions-matrix.md`)
- Esquema `health` aislado; **cifrado** del texto libre (pgsodium).
- RLS + vista `coach_view` + **consentimiento vigente** + coach que atiende.
- **Auditoría de cada lectura** de salud + alertas de seguridad.
- Export/borrado y **revocación con borrado en < 24 h**; retención 5 años.
- 2FA para coach/owner/staff; secretos solo en servidor; copias cifradas al NAS.
- Sin PII/salud en GlitchTip/Umami (`beforeSend`, sin cookies).

## 5. Riesgo residual
`<a valorar por legal: bajo tras medidas>`. Si queda alto, **consulta previa a la AEPD**
(art. 36) antes de tratar datos reales.

## 6. Consulta y aprobación
- Revisado por: `<DPD / asesoría>` — Fecha `<...>`.
- **Aprobado por: `<Antonio / responsable>` — Fecha `<...>`.** (Requisito de la puerta Etapa 1.)
- Revisión periódica: al menos anual o ante cambios del tratamiento.
