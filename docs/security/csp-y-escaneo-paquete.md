# CSP, cabeceras de seguridad y escaneo de secretos del paquete compilado

> **Qué es esto.** Especificación accionable de `security-privacy` para dos pendientes de la
> puerta de seguridad de la Etapa 0 (ver `hardening.md` §4 y §5, que aquí se concretan):
> 1. CSP y cabeceras de seguridad de `apps/web` (Next.js 15), para que lo implemente **`web`**.
> 2. Escaneo de secretos del **paquete compilado** (web + APK), para que lo cablee **`devops`** en CI.
>
> Este documento **no implementa nada**: define valores exactos y pasos. La implementación vive
> en `apps/web/` (`web`) y en `.github/workflows/` + flujo de build de APK (`devops`); por eso al
> final hay sendas peticiones para `docs/requests/web.md` y `docs/requests/devops.md`.
>
> Referencias: ADR-0001 (auto-alojado), ADR-0002/0008 (solo `api` expuesto), ADR-0003 +
> ADR-0010 (observabilidad GlitchTip/Umami, **diferida**), ADR-0004 (dominio `*.argos.mrtony.net`
> tras Cloudflare + túnel), ADR-0007 (APK local), ADR-0009 (Turnstile como captcha).

---

## Parte 1 — CSP y cabeceras de seguridad para `apps/web`

### 1.1 Contexto de despliegue que condiciona la CSP

- La web (Next.js 15, App Router, Server Components, `output: "standalone"`) se sirve **detrás de
  Cloudflare + túnel** sobre `https://argos.mrtony.net` (y `https://staging.argos.mrtony.net`).
- Consume la API de Supabase **solo** a través de Kong en `https://api.argos.mrtony.net`:
  GoTrue (auth), PostgREST y Storage por HTTPS; **Realtime por WebSocket** en
  `wss://api.argos.mrtony.net`. No hay otros orígenes de datos permitidos.
- Captcha: **Cloudflare Turnstile** (ADR-0009). Su widget carga script y hace un iframe desde
  `https://challenges.cloudflare.com`; hay que permitirlo explícitamente en `script-src` y
  `frame-src`. Solo se incluye en las páginas que lo usan (login/registro/recuperación); ver §1.5.
- Observabilidad (GlitchTip para errores vía SDK Sentry-compatible, Umami para analítica):
  **diferida** (ADR-0010). Hoy **no** se incluyen sus orígenes. Cuando se activen, se añadirán a
  `connect-src` (y `script-src` para el `script.js` de Umami) vía variable de entorno; ver §1.6.
- Mapas/tiles, fuentes externas, CDNs de terceros: **no se usan** (shadcn/ui + Tailwind 4 locales,
  fuentes self-host). Todo lo que no esté en la lista de abajo se bloquea.

### 1.2 Estrategia de `script-src`: nonce por petición (no `unsafe-inline`)

Next.js 15 con App Router inyecta scripts de hidratación en línea. Para no usar
`'unsafe-inline'` (prohibido por `hardening.md` §4) la estrategia estricta es **nonce por
petición generado en el middleware**:

- `middleware.ts` genera un nonce aleatorio por petición (`crypto.randomUUID()` →
  base64, 128 bits mínimo), lo pasa en la cabecera de petición y lo escribe en la directiva
  `script-src 'nonce-<valor>'` de la CSP de **esa** respuesta.
- Next.js propaga automáticamente el nonce a sus `<script>` cuando la cabecera CSP de la
  respuesta contiene `'nonce-...'` (comportamiento documentado de Next para App Router). El
  Server Component raíz lee el nonce (de `headers()`) para cualquier `<Script>` propio.
- Con nonce **se añade** `'strict-dynamic'` a `script-src`: así los scripts cargados por un
  script con nonce quedan autorizados y los navegadores modernos ignoran la lista blanca de
  hosts para scripts (defensa robusta contra XSS). Para Turnstile, que se carga como `<script>`
  propio con nonce, `strict-dynamic` basta; aun así se lista `challenges.cloudflare.com` como
  respaldo para navegadores sin soporte de `strict-dynamic`.

