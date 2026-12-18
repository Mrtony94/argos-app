# ADR-0010: Despliegue en LXC recortado y observabilidad diferida (homelab con RAM limitada)

- Estado: Aceptada
- Fecha: 2026-12-18
- Decididor: Tony (propietario del proyecto)
- Revisa / matiza: ADR-0001 (despliegue auto-alojado), ADR-0003 (observabilidad ligera)

## Contexto

ADR-0001 fijó el despliegue auto-alojado en una **VM dedicada de 8 GB** en el nodo Proxmox
`.90`, y **descartó explícitamente** un contenedor LXC ("Docker en LXC da problemas con el stack
de Supabase"). Al ir a desplegar, la realidad del nodo lo impide:

- Nodo `.90`: ~15 GiB de RAM física, ya **sobre-comprometida** (incidente OOM del 2026-12-13,
  ver [[proxmox-ram-oom]] en notas). En la lectura en vivo del 2026-12-18 había **~294 MB libres
  y ~4 GiB de swap en uso** antes de intervenir; tras la Fase A (bajar topes de los CT) y
  `vm.swappiness=10`, el margen real (`MemAvailable`) quedó en **~3,3 GiB**.
- Una **VM qemu reserva su RAM de golpe**: una VM de 4-8 GB intentaría tomar esa memoria que no
  existe y empujaría el nodo a swap, arriesgando un OOM que tumba Home Assistant y el resto de la
  casa. El homelab además **no tiene holgura ni backups del nodo** (NVMe único).
- La premisa técnica de ADR-0001 ("Docker en LXC da problemas") **no se sostiene en este host**:
  los CT102/CT103 ya corren Docker en LXC sin incidencias, y el despliegue de Argos lo confirmó
  (Docker CE + Compose v2, storage driver `overlayfs`, cgroup v2, todo el núcleo de Supabase
  sano).

## Decisión

1. **El stack se despliega en un contenedor LXC con Docker, no en una VM.** Un LXC usa **RAM
   dinámica** (solo consume lo que Docker usa dentro), que es lo que necesita un nodo tan justo.
   Contenedor creado: **CT108 `argos`** (unprivileged, `keyctl=1,nesting=1`, Debian 13, 4 GB /
   2 GB swap, 2 vCPU, disco 25 GB en `local-lvm`, IP `192.168.0.150`, `onboot=1`).

2. **Perfil recortado en Etapa 0.** Arranca solo el **núcleo de Supabase** (db, kong, auth, rest,
   realtime, storage, imgproxy, meta). Se **difieren** hasta ampliar la RAM física:
   **GlitchTip y Umami** (lo más pesado, ~1,8 GB), el servicio **`web`** (build pesado de Next.js)
   y las **Edge Functions**. GlitchTip/Umami deberían activarse con un perfil de compose
   (`profiles: [observabilidad]`) cuando haya holgura.

3. **La observabilidad de errores queda parcial.** El criterio de salida de Etapa 0 "un error
   provocado se ve en GlitchTip en < 2 min" **no se puede cumplir** hasta desplegar GlitchTip.
   Se acepta cerrar Etapa 0 con observabilidad parcial (Uptime Kuma, ya existente, cubre
   disponibilidad; las alertas a Telegram siguen según ADR-0005), documentándolo aquí.

4. **Ampliar la RAM física del nodo antes del piloto (Etapa 1).** Es la vía para levantar
   GlitchTip/Umami/web y dejar de depender del perfil recortado. Mientras tanto se vigila el
   consumo real (`MemAvailable`, swap).

## Consecuencias

- Revisa ADR-0001: el despliegue del núcleo pasa de "VM dedicada 8 GB" a "**LXC CT108 con RAM
  dinámica, tope 4 GB**". El resto de ADR-0001 (todo auto-alojado, equivalencias cloud→self-host)
  sigue vigente.
- Menor aislamiento que una VM (kernel compartido del host); mitigado por LXC *unprivileged* y por
  ser el patrón ya usado en el homelab. Si en el futuro se quiere más aislamiento con RAM
  suficiente, se puede migrar a VM (nueva ADR).
- El stack **no está completo**: sin `web` desplegada no hay front; sin GlitchTip no hay captura
  de errores; sin Edge Functions no hay webhooks. Son trabajos pendientes, no bloqueantes del
  núcleo.
- El `docker-compose.yml` **no bootstrapea solo** un `supabase/postgres` nuevo (contraseñas de
  roles de servicio, propiedad de funciones `auth`, render de `kong.yml`): esos pasos se aplicaron
  a mano y deben **scriptarse** para reproducibilidad (petición a `devops`). Detalle operativo en
  `docs/runbooks/deploy-homelab.md`; hallazgos en `docs/requests/`.

## Alternativas consideradas

- **VM dedicada (ADR-0001):** descartada hoy por RAM; una VM reservaría memoria inexistente y
  arriesgaría OOM del nodo. Reconsiderar tras ampliar hardware.
- **Desplegar el stack completo (incl. GlitchTip/Umami) ya:** descartado; ~1,8 GB extra dejarían
  el nodo sin margen y con swap intensivo, degradando todo el homelab.
- **Host dedicado nuevo para Argos:** válido a futuro, fuera de alcance ahora (coste/tiempo). Se
  revisará al planificar la ampliación de RAM para el piloto.
