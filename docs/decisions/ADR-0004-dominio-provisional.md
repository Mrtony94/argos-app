# ADR-0004: Dominio provisional `argos.mrtony.net`

- Estado: Aceptada
- Fecha: 2026-12-18
- Decididor: Tony (propietario del proyecto)

## Contexto

Argos no tiene aún un dominio propio comprado. El propietario ya posee `mrtony.net` con
DNS y túnel en Cloudflare.

## Decisión

Durante el desarrollo se usan subdominios de `mrtony.net`:

- Web: `argos.mrtony.net`
- API (PostgREST / Supabase): `api.argos.mrtony.net` (o la ruta que defina `devops`)

Cuando se compre un dominio propio se migrará (nueva ADR).

## Consecuencias

- La configuración de auth (URLs de redirección), CORS y certificados se hace contra
  `*.argos.mrtony.net`.
- La migración futura a dominio propio implicará actualizar esas URLs; se documentará.

## Alternativas consideradas

- **Comprar dominio ahora:** pospuesto por decisión del propietario.
