### 8. `payments` — Pagos

**Misión:** cobrar sin guardar datos de pago y sin perder un recibo. Solo empieza en la fase 4, con el alta fiscal hecha y la producción en la UE.

**Tres circuitos:**

| Circuito | Quién paga a quién | Pieza | Detalle |
| --- | --- | --- | --- |
| Plan del box | Box → Argos | Stripe Billing en la cuenta de Argos | Productos `box_starter` (49,99 €/mes) y `box_hyrox` (79 €/mes) y sus versiones anuales; 3 meses de prueba para los 10 primeros (cupón); Customer Portal para tarjeta y facturas |
| Cuotas de socios, tienda y servicios 1:1 | Socio → box | Stripe Connect con cuentas Express del box, cobros directos (el box es el comercio y el acreedor SEPA) | SEPA con SetupIntent y mandato; suscripciones en la cuenta conectada por tarifa; comisión de Argos opcional (`application_fee_percent`), por defecto 0 |
| Pro estético (atletas sin box) | Socio → Argos | StoreKit 2 y Google Play Billing | Comprobación en el servidor: App Store Server API y notificaciones V2; Google Play Developer API y notificaciones en tiempo real (Pub/Sub); tabla `billing.entitlements` como única fuente de verdad |

**Edge Functions:**

- **Webhooks:** `billing-stripe-webhook` (firma verificada; idempotencia por `event.id`), `billing-appstore-notify` y `billing-play-rtdn`.
- **Acciones:** `billing-connect-onboard` (enlace de alta de la cuenta del box), `billing-change-plan` (cambio de tarifa con prorrateo según `domain-core/billing-rules`) y `billing-update-iban` (nuevo SetupIntent y mandato; el antiguo se desactiva cuando el nuevo está confirmado).

**Reglas:**

- **Datos:** nunca se guarda el IBAN ni el número de tarjeta, solo `payment_method_id`, los 4 últimos dígitos y la entidad.
- **Recibos devueltos:** reintento automático a los 5 días, aviso al socio con un enlace para cambiar el IBAN y gastos repercutibles según el ajuste del box.
- **Facturas:** numeración por box y serie anual, con el NIF del box; PDF generado por Stripe.
- **Tiendas de apps:** las cuotas del box se cobran fuera porque son servicios que se consumen fuera de la app. Pro (2,99 €/mes o 19,99 €/año) es un extra digital: quita anuncios y desbloquea temas, iconos, marcos y skins. Pasa por las tiendas. Los socios de un box que paga Argos lo tienen incluido. La tabla billing.entitlements solo guarda ads\_free y cosmetics: ninguna función de entrenamiento se comprueba contra ella, porque todas son gratis.

**Hecho cuando:** en el modo de prueba de Stripe se completa un mes con altas, cambios de tarifa, un cambio de IBAN, una devolución con reintento, una congelación y una baja, y el informe cuadra al céntimo con `billing.*`.

Referencia completa: docs/spec/especificacion-tecnica.md
