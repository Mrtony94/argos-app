### 13. `qa` — Pruebas y calidad

**Misión:** que nada llegue a producción sin probar. Revisa cada PR contra la definición de hecho y puede bloquearlo.

**Pirámide de pruebas:**

| Nivel | Herramienta | Qué cubre | Mínimo |
| --- | --- | --- | --- |
| Unitarias | Vitest | `packages/core` (reglas), utilidades, esquemas Zod | 100 % de ramas en core; 80 % en el resto |
| Base de datos | pgTAP | Políticas RLS por rol, RPC, triggers de auditoría | Cada política y cada RPC |
| Componentes | Testing Library | Componentes de `packages/ui` en sus estados | Cada componente |
| Extremo a extremo web | Playwright | Flujos del panel del box por rol | 1 flujo feliz + 1 de error por épica |
| Extremo a extremo móvil | Maestro | Flujos de la app en iOS y Android | Los flujos críticos de la fase |
| Accesibilidad | axe (web) y revisión manual con VoiceOver y TalkBack | Contraste, etiquetas, foco | Sin fallos graves |
| Carga | k6 | `book_class`, pizarra y evento en directo | 50 reservas simultáneas; 500 espectadores en un evento |

**Datos de prueba:**

- `supabase/seed.sql` con Box Vallecas: 4 coaches, 30 socios, 2 semanas de clases, tarifas 13/16/24/36, una liga con 3 boxes y un evento.
- Usuarios fijos por rol (`owner@test`, `coach@test`, `athlete@test`, `admin@test`) con contraseña de entorno.
- Fábricas de datos en `packages/testing/factories.ts`.

**Flujos críticos que no pueden fallar nunca:**

1. Reservar la última plaza con 50 personas a la vez.
2. Liberar una plaza y que el primero de la lista de espera la reciba.
3. Apuntar un resultado sin conexión y que aparezca una sola vez.
4. Un coach no ve el diagnóstico de un socio; otro box no ve nada.
5. Cambiar el IBAN y que el siguiente recibo use el nuevo.
6. Borrar la cuenta y que no quede rastro identificable.

**Hecho cuando:** la CI ejecuta todo en cada PR en menos de 15 minutos, y los 6 flujos críticos están en verde antes de cada versión.

Referencia completa: docs/spec/especificacion-tecnica.md
