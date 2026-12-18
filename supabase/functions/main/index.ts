// =============================================================================
// Edge Function: main — Etapa 0 · Cimientos. Agente: db-backend.
//
// Enrutador (main-service) del edge-runtime de Supabase. El servicio `functions` del compose
// arranca con `--main-service /home/deno/functions`, que espera este `main/index.ts`: sin el,
// el runtime entra en bucle ("worker boot error: failed to read path").
//
// Patron estandar del edge-runtime: toma el primer segmento del path como nombre de funcion,
// levanta un user-worker aislado para esa carpeta (p. ej. `healthz/`) y le reenvia la peticion.
// NO toca la base de datos ni lee secretos aqui; cada funcion gestiona lo suyo. Las funciones
// de producto (Stripe, tiendas, Strava, APNs/FCM, webhooks) son ALCANCE DE ETAPA 1 (ADR-0008).
// =============================================================================

const FUNCTIONS_DIR = "/home/deno/functions";
const JSON_HEADERS = { "content-type": "application/json" } as const;

// Nombres reservados que no son funciones de usuario enrutables.
const RESERVED = new Set(["main", "_internal"]);

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);
  // El primer segmento no vacio del path es el nombre de la funcion.
  const serviceName = url.pathname.split("/").filter(Boolean)[0] ?? "";

  if (serviceName === "" || RESERVED.has(serviceName)) {
    return new Response(
      JSON.stringify({ error: "missing or invalid function name in request" }),
      { status: 400, headers: JSON_HEADERS },
    );
  }

  const servicePath = `${FUNCTIONS_DIR}/${serviceName}`;

  try {
    // Un user-worker aislado por funcion: limite de memoria y timeout acotados.
    // Las env vars del contenedor se propagan para que cada funcion lea su config/secretos.
    const worker = await EdgeRuntime.userWorkers.create({
      servicePath,
      memoryLimitMb: 150,
      workerTimeoutMs: 60_000,
      noModuleCache: false,
      importMapPath: null,
      envVars: Object.entries(Deno.env.toObject()),
    });
    return await worker.fetch(req);
  } catch (err) {
    // No filtramos detalles internos: mensaje generico (sin datos personales ni de salud).
    const message = err instanceof Error ? err.message : String(err);
    const status = message.includes("read") || message.includes("not found") ? 404 : 500;
    return new Response(
      JSON.stringify({ error: "function unavailable", function: serviceName }),
      { status, headers: JSON_HEADERS },
    );
  }
});

// Tipo minimo del global del edge-runtime (no esta en los tipos de Deno estandar).
declare global {
  // deno-lint-ignore no-var
  var EdgeRuntime: {
    userWorkers: {
      create(opts: {
        servicePath: string;
        memoryLimitMb?: number;
        workerTimeoutMs?: number;
        noModuleCache?: boolean;
        importMapPath?: string | null;
        envVars?: [string, string][];
      }): Promise<{ fetch(req: Request): Promise<Response> }>;
    };
  };
}
