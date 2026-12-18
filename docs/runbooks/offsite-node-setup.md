# Runbook — Nodo remoto off-site para backups de Argos (ADR-0011)

> Objetivo: una **2.ª copia de los backups cifrados** en un equipo **en otra ubicación física**
> (casa de un familiar), unido a la **tailnet** existente. Cierra la regla **3-2-1** que hoy no se
> cumple (el NAS es el único destino, en RAID0). Los backups ya van cifrados con **age**, así que
> el nodo remoto solo guarda *blobs* ilegibles.

## 1. Hardware a conseguir

Cualquiera de estas tres vías vale; elige por coste/comodidad:

| Vía | Equipo | Coste aprox. | Notas |
|-----|--------|--------------|-------|
| **A (recomendada)** | Raspberry Pi 5 (4 GB) + fuente oficial + caja con disipador | ~90–110 € | Bajo consumo, silencioso, sobra para esto |
| **B (más barata)** | Reutilizar un equipo viejo (portátil, mini-PC, thin client) | 0 € | Si tienes algo parado en casa de un familiar |
| **C** | Mini-NAS de 1 bahía o Pi 4 (2 GB) | ~60–90 € | Equivalente; Pi 4 también sirve |

Añade en todos los casos:

- **Disco para los backups:** SSD USB de **1 TB** (~60–70 €) — muy holgado; con datos reales y 30
  días de retención el volumen es pequeño, pero da margen. Evita pendrives baratos (poca resistencia).
- **Arranque (solo Pi):** microSD 32 GB (~8 €), o arrancar el propio SSD USB.
- **Sitio:** enchufe + internet en casa del familiar. Consumo de un Pi: ~3–5 W.

Presupuesto típico vía A con disco: **~150–180 €**; vía B: casi solo el disco.

## 2. Preparar el sistema operativo (si es Raspberry Pi)

1. Grabar **Raspberry Pi OS Lite (64-bit)** con Raspberry Pi Imager. En el imager, en ajustes:
   fija **hostname** `argos-offsite`, activa **SSH** (por clave), crea tu usuario y pon tu Wi-Fi o
   deja Ethernet.
2. Primer arranque, y desde tu red:
   ```bash
   sudo apt update && sudo apt full-upgrade -y
   sudo apt install -y age        # por si algún día quieres verificar/descifrar localmente
   ```
3. Montar el SSD USB con una carpeta para los backups:
   ```bash
   sudo mkfs.ext4 -L argos-backup /dev/sda1        # OJO: /dev/sdX correcto, borra el disco
   sudo mkdir -p /mnt/argos-backup
   echo 'LABEL=argos-backup /mnt/argos-backup ext4 defaults,nofail 0 2' | sudo tee -a /etc/fstab
   sudo mount -a
   sudo mkdir -p /mnt/argos-backup/argos && sudo chown $USER /mnt/argos-backup/argos
   ```
   *(Opcional, defensa en profundidad: cifrar el disco con LUKS. No es imprescindible porque los
   `.age` ya van cifrados.)*

## 3. Unir el nodo a la tailnet

Tailnet: **chocolate-huchen.ts.net** (ver nota [[tailscale]]).

1. Instalar y autenticar:
   ```bash
   curl -fsSL https://tailscale.com/install.sh | sh
   sudo tailscale up --ssh=false --hostname=argos-offsite
   ```
   (sigue el enlace de login que imprime; lo autorizas tú en la consola de Tailscale).
2. En la **consola de Tailscale** (lo haces tú, es admin):
   - Etiqueta el nodo, p. ej. `tag:backup`, y **desactiva la expiración de clave** (es un servidor).
   - **ACL mínima**: permitir **solo** que CT108 (la IP/también etiqueta del contenedor Argos,
     `192.168.0.150` / su nodo en la tailnet) alcance **el puerto 22** de `tag:backup`. Nada más.
     Anótalo junto al resto de reglas endurecidas que ya tienes.
3. Apunta su **IP de Tailscale** (100.x.y.z) o su nombre MagicDNS `argos-offsite`; es lo que usará
   el backup.

## 4. Autorizar el backup (clave de CT108)

En el nodo remoto, autoriza la clave pública de backup que ya usa CT108 (`/root/.ssh/argos_nas.pub`,
la misma que va al NAS) o genera una dedicada. Idealmente, **restríngela** a la IP Tailscale de
CT108 y a solo escribir:

```bash
mkdir -p ~/.ssh && chmod 700 ~/.ssh
# pega la pública de CT108 (from="<IP-tailscale-de-CT108>" ssh-ed25519 AAAA... argos-backup-ct108)
nano ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys
```

## 5. Enlazar con el backup (lo hace `devops`)

Con el nodo en marcha, `devops` amplía `infra/backup/run-backup.sh` para enviar **el mismo stamp**
a un **2.º destino** (el nodo remoto por su IP/nombre Tailscale), con el mismo transporte
`cat`-sobre-ssh y su **propia retención**. El flujo queda: BD → dump cifrado local → **NAS** +
**nodo off-site**.

## 6. Verificación (criterio de cierre 3-2-1)

- [ ] El backup nocturno deja los `.age` en el nodo remoto (comprobar tras la primera noche).
- [ ] **Restauración probada DESDE el nodo off-site** (no solo desde el NAS): traer la copia,
      descifrar con la clave privada age, `pg_restore` en BD limpia y pasar la **puerta RLS**.
- [ ] Registrar la prueba en `docs/runbooks/restore.md` (fecha, RTO, RPO).

## Notas

- La **clave privada age** (`C:\Users\Tony\.ssh\argos-age.key`) descifra **todas** las copias,
  NAS y off-site: custódiala fuera del homelab y con un 2.º resguardo. Sin ella no hay restauración.
- El nodo off-site guarda solo blobs cifrados: aunque alguien accediera al disco, no hay dato
  personal ni de salud legible.
- Mientras no exista este nodo, el backup es **solo al NAS** (punto único de fallo).