Esto obliga a que la CSP sea **dinámica** (cambia el nonce por respuesta) ⇒ se aplica en
**middleware**, no solo en `next.config`. Ver §1.4.

### 1.3 Conjunto exacto de cabeceras y sus valores (producción)

Valores recomendados. `<API>` = `https://api.argos.mrtony.net`, `<API-WS>` =
`wss://api.argos.mrtony.net`, `'nonce-{N}'` = nonce de la petición (§1.2).

**`Content-Security-Policy`** (una sola línea; aquí partida por legibilidad):

```
default-src 'self';
script-src 'self' 'nonce-{N}' 'strict-dynamic' https://challenges.cloudflare.com;
style-src 'self' 'nonce-{N}';
img-src 'self' data: blob: https://api.argos.mrtony.net;
font-src 'self';
connect-src 'self' https://api.argos.mrtony.net wss://api.argos.mrtony.net;
frame-src https://challenges.cloudflare.com;
frame-ancestors 'none';
base-uri 'self';
form-action 'self';
object-src 'none';
upgrade-insecure-requests
```

Notas por directiva:

| Directiva | Valor | Por qué |
| --- | --- | --- |
| `default-src` | `'self'` | Base restrictiva; todo lo no declarado hereda de aquí. |
| `script-src` | `'self' 'nonce-{N}' 'strict-dynamic' https://challenges.cloudflare.com` | Sin `unsafe-inline`/`unsafe-eval`. Nonce por petición + `strict-dynamic`. Turnstile como respaldo. |
| `style-src` | `'self' 'nonce-{N}'` | Tailwind compila a CSS estático servido desde `'self'`. **Riesgo abierto:** si algún estilo en línea de Next/una librería no acepta nonce, habrá que medir con Report-Only y, como último recurso acotado, usar `'unsafe-inline'` **solo** en `style-src` (nunca en `script-src`). Decidir con datos del modo Report-Only (§1.5). |
| `img-src` | `'self' data: blob: https://api.argos.mrtony.net` | `data:`/`blob:` para avatares y previsualizaciones locales; imágenes de Storage vía API. |
| `font-src` | `'self'` | Fuentes self-host; sin Google Fonts. |
| `connect-src` | `'self' https://api.argos.mrtony.net wss://api.argos.mrtony.net` | fetch/XHR a PostgREST/GoTrue/Storage **y** WebSocket de Realtime. **Estricto.** Añadir GlitchTip/Umami aquí cuando se activen (§1.6). |
| `frame-src` | `https://challenges.cloudflare.com` | Solo el iframe del captcha. Si una página no usa captcha, puede ser `'none'` (§1.5). |
| `frame-ancestors` | `'none'` | La web no se embebe en ningún sitio (anti-clickjacking). Sustituye a `X-Frame-Options` en navegadores modernos. |
| `base-uri` | `'self'` | Evita secuestro de URLs base relativas. |
| `form-action` | `'self'` | Los formularios solo envían al propio origen. |
| `object-src` | `'none'` | Sin plugins/`<object>`/`<embed>`. |
| `upgrade-insecure-requests` | (sin valor) | Fuerza HTTPS en subrecursos; coherente con el túnel Cloudflare. |

**Resto de cabeceras:**

| Cabecera | Valor recomendado |
| --- | --- |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` (2 años). **Solo producción.** Confirmar con `devops` que todos los subdominios de `*.argos.mrtony.net` van por HTTPS antes de `includeSubDomains`/`preload`. |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `X-Frame-Options` | `DENY` (respaldo para navegadores viejos; `frame-ancestors` manda en los modernos) |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=(), interest-cohort=()` — se deniega todo por defecto. Cuando el panel use cámara (p. ej. escanear QR) o geolocalización, se abrirá **esa** feature a `(self)` en el contrato de la épica correspondiente. |
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `Cross-Origin-Resource-Policy` | `same-origin` |
| `X-DNS-Prefetch-Control` | `off` |

Cookies de sesión (`@supabase/ssr`): `HttpOnly`, `Secure`, `SameSite=Lax` (necesita Lax, no
Strict, para que el retorno del flujo OAuth/mágico conserve la sesión). Esto lo fija el
adaptador SSR; `web` verifica que en producción salen con `Secure`.

