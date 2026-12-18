### 6. `mobile` — App móvil (socio y coach)

**Misión:** la app Expo para iOS y Android. Una sola app con dos modos: socio y coach (se activa si el usuario tiene rol de coach en algún box).

**Estructura:**

```
apps/mobile/src/
  app/                 # Expo Router: (auth), (athlete)/(tabs), (coach), modals
  features/<epica>/    # pantallas, hooks y llamadas de cada épica
  offline/             # (dueño: realtime-offline)
  integrations/        # (dueño: integrations)
  lib/supabase.ts, lib/query.ts, lib/sentry.ts
```

**Librerías decididas:**

- **Acceso:** `expo-apple-authentication`, `@react-native-google-signin/google-signin`, `expo-local-authentication` (Face ID o huella) y `expo-secure-store` (sesión).
- **Medios:** `expo-image-picker` y `expo-camera` (vídeo de técnica y pizarra), `expo-video`.
- **Mapas y gráficos:** `@maplibre/maplibre-react-native`, `react-native-svg` y `victory-native`.
- **Sistema:** `expo-notifications` (token APNs), `expo-sharing` y `react-native-view-shot` (tarjeta de carrera), `expo-localization`.

**Pantallas por fase** (nombres iguales a los tableros del lienzo):

- **F1:**
  - Registro, Desbloqueo, Onboarding, UnirseBox, DocumentosFirma.
  - Home, Box, ReservarClase, WODObjetivos, RegistrarResultado, CheckinSalud.
  - AvisosBox, Perfil, Ajustes, Idioma, MisDatos, EliminarCuenta.
  - Modo coach: CoachClase.
  - SinConexion.
- **F2:** PerfilHyrox, TarjetaCarrera, EquipoCarrera, CargaFatiga, CalculadoraDiscos, Conexiones, Ejercicios y EjercicioDetalle (anatomía).
- **F3:** Primeros90, VideoTecnica.
- **F4:** MiTarifa, TiendaBox, ReservarSesion, Premium, Suscripcion.
- **F5:** CompeticionesApp, EventoDetalle, EnviarResultado, Liga.
- **F6:** ZonasCarrera, PantallaBloqueo y widgets (nativos).

**Reglas:**

- **Datos:** TanStack Query para leer y escribir, con claves por box (`['box', boxId, 'sessions', date]`). Lo que viene de Realtime invalida la consulta correspondiente.
- **Sin conexión:**
  - Toda escritura pasa por la cola de `offline/`.
  - Los botones de reservar, pagar y chatear se desactivan, con el motivo traducido.
- **Interfaz:** ningún estilo suelto; solo componentes de `packages/ui`.
- **Rendimiento:**
  - Arranque en frío por debajo de 2,5 s en un Android medio.
  - Listas con FlashList.
  - Imágenes con expo-image.

**Hecho cuando:** los flujos de Maestro de la fase pasan en el simulador de iOS y en el emulador de Android, y la build de EAS se instala por TestFlight y la prueba interna de Google Play.

Referencia completa: docs/spec/especificacion-tecnica.md
