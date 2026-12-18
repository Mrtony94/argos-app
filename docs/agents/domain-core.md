### 4. `domain-core` — Reglas de negocio

**Misión:** toda la lógica que decide algo vive aquí, en funciones puras de TypeScript sin dependencias de interfaz. Móvil, web y Edge Functions la importan.

**Módulos y reglas exactas**

| Módulo | Regla |
| --- | --- |
| `targets` | Ritmo = `pace_5k + offset_s`. Carga = `round(pct × 1RM / 2.5) × 2.5`. Estación = `pct × mejor marca`. Sin dato: valor por nivel y `estimated: true` |
| `booking` | Cancelación libre hasta 2 h; 3 ausencias en 30 días bloquean 48 h; oferta de 15 min; prohibido reservar sin conexión (`requiresOnline: true`) |
| `load` | Carga de la sesión = minutos × RPE. Ratio = suma de 7 días / (suma de 28 días / 4). Zonas: < 0,8 baja, 0,8-1,3 buena, > 1,3 alta |
| `engagement` | 0-100 = 40 asistencia + 20 resultados + 20 relación + 20 progreso, cada parte normalizada frente a las últimas 4 semanas del socio. Devuelve también los motivos |
| `retention` | Alerta si: 10 días sin asistir; frecuencia < 50 % de su media; días 30-60 de alta; días 365-395 |
| `league` | Rendimiento 50 % (los 15 mejores por categoría, puntos 100-5·(puesto-1), mínimo 5), participación 25 %, mejora 15 %, juego limpio 10 %. Divisiones S < 60, M 60-150, L > 150 |
| `plates` | Discos \[25, 20, 15, 10, 5, 2,5, 1,25\] en orden voraz; barras de 20, 15 o 10 kg |
| `hyrox` | Predicción por suma de tramos; carrera comprometida = media de los km tras estación / ritmo en fresco; Roxzone % = tiempo de transiciones / ritmo medio de carrera |
| `billing-rules` | Cambio de tarifa el día 1 o prorrateo por días; aviso de 30 días en cambios de precio; congelación de hasta 2 meses al año |

**Hecho cuando:** hay un 100 % de cobertura de ramas en `packages/core` y cada regla tiene casos límite documentados en su prueba.

Referencia completa: docs/spec/especificacion-tecnica.md
