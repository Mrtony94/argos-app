# Contrato de encargado del tratamiento (art. 28 RGPD) — PLANTILLA

> Borrador técnico para revisión legal. Regula la relación entre el **box** (responsable del
> tratamiento de los datos de sus socios) y **Argos** (encargado que trata esos datos por
> cuenta del box). No es asesoramiento jurídico.

## Partes
- **Responsable del tratamiento:** `<Box / razón social>`, NIF `<...>`, domicilio `<...>`.
- **Encargado del tratamiento:** `<Titular de Argos>`, NIF `<...>`, domicilio `<...>`.

## 1. Objeto
El encargado trata datos personales por cuenta del responsable para prestar el servicio Argos
(gestión del box: socios, reservas, WODs, resultados, comunicación, pagos y, con
consentimiento, datos de salud deportiva).

## 2. Duración
Mientras dure la relación de servicio. A su fin, el encargado **devuelve o suprime** los datos
según §10.

## 3. Objeto, naturaleza y finalidad
- Finalidad: prestación del software de gestión del box.
- Operaciones: recogida, registro, estructuración, conservación, consulta, comunicación por
  cuenta del responsable y supresión.

## 4. Tipo de datos y categorías de interesados
- **Interesados:** socios, coaches y personal del box; profesionales (nutri/fisio) y sus clientes.
- **Datos:** identificativos y de contacto, datos de actividad deportiva, de facturación, y
  **datos de salud** (categoría especial, art. 9) tratados **solo con consentimiento explícito**.

## 5. Obligaciones del encargado (Argos)
- Tratar los datos **solo según instrucciones documentadas** del responsable.
- **Confidencialidad** del personal con acceso.
- **Medidas de seguridad** del art. 32 (ver `docs/security/hardening.md` y `threat-model.md`):
  cifrado de datos de salud, RLS, auditoría, 2FA, copias de seguridad cifradas al NAS.
- Asistir al responsable en el ejercicio de derechos (acceso, rectificación, supresión,
  portabilidad; ver `docs/security/privacy.md`) y en EIPD/consultas a la autoridad.
- **Notificar brechas** al responsable **sin dilación indebida** (objetivo < 24 h) para que el
  responsable notifique a la AEPD en < 72 h.
- Llevar **registro de actividades** del encargado (`registro-actividades-tratamiento.md`).

## 6. Subencargados
- Tratamiento **100 % auto-alojado** en el homelab del titular (Proxmox/Supabase self-hosted);
  copias en Synology NAS propio. Único tercero de código: **GitHub** (no trata datos de socios).
- Terceros que se incorporen por servicio (p. ej. **Stripe** para pagos, tiendas de apps,
  Strava/Garmin/Apple Salud con consentimiento) requieren **autorización** y contrato de
  subencargo. Lista actualizada: `<anexo de subencargados>`.
- **Duda para el director:** si se usa **Cloudflare** (DNS/túnel/Turnstile) debe figurar como
  subencargado/tránsito; confirmar alcance (ver `threat-model.md` §7).

## 7. Transferencias internacionales
- Por defecto **ninguna** (datos en el homelab en España). Cualquier tercero con transferencia
  fuera del EEE requiere garantías del cap. V RGPD. `<detallar si aplica>`.

## 8. Medidas de seguridad (art. 32)
Referencia a `docs/security/hardening.md`, `permissions-matrix.md` y `threat-model.md`:
cifrado, seudonimización, control de acceso por rol/box, auditoría append-only,
copias de seguridad cifradas y restauración probada, resiliencia y pruebas periódicas.

## 9. Derechos de los interesados
El encargado facilita herramientas para exportar y suprimir datos y para gestionar
consentimientos; el responsable (box) atiende las solicitudes.

## 10. Fin del contrato
A elección del responsable: **devolución** (export JSON+ZIP) o **supresión** de los datos y de
las copias, salvo obligación legal de conservación (p. ej. fiscal/clínica).

## 11. Responsabilidad
`<cláusulas de responsabilidad e indemnización — a redactar por legal>`.

Firmas: Responsable `<...>` · Encargado `<...>` · Fecha `<...>`.
