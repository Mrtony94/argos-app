# Runbook — Firewall perimetral geo-España (Cloudflare) para Argos

Objetivo: que los hosts de Argos solo sean accesibles desde **España** a nivel de borde
(Cloudflare), antes de que la petición llegue al homelab. Complementa (no sustituye) al
Cloudflare Access geo-ES que ya tienes sobre `*.mrtony.net`.

> **Estado: HECHO (2026-12-18).** Regla WAF **"Argos geo-ES (argos + api.argos)"** creada y
> activa en la zona `mrtony.net` (ruleset custom `http_request_firewall_custom`,
> `dd3d6ad19979441d8a9d638fc130d4ae`). Expresión:
> `(http.host in {"argos.mrtony.net" "api.argos.mrtony.net"}) and (ip.src.country ne "ES")` →
> `Block`. Sin excepción de IP (la IP de casa es española → ya entra por geo). No se tocó la
> regla previa "Pais". Token (de cuenta, acotado a la zona) usado solo en memoria y su fichero
> borrado tras usarlo. La regla no filtra nada hasta que los hosts existan en DNS tras el
> despliegue. Secciones 3–5 quedan como referencia de cómo se hizo / cómo rehacerlo.

## 1. Qué es "geo-España"

Cloudflare conoce el **país** de cada visitante por su IP (`ip.src.country`, código ISO:
`ES` para España). Una regla de WAF puede **bloquear todo lo que no venga de España**. En la
práctica: una **regla personalizada (WAF custom rule)** en la zona `mrtony.net`, acotada a los
hosts de Argos, con:

- **Expresión:** `(http.host in {"argos.mrtony.net" "api.argos.mrtony.net"}) and (ip.src.country ne "ES")`
- **Acción:** `Block` (devuelve 403 a quien no esté en España).

### Advertencias importantes
- **Te bloquea a ti** si te conectas desde fuera de España: viajes, **datos móviles** que salen
  por una IP no-ES, o **VPN** con salida fuera de España.
- Se **solapa** con tu Cloudflare Access (geo-ES) sobre `*.mrtony.net`. El WAF filtra por país
  en el borde (más barato, antes de autenticar); Access añade identidad. Tener los dos es
  "cinturón y tirantes"; si prefieres, puedo hacer **solo** la capa WAF para Argos.
- La geolocalización por IP no es perfecta (≈99 % a nivel país, pero no 100 %).
- Mitigación recomendada: una **excepción por IP** para tu red/casa, o dejar Access como vía de
  entrada cuando viajes. Lo podemos añadir a la regla (`... and ip.src ne TU_IP`).

## 2. Lo que decides tú (Antonio)

1. **Hosts** que cubre la regla. Propuesta: `argos.mrtony.net` y `api.argos.mrtony.net`.
   (Hoy no sirven nada aún; la regla queda preconfigurada, es inofensiva.)
2. **Acción:** `Block` (recomendada) o `Managed Challenge` (reto en vez de bloqueo directo).
3. **¿Excepción para tu IP?** Si quieres entrar siempre desde casa aunque falle la geo.

## 3. Tutorial — crear el token de Cloudflare (lo haces tú, 2 min)

1. Entra en el panel de Cloudflare → arriba a la derecha, tu perfil → **My Profile** →
   **API Tokens** → **Create Token** → **Create Custom Token**.
2. **Permissions** (añade estas filas):
   - `Zone` · `Zone` · **Read**
   - `Zone` · `Firewall Services` · **Edit**
   - `Zone` · `WAF` · **Edit**  *(si aparece; cubre las "custom rules" nuevas)*
3. **Zone Resources:** `Include` → `Specific zone` → **mrtony.net** (solo esa zona).
4. (Opcional recomendado) **TTL:** ponle caducidad corta (p. ej. 1 día) y/o restringe por IP.
5. **Continue to summary** → **Create Token** → copia el token (se muestra una sola vez).

> Es un token **acotado** (solo esa zona, solo firewall/WAF). Aun así, trátalo como secreto y
> **recíclalo o bórralo** cuando acabemos.

## 4. Cómo me lo pasas (NUNCA por el chat ni en el repo)

**Opción recomendada — fichero fuera del repo:**
1. Crea un fichero **fuera** de `C:\Users\Tony\Documents\Argos` (para que no entre nunca en git),
   por ejemplo `C:\Users\Tony\argos-cf-token.txt`.
2. Pega **solo el token** dentro y guárdalo.
3. Dime "listo"; yo lo leo con mis herramientas, lo uso solo en memoria para llamar a la API de
   Cloudflare, y **borro el fichero** al terminar (o lo borras tú).

No lo escribo en ningún sitio del proyecto ni lo repito en el chat.

## 5. Qué haré yo con el token

1. Resolver el **Zone ID** de `mrtony.net` (no es secreto).
2. Crear/actualizar la **regla WAF personalizada** con la expresión y acción acordadas, acotada a
   los hosts de Argos.
3. **Verificarla**: comprobar que la regla existe y su expresión; y una prueba de que una IP
   no-ES recibe 403 (sin tocar el resto de tu tráfico de `mrtony.net`).
4. Dejarlo documentado aquí (sin el token).

### Rollback
Deshacer es inmediato: borrar esa regla WAF desde el panel (Security → WAF → Custom rules) o
decírmelo y la quito por API. No afecta a DNS, túnel ni a otras reglas.

## 6. Para el despliegue (más adelante, cuando digas)

Independiente del firewall. Cuando pasemos al despliegue en Proxmox necesitaré, de forma
análoga (tokens por fichero fuera del repo, nunca por el chat):
- **Token de API de Proxmox** (el de `webpanel`) + nodo y almacenamiento donde crear la VM.
- Confirmar specs de la VM (8 GB ya decidido) y plan de red/IP.
- Dónde generar los **secretos** del stack (nunca en el repo): un `.env` en la VM / Vault.
- Ruta del **NAS** para las copias de seguridad.
Pero eso es la siguiente fase; primero el firewall.