### 1.4 Dónde aplicarlas en Next.js

Hay dos sitios y **se usan ambos** por motivos distintos:

1. **`middleware.ts` (raíz de `apps/web`) — CSP y cabeceras que dependen del nonce.**
   Como el nonce cambia por petición, la CSP **debe** construirse aquí. El middleware:
   genera el nonce, lo inyecta en la cabecera de petición (`x-nonce`) para que los Server
   Components lo lean, y añade `Content-Security-Policy` a la respuesta. El `matcher` excluye
   estáticos (`/_next/static`, `/_next/image`, `favicon`, archivos públicos) para no pagar el
   coste del nonce en assets cacheados. **Importante:** el middleware de auth de `@supabase/ssr`
   ya existirá; la CSP se compone **en el mismo** middleware, cuidando de propagar las cookies
   que devuelve el cliente de Supabase.

2. **`headers()` en `next.config.mjs` — cabeceras estáticas que no dependen del nonce.**
   `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`,
   `X-Frame-Options`, `Permissions-Policy`, `Cross-Origin-*`, `X-DNS-Prefetch-Control`.
   Son iguales en todas las respuestas ⇒ van aquí, que es más barato y cubre también respuestas
   que no pasan por el matcher del middleware.

Regla práctica para `web`: **lo que lleve `{N}` va en middleware; lo demás en `next.config`.**
No duplicar la CSP en los dos sitios (la del middleware es la única fuente de la CSP).

> Nota de arquitectura: Cloudflare puede inyectar cabeceras en el borde, pero la CSP con nonce
> **tiene que** generarla la app (el nonce es por respuesta y debe casar con el HTML). Cloudflare
> no debe reescribir ni duplicar la CSP; si `devops` añade cabeceras en el borde, que sean solo
> las estáticas y sin solaparse. Dejar la CSP como responsabilidad única de la app evita cabeceras
> contradictorias (los navegadores aplican la intersección y una CSP duplicada rompe el nonce).

### 1.5 Qué es estricto y qué se relaja en desarrollo

**Estricto siempre (prod y dev):** `connect-src` limitado a `'self'` + API + WS; `object-src
'none'`; `base-uri 'self'`; `form-action 'self'`; `frame-ancestors 'none'`; nunca
`'unsafe-inline'`/`'unsafe-eval'` en `script-src`.

**Relajado en desarrollo (`NODE_ENV !== 'production'`), condicionado por entorno en el código:**

- **`script-src`**: Next en dev usa eval para HMR/React Refresh ⇒ en dev se añade
  `'unsafe-eval'` (y `'unsafe-inline'` si hace falta para el runtime de dev). En prod, **jamás**.
- **`connect-src`**: en dev añadir el WebSocket de HMR (`ws://localhost:*` y el host de dev).
- **`Strict-Transport-Security`**: **no** se emite en dev (localhost va por HTTP).
- **Turnstile** (`script-src`/`frame-src` con `challenges.cloudflare.com`): solo necesario en
  las páginas de auth. En el resto de páginas `frame-src 'none'`. `web` puede usar una CSP base
  + una ampliación por ruta, o mantener `challenges.cloudflare.com` global por simplicidad (coste
  de seguridad bajo porque es un host concreto). Recomendado: ampliación por ruta.

**Puesta en marcha progresiva (obligatoria):** desplegar primero la CSP en
`Content-Security-Policy-Report-Only` durante al menos un ciclo de QA sobre staging, revisar
violaciones (consola del navegador; endpoint de report opcional más adelante), ajustar
`style-src`/estilos en línea, y **solo entonces** pasar a `Content-Security-Policy` en bloqueo.
Esto evita romper la web por un estilo en línea no previsto.

### 1.6 Cuando se active la observabilidad (ADR-0010, diferida)

Al activar GlitchTip/Umami, **no** tocar código con hosts fijos: `web` leerá los orígenes de
variables de entorno **públicas** ya previstas (p. ej. `NEXT_PUBLIC_GLITCHTIP_DSN`,
`NEXT_PUBLIC_UMAMI_URL`) y las añadirá a la CSP así:

- `connect-src`: + origen de GlitchTip (ingesta de errores) y + origen de Umami (envío de
  eventos).
