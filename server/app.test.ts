import { describe, expect, it } from "vitest";
import { buildApp } from "./app";
import type { ServerConfig } from "./config";
import { OdooUnavailableError, type OdooCartPayload, type OdooGateway } from "./odoo/client";
import { testCatalog, makeState } from "../src/core/__tests__/fixtures";

const config: ServerConfig = {
  port: 3000,
  odooInternalUrl: "http://odoo:8069",
  odooAddonToken: "test-token",
  allowedOrigins: ["http://localhost:8080"],
  catalogCacheTtlMs: 0,
  requestTimeoutMs: 1000,
};

function fakeOdoo(overrides: Partial<OdooGateway> = {}): OdooGateway & { calls: OdooCartPayload[] } {
  const calls: OdooCartPayload[] = [];
  return {
    calls,
    getCatalog: async () => testCatalog,
    addToCart: async (payload) => {
      calls.push(payload);
      return { cartUrl: "/shop/cart", orderId: 7, orderName: "S00007", lineId: 11, configurationId: 3 };
    },
    ...overrides,
  };
}

const key = "12345678-1234-1234-1234-123456789012";

describe("BFF", () => {
  it("sirve el catálogo validado", async () => {
    const app = buildApp({ config, odoo: fakeOdoo() });
    const res = await app.request("/api/v1/catalog");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.version).toBe("test-1");
    expect(body.materials).toHaveLength(2);
    expect(body.materials[0].typeLabel).toBe("Melamina");
    expect(body.materials[0].hasTexture).toBe(false);
    expect(body.materials[0].boardWidthMm).toBe(2400);
    expect(body.materials[1].boardWidthMm).toBe(1220);
    expect(body.materials[1].boardHeightMm).toBe(2440);
    expect(body.edgeBands).toHaveLength(2);
    expect(body.edgeBands[0].pricePerMeterCents).toBe(250);
  });

  it("rechaza add-to-cart sin Idempotency-Key", async () => {
    const app = buildApp({ config, odoo: fakeOdoo() });
    const res = await app.request("/api/v1/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ state: makeState() }),
    });
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe("MISSING_IDEMPOTENCY_KEY");
  });

  it("rechaza orígenes no permitidos", async () => {
    const app = buildApp({ config, odoo: fakeOdoo() });
    const res = await app.request("/api/v1/cart", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://evil.example",
        "Idempotency-Key": key,
      },
      body: JSON.stringify({ state: makeState() }),
    });
    expect(res.status).toBe(403);
    expect((await res.json()).error.code).toBe("ORIGIN_NOT_ALLOWED");
  });

  it("recalcula el precio en servidor y reenvía cookies y host a Odoo", async () => {
    const odoo = fakeOdoo();
    const app = buildApp({ config, odoo });
    const res = await app.request("http://localhost:8080/api/v1/cart", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:8080",
        "Idempotency-Key": key,
        Cookie: "session_id=abc123",
        Host: "localhost:8080",
      },
      body: JSON.stringify({ state: makeState() }),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.cartUrl).toBe("/shop/cart");
    expect(body.totals.totalCents).toBeGreaterThan(0);
    expect(odoo.calls).toHaveLength(1);
    expect(odoo.calls[0]?.configUuid).toBe(key);
    expect(odoo.calls[0]?.unitPriceCents).toBe(body.totals.totalCents);
  });

  it("no llama a Odoo si la configuración es inválida", async () => {
    const odoo = fakeOdoo();
    const app = buildApp({ config, odoo });
    const badState = makeState({ interior: { shelvesCount: 2, drawersCount: 2, drawerGapMm: 1 } });
    const res = await app.request("/api/v1/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": key },
      body: JSON.stringify({ state: badState }),
    });
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("INVALID_CONFIGURATION");
    expect(odoo.calls).toHaveLength(0);
  });

  it("devuelve 503 si Odoo no está disponible", async () => {
    const app = buildApp({
      config,
      odoo: fakeOdoo({
        getCatalog: async () => {
          throw new OdooUnavailableError("caído");
        },
      }),
    });
    const res = await app.request("/api/v1/catalog");
    expect(res.status).toBe(503);
    expect((await res.json()).error.code).toBe("ODOO_UNAVAILABLE");
  });
});
