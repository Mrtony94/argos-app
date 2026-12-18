# Runbook — Ampliación de RAM del nodo Proxmox `.90` (desbloquea observabilidad y web)

> Por qué: con la RAM actual, GlitchTip + Umami + la web de Argos no caben (ADR-0010). Ampliar la
> RAM es el **mayor desbloqueador** de la Etapa 0: destraba 2 de los 3 criterios de salida
> (error en GlitchTip, eventos en Umami) y permite construir/servir `argos.mrtony.net`.

## Estado actual del nodo (leído el 2026-12-18)

- **Equipo:** mini-PC con **AMD Ryzen 7 5800U** (APU móvil → usa **SO-DIMM**, no DIMM de sobremesa).
- **RAM:** **2 × 8 GB DDR4-3200** (SO-DIMM, 1.2 V, CL22, part `LD4S08G32C22ST`), **16 GB** totales
  (~15 usables; el resto lo reserva la gráfica integrada).
- **Slots:** **2 en total, los 2 ocupados.** No hay hueco libre → ampliar = **sustituir ambos**.
- **Máximo según la placa (DMI):** **32 GB**.
- **Uso ahora mismo:** ~11 GB en uso y **~4,5 GB de swap** ya en uso, y eso **sin** GlitchTip/Umami
  ni la web. El nodo está sobre-comprometido ([[proxmox-ram-oom]]).

## Qué comprar (recomendado)

**2 × 16 GB DDR4-3200 SO-DIMM** (kit a juego), 260-pin, **1.2 V, non-ECC**, CL22 o mejor.

- Resultado: **16 GB → 32 GB** (el máximo que garantiza la placa). Se retiran los 2 × 8 GB actuales.
- Marcas fiables: Crucial, Kingston (FURY Impact), Corsair (Vengeance SODIMM), Samsung.
- **Coste aprox.: 35–55 €** el kit de 32 GB.
- ⚠️ Es **RAM de portátil (SO-DIMM)**, no de torre. Confírmalo al comprar.
- Los 2 × 8 GB que salen se pueden reutilizar (p. ej. en otro mini-PC; el nodo off-site si fuera un
  mini-PC con SO-DIMM — un Raspberry **no** los usa).

### Opción “estirar” (no garantizada)
El controlador del 5800U admite hasta **64 GB**, pero la placa **declara 32 GB** como máximo. Un kit
**2 × 32 GB** *podría* funcionar según el modelo exacto del mini-PC, pero **no está garantizado**.
Solo si quieres margen extra y tras verificar la ficha de tu mini-PC concreto. Para Argos, **32 GB
sobran**; es la opción segura.

## Cuánto hace falta (dimensionado)

| Carga | RAM aprox. |
|-------|-----------|
| En uso hoy (núcleo Argos + HA + resto de CT) | ~11–12 GB |
| GlitchTip + Umami (cada uno con su Postgres) | ~1,8 GB |
| Pico de build de la web (Next.js, transitorio) | ~2–4 GB |
| Margen sano (evitar swap/OOM) | ~3–4 GB |

Con **32 GB** se cubre todo con holgura y se deja de depender de la swap. Con 16 GB no cabe.

## Cómo instalarla (ventana de mantenimiento)

> El nodo aloja **toda la casa** (Home Assistant y demás CT). Apagarlo = todo abajo un rato.
> Elige un momento tranquilo y avisa en casa.

1. **Apagar ordenadamente** lo crítico primero (desde Proxmox o HA): HA, CT108 (Argos) y el resto.
   Luego apagar el nodo (`shutdown -h now` o desde la UI de Proxmox).
2. Desenchufar, abrir el mini-PC, **sustituir los 2 SO-DIMM** por los nuevos (clip, ángulo ~30°).
3. Encender y **verificar en BIOS/POST** que detecta **32 GB** a 3200 MT/s (dual channel).
4. Al arrancar Proxmox, los CT con `onboot=1` vuelven solos. Comprobar:
   ```bash
   free -h            # MemTotal ~31–32 GiB, swap sin usar
   dmidecode -t 17 | grep -E 'Size|Speed'
   ```

## Después de ampliar (lo que desbloquea — trabajo de `devops`)

1. Subir el tope de RAM de **CT108** (hoy 4 GB) a algo holgado (p. ej. 8 GB).
2. Levantar **GlitchTip + Umami** con su perfil de compose (`--profile observabilidad`, ver
   ADR-0010) y **enrutar alertas a Telegram** (ADR-0005).
3. **Provocar un error de prueba** y confirmar que aparece en GlitchTip < 2 min → **cierra 1 de los
   criterios de salida**; confirmar eventos en Umami → **cierra el otro**.
4. Construir y exponer la imagen **`web`** (`argos.mrtony.net`) por el túnel.
5. (Para la puerta de seguridad) levantar **staging** para que `pentest` pueda dar su visto bueno.

## Resumen

- **Comprar:** kit **2 × 16 GB DDR4-3200 SO-DIMM non-ECC** (~35–55 €).
- **Hacer:** apagar casa un rato, sustituir los 2 × 8 GB, verificar 32 GB.
- **Gana:** GlitchTip + Umami + web desplegables → se destraban 2 de los 3 criterios de salida de
  la Etapa 0 y se deja de depender de la swap.
