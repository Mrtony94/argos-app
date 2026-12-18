# ADR-0007: Código en GitHub + build de APK local

- Estado: Aceptada
- Fecha: 2026-12-18
- Decididor: Tony (propietario del proyecto)

## Contexto

Aunque el despliegue es auto-alojado (ADR-0001), hace falta decidir dónde vive el código
fuente y la CI, y cómo se genera el APK de la app móvil (el spec asume EAS cloud).

## Decisión

- **Código y CI:** repositorio **privado en GitHub** (`Mrtony94/argos-app`). Da copia
  fuera de casa y CI gratis (GitHub Actions) para las puertas de seguridad (bloquear RLS
  ausente y secretos). El runtime sigue siendo 100% auto-alojado.
- **APK:** build **local** (`expo prebuild` + Gradle, o `eas build --local`) para instalar
  en el dispositivo por sideload. La subida a las tiendas (Play Store / App Store) se hará
  más adelante, con su propia firma y proceso (nueva ADR cuando toque).

## Consecuencias

- `devops` configura GitHub Actions para CI (lint, tipos, tests, gate de seguridad) y el
  flujo de build local de APK.
- El despliegue desde CI al homelab se define en el checkpoint de `devops` (push/pull,
  runner propio o deploy por webhook).
- Firmas y claves de tienda son secretos: nunca en el repo (ver `.gitignore`).

## Alternativas consideradas

- **Gitea auto-alojado:** 100% en casa pero sin CI de serie ni copia externa; descartado
  por ahora a favor de GitHub privado.
- **EAS cloud para APK:** se evita en desarrollo; build local es suficiente para sideload.
