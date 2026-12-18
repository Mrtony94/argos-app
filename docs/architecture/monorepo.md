# Estructura del monorepo y límites entre módulos

> Documento base de la Etapa 0 · Cimientos. Describe la estructura que `devops` debe
> **materializar** (architect no crea los ficheros de configuración). La lista concreta de
> ficheros de andamiaje está en `docs/requests/devops.md`.

## 1. Layout

```
argos/
  apps/
    mobile/            # Expo (socio + modo coach)
    web/               # Next.js 15 (web publica, panel box, panel profesional, admin)
  packages/
    core/              # reglas de negocio puras + esquemas Zod + errores. Sin side effects.
    ui/                # design system (tokens, componentes, accesibilidad, modo oscuro)
    i18n/              # textos y claves de traduccion (reservado desde el dia uno)
    config/            # tsconfig / eslint / prettier compartidos
  supabase/
    migrations/        # esquema, RLS, RPC, vistas api
    functions/         # Edge Functions (Deno)
    tests/             # pgTAP (seguridad y RLS)
    seed.sql
  infra/               # stack self-hosted: compose (Supabase + GlitchTip + Umami), proxy, Dockerfile web, backup
  .github/             # workflows de CI (puertas de seguridad) y plantillas
  docs/
  CLAUDE.md
```

> **Decisión de layout (Antonio).** Se usa **`infra/`** (nombre del spec) para el stack
> auto-alojado. Paquetes iniciales: `core`, `ui`, `config` e **`i18n`** (reservado desde el
> día uno, porque todo texto visible es clave de traducción). `packages/db` y
> `packages/recognition` se añaden en sus etapas.

## 2. Nombres de paquetes

| Carpeta | Nombre npm | Depende de |
|---------|-----------|------------|
| `packages/core` | `@argos/core` | nada (puro) |
| `packages/ui` | `@argos/ui` | `@argos/core` |
| `packages/i18n` | `@argos/i18n` | nada (solo textos) |
| `packages/config` | `@argos/config` | nada (solo configs) |
| `apps/mobile` | `@argos/mobile` | `@argos/core`, `@argos/ui`, `@argos/config` |
| `apps/web` | `@argos/web` | `@argos/core`, `@argos/ui`, `@argos/config` |

## 3. Reglas de dependencia

```mermaid
graph TD
  config[config - solo configs]
  core[core - puro: reglas + Zod + errores]
  ui[ui - design system]
  mobile[apps/mobile]
  web[apps/web]

  core --> ui
  core --> mobile
  core --> web
  ui --> mobile
  ui --> web
  config -.-> core
  config -.-> ui
  config -.-> mobile
  config -.-> web
```

(Flecha `A --> B`: «B depende de A». Línea discontinua: configs compartidas.)

Reglas (las verifica el linter de límites que configura `devops`):

1. **`core` es puro:** no depende de `ui`, ni de las apps, ni de `supabase-js`, ni de React
   ni de nada con efectos de entrada/salida. Solo lógica, tipos y esquemas Zod. 100 % de
   cobertura de ramas (lo exige el spec para `domain-core`).
2. **`ui` depende solo de `core`** (y de React/React Native). No conoce las apps ni la BD.
3. **Las apps dependen de `ui` + `core` + `config`.** No dependen una de otra.
4. **Nadie accede a la base de datos salvo por el esquema `api`** vía `supabase-js`. Ningún
   paquete importa credenciales ni habla con las tablas privadas (ver ADR-0002/0008).
5. **Sin dependencias circulares.** `config` no depende de nadie.
6. **Secretos:** ningún paquete contiene secretos; solo se leen de entorno en las apps y en
   las Edge Functions.

## 4. Convenciones

- **Gestor y build:** pnpm 9 (workspaces) + Turborepo. Node 22 LTS.
- **Lenguaje:** TypeScript 5 en modo `strict` en todo el monorepo. SQL para Postgres.
- **Validación:** Zod en `@argos/core`, compartido por móvil, web y Edge Functions.
- **Textos:** todo texto visible es una clave de traducción; nunca literales en el código.
- **Errores:** código estable por error en `@argos/core` (`BOOKING_FULL`, …), traducido.
- **BD:** tablas/columnas en inglés `snake_case` plural; `uuid` con `gen_random_uuid()`;
  fechas `timestamptz` en UTC; dinero en céntimos `integer` + `currency text default 'EUR'`.
- **Git:** `main` protegida; rama por épica (`epic/f1-booking`) y por tarea
  (`epic/f1-booking--db`, `--mobile`, `--web`…); commits convencionales.

## 5. Plantilla de PR y Definición de hecho

Cada tarea entrega **un PR** con la plantilla de `docs/spec/especificacion-tecnica.md`
(sección «Contratos comunes»):

```
Tarea: <id y nombre>
Contrato usado: <ruta en docs/contracts>
Qué he hecho: <3-6 líneas>
Archivos: <lista>
Pruebas añadidas: <lista> · todas en verde: sí/no
Riesgos o dudas: <lista o "ninguno">
Siguiente agente: <nombre y qué necesita>
```

**Definición de hecho** (resumen; fuente: spec «Contratos comunes»):

- [ ] CI en verde, sin avisos nuevos del linter.
- [ ] Pruebas nuevas para lo añadido, incluidos los casos de error.
- [ ] Sin textos en el código; claves en `es` y `en` como mínimo.
- [ ] Accesible: etiquetas, contraste AA, objetivos táctiles ≥ 44 pt, modo oscuro.
- [ ] Si toca datos: RLS y prueba pgTAP por rol.
- [ ] Si toca salud o pagos: revisado por `security-privacy`.
- [ ] Coincide con la pantalla del lienzo de diseño (captura adjunta en el PR).
