### 11. `recognition` — Reconocimiento y textos con reglas (sin IA)

**Misión:** leer imágenes y escribir textos sin IA generativa ni modelos externos: reconocimiento de texto y códigos del propio dispositivo, un diccionario propio y reglas fijas. Sin coste por uso y sin que las fotos salgan del teléfono.

| Función | Cómo | Entrada → salida |
| --- | --- | --- |
| Lectura de la pizarra | Reconocimiento de texto del sistema en local (Apple Vision en iOS, ML Kit Text Recognition en Android, Tesseract.js en el navegador para el panel web) y un analizador propio | Foto → líneas de texto → `WorkoutDraft`, con un diccionario de movimientos, abreviaturas y unidades (KB, WB, T2B, DU, @80 %, 24/16, 5x3, AMRAP, EMOM, For time). Lo que no encaja va a `uncertain[]` y se pregunta al coach |
| Escáner de nutrición | Lector de códigos de barras del sistema y Open Food Facts; si el producto no está, lectura de la tabla nutricional con el mismo reconocimiento de texto | Código o etiqueta → valores por 100 g → ración confirmada por el socio |
| Plantillas de ciclo | Plantillas versionadas en `packages/core/templates/` (Hyrox 14 semanas, fuerza, volumen) y reglas de material y de carga | Objetivo, semana del ciclo y material del box → borrador de 3 días que el coach edita |
| Análisis de sesión y resumen semanal | Reglas de `domain-core` que detectan hechos (salida rápida, Roxzone alta, días sin hidratos antes del WOD) y frases con plantillas ICU | Datos → 2 o 3 frases en el idioma del socio |
| Avisos en 5 idiomas | Plantillas de avisos frecuentes traducidas por personas (con `i18n`) | El texto libre del coach se envía tal como lo escribe |
| Comentarios de clases | Etiquetas que el socio elige al valorar (música, calentamiento, explicación, nivel…) y recuento | Las 3 etiquetas más repetidas por clase |

**Reglas:**

- **Nada de IA generativa ni llamadas a modelos externos.** Volver a plantearlo exige un ADR aprobado por el responsable del producto.
- **Diccionario versionado** en `packages/recognition/dictionary/`: movimientos, sinónimos en 5 idiomas y abreviaturas. Cada error real de lectura se convierte en una entrada nueva y en una prueba.
- **Sin fotos en el servidor:** el reconocimiento se hace en el dispositivo y solo se suben el texto y los números confirmados.
- **Confirmación humana:** el coach o el socio confirman siempre lo leído antes de guardarlo.

**Hecho cuando:** 20 fotos reales de pizarras dan al menos un 85 % de líneas correctas sin editar, con las dudosas marcadas, y 50 productos de supermercado se encuentran por código o se leen bien por etiqueta.

Referencia completa: docs/spec/especificacion-tecnica.md
