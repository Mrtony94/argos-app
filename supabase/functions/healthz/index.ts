// =============================================================================
// Edge Function: healthz — Etapa 0 · Cimientos. Agente: db-backend.
//
// Sonda de salud minima para el servicio `functions` del compose (--main-service) y para
// Uptime Kuma (ADR-0003). NO toca la base de datos ni lee secretos. Las Edge Functions de
// producto (Stripe, tiendas, Strava, APNs/FCM, webhooks) son ALCANCE DE ETAPA 1 (ADR-0008):
// solo servicios externos y webhooks, leyendo secretos de entorno/Vault y escribiendo con
// service_role.
// =============================================================================
Deno.serve(() => {
  return new Response(
    JSON.stringify({ status: "ok", service: "argos-edge", stage: "etapa0" }),
    { headers: { "content-type": "application/json" }, status: 200 },
  );
});
