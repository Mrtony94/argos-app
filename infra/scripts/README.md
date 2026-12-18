# infra/scripts — utilidades de build/despliegue

## `scan-apk.sh` — puerta de secretos del APK (build local)

Escaneo de secretos del **paquete compilado** para el APK de `apps/mobile`.
Implementa `docs/security/csp-y-escaneo-paquete.md` §2.4 (APK) y ADR-0007 (el APK
se construye **en local**, no en el CI de GitHub).

### Por qué

El job `package-scan-web` de `.github/workflows/ci.yml` cubre la web (`.next/`),
pero el CI de GitHub **no produce el APK**. Para no dejar un hueco, el APK se
escanea con la **misma** config (`.gitleaks.package.toml`) en el flujo de build
local: si un secreto (service_role, JWT_SECRET, Turnstile secret, PEM, webhook,
token de proveedor…) acaba en el `.apk`, el script **aborta** antes de permitir el
sideload.

### Uso (OBLIGATORIO antes de instalar/distribuir un APK)

```bash
# 1) Generar el APK (ver apps/mobile/README.md — prebuild + Gradle o eas --local)
cd apps/mobile && pnpm expo prebuild --platform android
cd android && ./gradlew assembleRelease

# 2) Escanear el APK ANTES de sideload. Aborta si hay secretos.
cd <raiz-del-repo>
infra/scripts/scan-apk.sh apps/mobile/android/app/build/outputs/apk/release/app-release.apk

# 3) Solo si sale 0 (limpio):
adb install -r apps/mobile/android/app/build/outputs/apk/release/app-release.apk
```

Requisitos: `gitleaks` (>=8) y `unzip` en el PATH.

> Petición abierta a `mobile` (`docs/requests/mobile.md`): enlazar este paso como
> **obligatorio** en `apps/mobile/README.md` y, si añaden un script de build
> (`package.json`/make/eas hook), que invoque `infra/scripts/scan-apk.sh` y herede
> su código de salida (que el build falle si el escaneo falla). Si en el futuro el
> APK se construye en CI, mover la lógica a un job `package-scan-apk` con el mismo
> `.gitleaks.package.toml`.

### Cómo probar que detecta (igual que el autotest del gate web)

Mete un secreto FALSO en un asset de la app (p. ej. una línea con un JWT
`service_role` falso o `whsec_...` en un JSON de `assets/`), reconstruye el APK y
ejecuta `scan-apk.sh`: debe **abortar** (exit 1). Quítalo y vuelve a correr: debe
salir 0. (En CI, el job `package-scan-selftest` hace este control positivo con
fixtures generados al vuelo.)
