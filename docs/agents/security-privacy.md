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

Referencia completa: docs/spec/especificacion-tecnica.md
