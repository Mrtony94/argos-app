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

Referencia completa: docs/spec/especificacion-tecnica.md
