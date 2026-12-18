import { describe, expect, it } from "vitest";
import {
  API_ORIGIN,
  API_WS_ORIGIN,
  TURNSTILE_ORIGIN,
  buildContentSecurityPolicy,
  generateNonce,
} from "./csp.js";

/** Parte la CSP en un mapa directiva -> tokens para asertar sin depender del orden. */
function parse(csp: string): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  for (const part of csp.split(";")) {
    const tokens = part.trim().split(/\s+/).filter(Boolean);
    const [name, ...rest] = tokens;
    if (!name) continue;
    map[name] = rest;
  }
  return map;
}

describe("generateNonce", () => {
  it("genera un nonce base64 de al menos 128 bits", () => {
    const nonce = generateNonce();
    // 16 bytes en base64 = 24 caracteres (con padding "==").
    const decoded = Buffer.from(nonce, "base64");
    expect(decoded.length).toBeGreaterThanOrEqual(16);
  });

  it("genera un nonce distinto cada vez", () => {
    const a = generateNonce();
    const b = generateNonce();
    expect(a).not.toBe(b);
  });
});

describe("buildContentSecurityPolicy (produccion)", () => {
  const nonce = "TEST_NONCE_123";
  const csp = buildContentSecurityPolicy({ nonce, isProduction: true });
  const d = parse(csp);

  it("base restrictiva default-src 'self'", () => {
    expect(d["default-src"]).toEqual(["'self'"]);
  });

  it("script-src con nonce, strict-dynamic y Turnstile; sin unsafe-*", () => {
    expect(d["script-src"]).toContain("'self'");
    expect(d["script-src"]).toContain(`'nonce-${nonce}'`);
    expect(d["script-src"]).toContain("'strict-dynamic'");
    expect(d["script-src"]).toContain(TURNSTILE_ORIGIN);
    expect(d["script-src"]).not.toContain("'unsafe-inline'");
    expect(d["script-src"]).not.toContain("'unsafe-eval'");
  });

  it("style-src con self y nonce", () => {
    expect(d["style-src"]).toEqual(["'self'", `'nonce-${nonce}'`]);
  });

  it("img-src permite self, data:, blob: y la API", () => {
    expect(d["img-src"]).toEqual(["'self'", "data:", "blob:", API_ORIGIN]);
  });

  it("font-src solo self (fuentes self-host)", () => {
    expect(d["font-src"]).toEqual(["'self'"]);
  });

  it("connect-src estricto: self + API + WS", () => {
    expect(d["connect-src"]).toEqual(["'self'", API_ORIGIN, API_WS_ORIGIN]);
  });

  it("frame-src solo Turnstile y frame-ancestors 'none'", () => {
    expect(d["frame-src"]).toEqual([TURNSTILE_ORIGIN]);
    expect(d["frame-ancestors"]).toEqual(["'none'"]);
  });

  it("base-uri, form-action y object-src bloqueados", () => {
    expect(d["base-uri"]).toEqual(["'self'"]);
    expect(d["form-action"]).toEqual(["'self'"]);
    expect(d["object-src"]).toEqual(["'none'"]);
  });

  it("incluye upgrade-insecure-requests en produccion", () => {
    expect(csp).toContain("upgrade-insecure-requests");
  });
});

describe("buildContentSecurityPolicy (desarrollo, §1.5)", () => {
  const nonce = "DEV_NONCE";
  const csp = buildContentSecurityPolicy({
    nonce,
    isProduction: false,
    devHost: "localhost:3000",
  });
  const d = parse(csp);

  it("script-src anade unsafe-eval y unsafe-inline para HMR", () => {
    expect(d["script-src"]).toContain("'unsafe-eval'");
    expect(d["script-src"]).toContain("'unsafe-inline'");
  });

  it("connect-src anade el WebSocket de HMR", () => {
    expect(d["connect-src"]).toContain("ws://localhost:*");
    expect(d["connect-src"]).toContain("ws://localhost:3000");
  });

  it("NO incluye upgrade-insecure-requests en dev", () => {
    expect(csp).not.toContain("upgrade-insecure-requests");
  });
});

describe("buildContentSecurityPolicy (observabilidad diferida, §1.6)", () => {
  it("sin extras, no aparecen origenes de observabilidad", () => {
    const csp = buildContentSecurityPolicy({ nonce: "N", isProduction: true });
    expect(csp).not.toContain("glitchtip");
    expect(csp).not.toContain("umami");
  });

  it("acepta extras en connect-src y script-src cuando se activen", () => {
    const csp = buildContentSecurityPolicy({
      nonce: "N",
      isProduction: true,
      extraConnectSrc: ["https://glitchtip.example", "https://umami.example"],
      extraScriptSrc: ["https://umami.example"],
    });
    const d = parse(csp);
    expect(d["connect-src"]).toContain("https://glitchtip.example");
    expect(d["connect-src"]).toContain("https://umami.example");
    expect(d["script-src"]).toContain("https://umami.example");
  });
});
