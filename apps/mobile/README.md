# @argos/mobile — app movil (Expo)

STUB de bootstrap de la Etapa 0 · Cimientos. La app real la construyen los agentes `mobile-*`.

## Build local del APK (ADR-0007)

Argos NO usa EAS cloud en desarrollo. El APK se genera **en local** para instalar por
sideload; la publicacion en tiendas (Play Store / App Store) queda para una etapa posterior
con su propia firma y proceso (nueva ADR cuando toque).

### Requisitos (maquina de build)

- Node 22 LTS y pnpm 9 (`pnpm install` en la raiz del monorepo).
- JDK 17.
- Android SDK + Platform Tools (ANDROID_HOME configurado).
- Para la primera vez: generar el proyecto nativo con prebuild.

### Opcion A — prebuild + Gradle (recomendada, 100% local)

```bash
# Desde apps/mobile
pnpm expo prebuild --platform android      # genera la carpeta android/ (gitignored)
cd android
./gradlew assembleRelease                  # APK de release sin firmar / con firma debug
# El APK queda en: android/app/build/outputs/apk/release/
```

Para una build de depuracion rapida:

```bash
cd android && ./gradlew assembleDebug
# APK en: android/app/build/outputs/apk/debug/app-debug.apk
```

### Opcion B — eas build --local

```bash
# Requiere eas-cli instalado globalmente; corre el build en esta maquina, no en la nube.
pnpm dlx eas-cli build --platform android --local --profile preview
```

### Instalar en el dispositivo (sideload)

```bash
adb install -r <ruta-al-apk>.apk
```

## Firma

- La **keystore de release** y sus contrasenas son SECRETOS: nunca en el repo
  (`.gitignore` cubre `*.keystore`, `*.jks`, `*.p8`). Se guardan en el gestor de secretos.
- Para sideload en desarrollo basta la firma de debug o una keystore local no versionada.

## Notas

- `android/` e `ios/` son artefactos de `prebuild`: estan en `.gitignore`.
- La configuracion de la app (nombre, slug, bundle id) esta en `app.json`.
