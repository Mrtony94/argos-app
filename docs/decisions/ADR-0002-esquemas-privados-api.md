# ADR-0002: Esquemas privados + solo `api` expuesto

- Estado: Aceptada
- Fecha: 2026-12-18
- Decididor: Tony (propietario del proyecto)

## Contexto

El spec plantea dos modelos posibles para la base de datos: (a) todo en `public` con RLS,
o (b) esquemas privados de dominio (`app`, `health`, `billing`, `community`, `private`)
donde **solo** un esquema `api` queda expuesto por PostgREST. Se pidió elegir el más seguro.

## Decisión

Se adopta el modelo **(b), el más seguro**: las tablas viven en esquemas privados no
expuestos; la superficie pública es únicamente el esquema `api` (vistas y funciones
`security definer` controladas). RLS activado en todas las tablas. Ningún secreto en el
código ni en el repositorio.

## Consecuencias

- `db-backend` crea en la Etapa 0 la migración base con esos esquemas y el `api` mínimo.
- La CI debe bloquear: tablas sin RLS y secretos en el código o en el paquete.
- Mayor disciplina: todo acceso del cliente pasa por `api`, nunca por las tablas directas.

## Alternativas consideradas

- **`public` + RLS:** más simple pero mayor superficie de ataque; descartado.
