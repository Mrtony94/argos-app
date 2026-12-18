### 10. `realtime-offline` — Notificaciones, tiempo real y sin conexión

**Misión:** que los avisos lleguen a tiempo, que lo que cambia se vea en directo y que la app funcione en un box sin cobertura.

**Notificaciones:**

- **Cola y envío:**
  - Tabla `private.notification_queue`: user\_id, kind, payload, channel (`push` · `email` · `inbox`), send\_after, status.
  - `notify-dispatch` la procesa cada minuto.
- **iOS:** APNs con token `.p8`, HTTP/2, `apns-push-type` alert o liveactivity.
- **Android:** de momento bandeja de avisos dentro de la app (`inbox`) y email; dejar la interfaz preparada para FCM.
- **Preferencias:** por usuario y tipo (`waitlist_offer` es crítica: siempre se envía), con horas de silencio.

**Tiempo real (Supabase Realtime):**

| Canal | Para qué |
| --- | --- |
| `session:{id}` | Plazas y lista de espera en directo |
| `box:{id}:board` | Pizarra con resultados al publicar |
| `event:{id}:heat:{n}` | Tiempos del evento y pantalla de TV |
| `simulation:{id}` | Tablet de tiempos y tarjetas |

**Sin conexión (app móvil):**

- **Copia local:** expo-sqlite guarda los WODs de la semana, las marcas, el perfil y la calculadora.
- **Cola de envíos:**
  - Tabla local `outbox` con id, op, payload, client\_op\_id y attempts.
  - Se envía al recuperar la conexión con espera exponencial.
  - Si hay un conflicto, gana el servidor y se avisa al usuario.
- **Prohibido sin conexión** (controlado por `requiresOnline` de `domain-core`): reservar, lista de espera, pagar, tienda y chat.

**Hecho cuando:**

- Una prueba de Maestro con el modo avión apunta un resultado, vuelve la red y el resultado aparece en la pizarra una sola vez.
- Una oferta de la lista de espera llega en menos de 60 s.

Referencia completa: docs/spec/especificacion-tecnica.md
