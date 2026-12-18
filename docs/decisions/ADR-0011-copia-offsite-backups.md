# ADR-0011: Copia off-site de backups (regla 3-2-1)

- Estado: **Aceptada** (2026-12-18)
- Fecha: 2026-12-18
- Decididor: Tony (propietario del proyecto)
- Revisa / matiza: ADR-0006 (copias de seguridad en Synology NAS). **No toca ADR-0001**: la opción elegida (nodo remoto por Tailscale) sigue siendo 100 % auto-alojada.

## Contexto

ADR-0006 fijó las copias de seguridad en el **Synology NAS** y el 2026-12-18 quedaron
**operativas y probadas** (volcado cifrado con age + envío por `cat`-sobre-ssh a
`/volume1/docker/argos-backups`, cron nocturno, ensayo de restauración completo OK; detalle en
`docs/runbooks/restore.md`). Pero hoy ese es el **único destino**, y el NAS tiene riesgos graves
documentados ([[synology-nas]]):

- Volumen principal en **RAID 0** (4 discos, **sin redundancia**): un disco que falle = pérdida
  total del volumen, backups de Argos incluidos.
- **Sin copia off-site** (Hyper Backup roto, Cloud Sync vacío). No existe la regla **3-2-1**
  (3 copias, en 2 soportes distintos, 1 de ellas fuera de sitio).
- Un incendio, robo, rayo, borrado accidental o ransomware sobre el NAS se lleva la única copia.

La historia clínica de Argos se conserva 5 años (CLAUDE.md): perder los backups no es una molestia,
es un incumplimiento. Hace falta al menos una copia **en otro soporte** y, idealmente, **fuera de
sitio**.

Dato clave para decidir: **los backups ya van cifrados con age** (clave privada custodiada fuera
del homelab). Un destino externo solo ve *blobs* cifrados ilegibles — no hay dato personal ni de
salud expuesto. Esto es lo que permite plantear un destino en la nube sin romper la regla de
"ningún dato personal/de salud fuera del homelab"; lo que sí tocaría es el principio de ADR-0001
("nada en la nube salvo GitHub"), que es una decisión de Antonio.

## Opciones

1. **Disco externo cifrado, rotado offline (2.º soporte, barato e inmediato).**
   Copiar periódicamente los `.age` a un disco USB/externo que se **desconecta** y se guarda
   aparte. Cubre la "2" (segundo soporte) y, si se guarda en otra ubicación, también la "1"
   (off-site). 100 % auto-alojado, sin coste recurrente. Contra: **manual** (alguien rota el disco)
   y el RPO off-site depende de esa disciplina.

2. **Segundo destino dentro del homelab** (NVMe del Proxmox, otro CT, un mini-disco en otra
   máquina). Añade un 2.º soporte de forma automática, pero **no es off-site real** (misma casa,
   misma corriente): no protege de incendio/robo/rayo. Poco valor frente al riesgo principal.

3. **Nodo remoto por Tailscale (off-site real, self-hosted) — recomendada.**
   Un equipo barato (Raspberry Pi + disco, o un mini-NAS) en **casa de un familiar**, unido a la
   tailnet ya existente ([[tailscale]]); el wrapper `run-backup.sh` empuja una 2.ª copia por
   `cat`/`rsync`-sobre-ssh a ese nodo. Off-site de verdad, **sigue siendo auto-alojado** (encaja
   con ADR-0001) y automatizable. Contra: hay que conseguir y montar el equipo (coste bajo,
   algo de tiempo); depende de que ese sitio tenga luz/red.

4. **Object storage cifrado en la nube** (Backblaze B2 / Storj / cualquier S3, vía `rclone` —
   doble cifrado posible con `rclone crypt` sobre los `.age`).
   Off-site real, barato (~pocos € al mes para este volumen), totalmente automatizable, sin montar
   hardware. Como el contenido ya va cifrado con age, el proveedor solo ve blobs. Contra: **rompe
   el principio de ADR-0001** (introduce un servicio gestionado en la nube) — requiere que Antonio
   acepte relajar ese principio **solo para backups cifrados**.

## Recomendación

Combinación en dos pasos:

- **Ya (2.º soporte):** opción 1 — un disco externo cifrado al que el wrapper copie los `.age`;
  resuelve de inmediato "todo en un solo volumen RAID0".
- **Off-site (1 fuera de sitio):** opción 3 (nodo remoto por Tailscale) por coherencia con el
  modelo auto-alojado. Si se prefiere **cero hardware y cero mantenimiento**, opción 4 (nube
  cifrada), asumiendo la relajación puntual de ADR-0001 que los blobs age hacen de bajo riesgo.

No se recomienda la opción 2 como única medida (no es off-site).

## Consecuencias

- Revisa ADR-0006: el destino deja de ser único; se añade una 2.ª copia (y una off-site) para
  cumplir 3-2-1. El transporte reutiliza el patrón ya montado (`run-backup.sh`, clave dedicada,
  retención).
- Si se elige la opción 4, **esta ADR matiza ADR-0001**: se permite un destino en la nube
  **exclusivamente para backups cifrados con age**, sin ningún dato en claro; cualquier otro uso de
  la nube sigue vetado.
- La **clave privada age** se vuelve aún más crítica (más copias que solo ella descifra): mantener
  su custodia fuera del homelab y con un 2.º resguardo (gestor de contraseñas), como ya se indicó.
- Hay que **probar la restauración también desde la copia off-site** (no solo desde el NAS) antes
  de darla por buena, y registrarlo en `docs/runbooks/restore.md`.
- Trabajo de implementación: ampliar `run-backup.sh` con el 2.º destino + retención, y (opción 3)
  provisionar el nodo remoto o (opción 4) configurar `rclone`. Se asignará a `devops`.

## Decisión tomada (2026-12-18)

Antonio elige la **opción 3: nodo remoto por Tailscale** como copia off-site. Se mantiene así el
principio de ADR-0001 (todo auto-alojado); se descarta la opción 4 (nube) por eso. La **opción 1**
(disco externo rotado) queda como mejora opcional de 2.º soporte, no decidida aquí.

Implementación (asignada a `devops`, **bloqueada por hardware**):

1. Conseguir y colocar un equipo barato (Raspberry Pi + disco, o mini-NAS) **en otra ubicación
   física** (p. ej. casa de un familiar) y unirlo a la tailnet existente ([[tailscale]]), con su
   ACL mínima (solo el puerto/host que necesita el backup).
2. Ampliar `infra/backup/run-backup.sh` con un **2.º destino** (el nodo remoto por su IP Tailscale),
   mismo transporte `cat`/`ssh`, con su propia retención.
3. **Probar la restauración desde la copia off-site** (no solo desde el NAS) y registrarla en
   `docs/runbooks/restore.md`.

Hasta tener ese equipo, el off-site no existe todavía: el backup sigue siendo solo al NAS.
