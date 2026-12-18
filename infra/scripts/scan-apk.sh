#!/usr/bin/env bash
# scan-apk.sh — Puerta de secretos del PAQUETE para el APK (ADR-0007: build local).
#
# El APK se construye EN LOCAL (no en el CI de GitHub), así que su escaneo de
# secretos se cablea aquí, en el flujo de build local. Implementa
# docs/security/csp-y-escaneo-paquete.md §2.4 (APK): tras generar el .apk, se
# descomprime y se pasa gitleaks en modo filesystem con la MISMA config que el
# gate de la web (.gitleaks.package.toml). Si hay secretos, ABORTA (exit != 0)
# antes de permitir instalar/distribuir el APK.
#
# Uso:
#   infra/scripts/scan-apk.sh <ruta-al-apk>
# Ejemplo (tras ./gradlew assembleRelease):
#   infra/scripts/scan-apk.sh apps/mobile/android/app/build/outputs/apk/release/app-release.apk
#
# Requisitos: gitleaks (>=8) y unzip en el PATH.
# Salida: 0 si limpio; !=0 si hay secretos o error de uso (bloquea el sideload).

set -euo pipefail

if [ "${1:-}" = "" ]; then
  echo "uso: $0 <ruta-al-apk>" >&2
  exit 2
fi

APK="$1"
# Raíz del repo = dos niveles por encima de infra/scripts/.
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
CONFIG="$REPO_ROOT/.gitleaks.package.toml"

if [ ! -f "$APK" ]; then
  echo "error: no existe el APK: $APK" >&2
  exit 2
fi
if [ ! -f "$CONFIG" ]; then
  echo "error: no se encuentra la config: $CONFIG" >&2
  exit 2
fi
for bin in gitleaks unzip; do
  command -v "$bin" >/dev/null 2>&1 || { echo "error: falta '$bin' en el PATH" >&2; exit 2; }
done

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

echo ">> Descomprimiendo $APK"
# Un .apk es un ZIP: classes*.dex, assets/ (bundle JS de RN/Hermes), res/, manifest.
unzip -q -o "$APK" -d "$WORK/extract"

echo ">> gitleaks (filesystem) sobre el APK descomprimido"
# --redact: no imprime el secreto en consola. --exit-code 1: falla si hay hallazgos.
if gitleaks detect --no-git \
    --source "$WORK/extract" \
    --config "$CONFIG" \
    --redact \
    --report-format sarif \
    --report-path "$WORK/gitleaks-apk.sarif" \
    --exit-code 1 \
    --verbose; then
  echo ">> OK: no se encontraron secretos en el APK. Apto para sideload."
  exit 0
else
  echo "!! ABORTADO: gitleaks encontró secretos en el APK. NO lo instales ni distribuyas." >&2
  echo "!! Revisa el informe SARIF (copiado a ./gitleaks-apk.sarif) y corrige el empaquetado." >&2
  cp "$WORK/gitleaks-apk.sarif" "$REPO_ROOT/gitleaks-apk.sarif" 2>/dev/null || true
  exit 1
fi