- `script-src`: + origen de Umami (su `script.js`), que al cargarse con nonce + `strict-dynamic`
  queda autorizado; si no, listar el host.

Mientras sigan diferidos, **no** aparecen en la CSP. Esta sección es el recordatorio para no
olvidarlo en la Etapa 1.

---

## Parte 2 — Escaneo de secretos del paquete COMPILADO

### 2.1 Motivo (por qué no basta gitleaks sobre el fuente)

Hoy el job `secrets-scan` de `.github/workflows/ci.yml` corre **gitleaks sobre el repositorio
(git/fuente)**. Eso detecta secretos commiteados, pero **no** detecta secretos que acaban en el
**artefacto que se distribuye**: variables `NEXT_PUBLIC_*`/`EXPO_PUBLIC_*` mal usadas, claves
inyectadas en build, `.env` arrastrados a la imagen, valores incrustados por una dependencia o
por un error de configuración de bundler. El paquete compilado es lo que llega al navegador del
usuario (bundles JS de `apps/web`) y al dispositivo (APK de `apps/mobile`); **ahí** es donde una
`service_role`, un `JWT_SECRET` o la *secret key* de Turnstile causarían una fuga real
(`hardening.md` §5, regla «secretos solo en el servidor»). Por eso hace falta un escaneo
**adicional**, del artefacto, después del build.

### 2.2 Qué se construye y sobre qué artefactos se escanea

| App | Build | Artefactos a escanear |
| --- | --- | --- |
| `apps/web` | `pnpm build` (ya existe en el job `quality`), `output: "standalone"` | `apps/web/.next/` **completo**, con énfasis en `.next/static/` (bundles JS/CSS servidos al cliente) y `.next/standalone/` (lo que va a la imagen Docker). El cliente solo recibe `.next/static/**`; es la zona crítica, pero se escanea todo el `.next/`. |
| `apps/mobile` | `expo prebuild` + Gradle / `eas build --local` (APK; ADR-0007, build **local**) | El `.apk` resultante (es un ZIP: contiene `classes*.dex`, `assets/` con el bundle JS de RN/Hermes, `res/`, `AndroidManifest.xml`). Escaneo del fichero/descomprimido. |

### 2.3 Herramienta: gitleaks en modo filesystem (`--no-git`)

- Usar **gitleaks** con `detect --no-git --source <ruta>` (modo filesystem): escanea ficheros
  tal cual, sin historial git. Misma herramienta que el gate de fuente ⇒ mismas reglas, un solo
  tooling que mantener. (trufflehog `filesystem` es alternativa válida; se elige gitleaks por
  coherencia con el job existente.)
