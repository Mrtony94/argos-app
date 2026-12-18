-- =============================================================================
-- 06 · Sin salto de lista de espera
-- Amenaza T-02. Matriz §3.1 (bookings). Reservar solo por RPC transaccional.
--
-- Determinista: el cliente no puede INSERT/UPDATE directo sobre bookings; solo puede llamar
-- a las RPC `api.book_class`/`api.cancel_booking`/`api.accept_offer`, que deciden estado y
-- posicion en el servidor con SELECT ... FOR UPDATE.
-- La prueba de carga (50 reservas simultaneas = exactamente 1 booked) la aporta db-backend.
--
-- Tolerante: se omite hasta que exista app.bookings.
-- =============================================================================
\set ON_ERROR_STOP on

SELECT (to_regclass('app.bookings') IS NOT NULL) AS ready \gset

\if :ready
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(3);

SELECT ok(NOT has_table_privilege('authenticated', 'app.bookings', 'INSERT'),
          'authenticated no puede INSERT directo en app.bookings (solo via RPC book_class)');
SELECT ok(NOT has_table_privilege('authenticated', 'app.bookings', 'UPDATE'),
          'authenticated no puede UPDATE directo en app.bookings (no manipula status/position)');

-- Debe existir la RPC de reserva como unica via de escritura.
SELECT ok(
  to_regprocedure('api.book_class(bigint, uuid)') IS NOT NULL
  OR to_regprocedure('api.book_class(uuid, uuid)') IS NOT NULL
  OR EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
             WHERE n.nspname = 'api' AND p.proname = 'book_class'),
  'existe la RPC api.book_class (unica via de reserva; decide booked/waitlist en servidor)'
);

SELECT * FROM finish();
ROLLBACK;
\else
\echo 'SKIP 06_waitlist_bypass: app.bookings aun no existe (Etapa 0).'
\endif
