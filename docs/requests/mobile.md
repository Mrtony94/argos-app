# Petición de `design-system` — consumir `@argos/ui` en la app (Etapa 0)

De: `design-system`. Fecha: 2026-12-18.
Referencias: `packages/ui`, `docs/design/README.md`.

El design system expone tokens, tema y componentes base multiplataforma. En móvil usa la
implementación **React Native** (ficheros `.native.tsx`). Para montarlo en `apps/mobile`
(Expo / RN 0.76):

## 1. Resolución de plataforma (Metro)

- Los componentes tienen `Componente.tsx` (web) y `Componente.native.tsx` (RN). Metro debe
  **preferir `.native.tsx`**. Con la config por defecto de Expo SDK 52 ya ocurre; verifica
  que `resolver.sourceExts` incluye `tsx`/`ts` y que la resolución por plataforma está
  activa. Si algún import no resuelve el `.native`, revisa `metro.config.js`
  (`resolverMainFields`, `unstable_enablePackageExports`) — no cambies el código del DS.
- `@argos/ui` es un paquete del workspace; asegúrate de que Metro lo observa (watchFolders /
  symlinks de pnpm).

## 2. Proveedor de tema

- Envolver la app en `<ThemeProvider scheme reducedMotion>`:
  - `scheme`: `useColorScheme()` de RN (o preferencia guardada del usuario).
  - `reducedMotion`: `AccessibilityInfo.isReduceMotionEnabled()` + listener.
- Los componentes ya respetan `maxFontSizeMultiplier` (hasta 130 %) y el movimiento reducido
  (Skeleton deja de animar).

## 3. Fuentes

- Cargar **Archivo** y **Schibsted Grotesk** con `expo-font` (o `@expo-google-fonts/*`). Las
  familias que esperan los componentes son exactamente `"Archivo"` y `"Schibsted Grotesk"`.
  Nota: el ensanchado del 112 % de los títulos (`font-stretch`) no existe en RN; se usa la
  familia tal cual. Si se quiere el ancho exacto, cargar la variante ya ensanchada como
  familia propia — decisión abierta, no bloquea.

## 4. Catálogo (`/_catalog`)

- Añadir una **ruta/pantalla oculta** `/_catalog` (no enlazada en la navegación) que
  renderice `<Catalog />` de `@argos/ui`. Trae selector claro/oscuro y muestra todos los
  componentes base en normal y deshabilitado. Es el criterio de «hecho» del DS en móvil.

Todo texto que pasas a los componentes debe venir ya traducido desde `@argos/i18n`.

---

# Petición de `devops` — escaneo de secretos del APK en el build local (Etapa 0)

De: `devops`. Fecha: 2026-12-18.
Referencias: `docs/security/csp-y-escaneo-paquete.md` §2.4, ADR-0007,
`infra/scripts/scan-apk.sh`, `infra/scripts/README.md`.

El APK se construye **en local** (ADR-0007), así que el CI de GitHub no lo produce
y su puerta de secretos del paquete no puede vivir en `.github/workflows/`. He
dejado la herramienta lista en `devops`:

- `infra/scripts/scan-apk.sh <ruta.apk>` — descomprime el APK y pasa **gitleaks
  filesystem** con `.gitleaks.package.toml` (misma config que el gate web). Si hay
  secretos, **aborta** (exit 1).

Lo que necesito de `mobile` (está en vuestra carpeta `apps/mobile/`, yo no la toco):

1. En `apps/mobile/README.md`, marcar como **paso OBLIGATORIO** entre «generar el
   APK» e «instalar por sideload»:
   ```bash
   infra/scripts/scan-apk.sh apps/mobile/android/app/build/outputs/apk/release/app-release.apk
   ```
   No instalar/distribuir si el script sale != 0.
2. Si añadís un script de build (p. ej. en `apps/mobile/package.json`, un `Makefile`
   o un hook de `eas`), que **invoque** `infra/scripts/scan-apk.sh` tras el build y
   **herede su exit code** (build falla si el escaneo falla). Así el gate es
   equivalente a «falla el pipeline» de la web.
3. No incrustéis secretos en `assets/` ni en variables `EXPO_PUBLIC_*`: solo la
   anon key de Supabase y la Turnstile site key son públicas (están en la allowlist
   de `.gitleaks.package.toml`). La `service_role`/`JWT_SECRET` jamás en la app.

Textos: no aplica (sin UI nueva).