- **Reglas:** reutilizar la config de gitleaks del repo y **añadir reglas propias de allowlist/
  denylist** para los patrones de Argos, porque los bundles contienen mucho texto y JS minificado:
  - **Denylist (debe fallar si aparece):** `service_role` JWT de Supabase (JWT con
    `"role":"service_role"`), `JWT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, contraseña de Postgres,
    secretos de webhook (p. ej. `whsec_`), **Turnstile *secret key*** (`0x...` del lado servidor),
    claves privadas PEM (`-----BEGIN ... PRIVATE KEY-----`), tokens de proveedor (GitHub `ghp_`,
    etc.).
  - **Allowlist (no debe fallar):** la **anon key** de Supabase y la **Turnstile *site key***
    son públicas **por diseño** y aparecerán en el bundle del cliente; hay que incluirlas en la
    allowlist por valor/patrón para evitar falsos positivos que bloqueen el pipeline sin motivo.
    Documentar en la config que están permitidas **a propósito**.
- Guardar la config del gate de paquete en un fichero propio (p. ej. `.gitleaks.package.toml`)
  para no mezclarla con la del gate de fuente. **Esa config la crea `devops`** siguiendo esta
  denylist/allowlist (está fuera de las carpetas de `security-privacy`); va como petición.

### 2.4 Cómo cablearlo en CI (lo hace `devops`)

**Web — nuevo job `package-scan-web` (o paso dentro de un job que ya tenga el build):**

1. Depende de `quality` (`needs: [quality]`) **o** reconstruye con `pnpm build`. Recomendado:
   que `quality` **suba `apps/web/.next/` como artifact** y `package-scan-web` lo descargue, para
   no construir dos veces.
2. Ejecuta gitleaks en filesystem sobre `apps/web/.next` con `.gitleaks.package.toml`.
3. **Falla el pipeline** (exit code ≠ 0) si gitleaks encuentra algo. Sin `continue-on-error`.
4. Build **sin** secretos reales: el build de CI debe usar valores *placeholder* para las
   variables `NEXT_PUBLIC_*` (nunca inyectar en CI una `service_role` ni secretos reales), de modo
   que el gate valide el **comportamiento del empaquetado**, no filtre un secreto por el propio CI.

**APK — gate en el flujo de build local (no en CI de GitHub):**

Como el APK se construye **en local** (ADR-0007), el CI de GitHub Actions no lo produce. El
escaneo del APK se cablea en el **flujo/`script` de build local de APK** que mantiene `devops`:

1. Tras generar el `.apk`, el script lo descomprime en un directorio temporal
   (`unzip app.apk -d <tmp>`) y ejecuta gitleaks en filesystem sobre `<tmp>` con
   `.gitleaks.package.toml`.
2. Si encuentra secretos, el script **aborta** con error antes de permitir instalar/distribuir el
   APK (bloqueo equivalente a «falla el pipeline»).
3. Dejar documentado en el runbook de build local de APK que **este paso es obligatorio** antes
   de sideload/TestFlight interno. Si en el futuro el APK se construye en CI, moverlo a un job
   `package-scan-apk` con la misma lógica.

**Orden en el pipeline (resumen):** `secrets-scan` (fuente, ya existe) → `quality` (build) →
`package-scan-web` (nuevo, tras build, bloqueante). El `package-scan-apk` corre en el build local.

### 2.5 Definición de hecho de la Parte 2

- [ ] Existe job `package-scan-web` que corre gitleaks filesystem sobre `.next/` tras el build y
      **falla** el pipeline si hay secretos.
- [ ] El flujo de build local de APK escanea el `.apk` descomprimido y aborta si hay secretos.
- [ ] `.gitleaks.package.toml` con denylist (service_role, JWT_SECRET, Turnstile secret, PEM,
      webhook secrets, tokens de proveedor) y allowlist (anon key y Turnstile site key).
- [ ] Prueba de que el gate **detecta** (caso de error): un build de prueba con un secreto
      falso incrustado hace fallar el job; sin él, pasa. (Verificación de `devops` en su PR.)

---

## Peticiones a otros agentes

> `security-privacy` solo escribe en `docs/security/` y `supabase/tests/security/`. Lo de abajo
> va como petición formal cuando el director lo traslade a `docs/requests/web.md` y
> `docs/requests/devops.md`.

**Para `web` (`docs/requests/web.md`):** implementar §1 — nonce en `middleware.ts`, CSP dinámica
en el middleware, cabeceras estáticas en `next.config.mjs` (`headers()`), relajación por entorno
(§1.5), despliegue inicial en `Content-Security-Policy-Report-Only` sobre staging antes de
bloquear, y ampliación de `connect-src`/`script-src` por variable de entorno cuando entre la
observabilidad (§1.6). Textos: no aplica (sin UI nueva).

**Para `devops` (`docs/requests/devops.md`):** implementar §2 — nuevo job `package-scan-web` tras
el build (bloqueante), config `.gitleaks.package.toml` (denylist/allowlist de §2.3), paso de
escaneo del APK en el flujo de build local (§2.4), y confirmar `includeSubDomains`/`preload` del
HSTS (§1.3). Opcional pero recomendado: que `quality` suba `.next/` como artifact para no
reconstruir.

## Qué queda para staging / Etapa 1

- Verificación real de cabeceras y CSP con **OWASP ZAP** sobre la web desplegada (puerta de la
  Etapa 1; ya anotado en `hardening.md` §9). Este documento da los valores objetivo contra los
  que ZAP comparará.
- Añadir GlitchTip/Umami a la CSP al activar observabilidad (ADR-0010).
- Endpoint de recogida de informes CSP (`report-to`) si se quiere telemetría de violaciones (sin
  datos personales; opcional).
