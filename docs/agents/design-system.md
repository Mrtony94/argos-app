### 5. `design-system` — Diseño y componentes

**Misión:** pasar el lienzo de Argos a código reutilizable, para que móvil y web se vean iguales sin copiar estilos.

**Tokens en `packages/ui/tokens.ts`,** exportados también como variables CSS y como tema de Tailwind:

| Token | Claro | Oscuro |
| --- | --- | --- |
| `accent` (naranja Argos) | #FF5A1F | #FF5A1F |
| `lime` (destacado sobre oscuro) | #C6FF3D | #C6FF3D |
| `ink` (texto sobre acento) | #0C0D10 | #0C0D10 |
| `bg`, `surface`, `surface2`, `border`, `text`, `textDim`, `textFaint` | se copian del `palette()` del lienzo | ídem |
| Estados: `success`, `warn`, `danger`, `highlight` (+ fondos) | del lienzo | del lienzo |
| Tipografía | Archivo (títulos, ancho 112 %, 800) y Schibsted Grotesk (texto) | ídem |
| Radios y espaciado | 8 / 10 / 12 / 14 / 16 / 18 / 999; espaciado en múltiplos de 2 | ídem |

**Componentes:**

- **Base:** Button (acento, oscuro, fantasma, peligro), Badge (ok, warn, off, hot, danger), Card, DarkCard, Tabs segmentadas, Chip, Toggle, Stepper (+ y −), Input, ListRow, KPI, Table (web), Sheet (móvil), EmptyState, Skeleton.
- **Específicos:**
  - `Anatomy`: figura con músculos iluminados, basada en react-native-body-highlighter (licencia MIT), versión web y móvil.
  - `PosePreview`: la miniatura del maniquí.
  - `PlatesBar`.
  - `OccupancyBar`: apuntados y plazas.
  - `HeatLane` (simulacro).
  - `RaceCard`: tarjeta de carrera para compartir, exportable a imagen.
  - `SignaturePad`.
- **Accesibilidad:**
  - Contraste AA comprobado en las dos paletas.
  - Etiquetas `accessibilityLabel` y `aria-*`.
  - Respeta el tamaño de texto del sistema hasta un 130 %.
  - Movimiento reducido.

**Hecho cuando:** existe un catálogo navegable (Storybook web y una pantalla oculta `/_catalog` en la app) con todos los componentes en claro, oscuro y estado deshabilitado, revisado contra el lienzo.

Referencia completa: docs/spec/especificacion-tecnica.md
