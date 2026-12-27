import { describe, expect, it } from "vitest";
import { buildApp } from "./app";
import type { ServerConfig } from "./config";
import { OdooHttpError, OdooUnavailableError, type OdooCartPayload, type OdooGateway } from "./odoo/client";
import { testCatalog, testTheme, makeState } from "../src/core/__tests__/fixtures";
import { DEFAULT_THEME } from "../src/core";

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
    getTheme: async () => testTheme,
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
    expect(body.materials[0].boardSizes).toHaveLength(2);
    expect(body.materials[0].boardSizes[0]).toMatchObject({
      id: "mel-white-2400x3050",
      code: "mel-white-2400x3050",
      label: "Estándar",
      widthMm: 2400,
      heightMm: 3050,
      lot: "Habitual",
    });
    expect(body.materials[1].boardSizes.map((size: { widthMm: number }) => size.widthMm)).toEqual([
      1220, 2400,
    ]);
    expect(body.edgeBands).toHaveLength(2);
    expect(body.edgeBands[0]).not.toHaveProperty("pricePerMeterCents");
    expect(body.materials[0]).not.toHaveProperty("pricePerM2Cents");
    expect(body.hardware[0]).not.toHaveProperty("unitPriceCents");
    expect(body.pricing).not.toHaveProperty("marginPct");
    expect(body.pricing).not.toHaveProperty("edgeBandingPricePerMeterCents");
    expect(body.pricing.pricingVersion).toBe("test-pricing-1");
    expect(body.materialTypes).toHaveLength(2);
    expect(body.materialTypes[0]).toMatchObject({ id: "melamine", label: "Melamina" });
    expect(body.colors).toHaveLength(2);
    expect(body.colors[0]).toMatchObject({
      id: "white",
      label: "Blanco",
      colorHex: "#F2EFE8",
    });
    expect(body.archetypes.map((archetype: { id: string }) => archetype.id)).toEqual([
      "under_stairs_cabinet",
      "custom_bench",
    ]);
    expect(body.archetypes[0].geometry).toBe("sloped_cabinet");
    expect(body.archetypes[0].defaults.heightLeftCm).toBe(180);
    expect(body.archetypes[0].limits.maxWidthCm).toBe(400);
    expect(body.materials[0].colorId).toBe("white");
    expect(body.materials[0].colorLabel).toBe("Blanco");
  });

  it("propaga la imagen de referencia del arquetipo en el catálogo", async () => {
    const imageDataUrl =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z2b8AAAAASUVORK5CYII=";
    const catalogWithImage = {
      ...testCatalog,
      archetypes: [
        {
          ...testCatalog.archetypes[0]!,
          referenceImageDataUrl: imageDataUrl,
        },
      ],
    };
    const app = buildApp({
      config,
      odoo: fakeOdoo({ getCatalog: async () => catalogWithImage }),
    });
    const res = await app.request("/api/v1/catalog");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.archetypes[0]?.referenceImageDataUrl).toBe(imageDataUrl);
  });

  it("sirve catálogos antiguos con arquetipos, tipos y colores vacíos", async () => {
    const {
      materialTypes: _materialTypes,
      colors: _colors,
      archetypes: _archetypes,
      ...legacy
    } = testCatalog;
    const app = buildApp({
      config,
      odoo: fakeOdoo({ getCatalog: async () => legacy as typeof testCatalog }),
    });
    const res = await app.request("/api/v1/catalog");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.materialTypes).toEqual([]);
    expect(body.colors).toEqual([]);
    expect(body.archetypes).toEqual([]);
    expect(body.materials[0].colorId).toBe("white");
  });

  it("sirve el tema validado desde Odoo", async () => {
    const app = buildApp({ config, odoo: fakeOdoo() });
    const res = await app.request("/api/v1/theme");
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = await res.json();
    expect(body.version).toBe("test-theme-1");
    expect(body.colors.primary).toBe("#0F6B5C");
    expect(body.fonts.headings).toBe('"Fraunces", Georgia, serif');
  });

  it("usa el tema por defecto si Odoo no está disponible", async () => {
    const logs: string[] = [];
    const app = buildApp({
      config,
      odoo: fakeOdoo({
        getTheme: async () => {
          throw new OdooUnavailableError("Odoo caído");
        },
      }),
      logError: (message) => logs.push(message),
    });
    const res = await app.request("/api/v1/theme");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(DEFAULT_THEME);
    expect(logs).toHaveLength(1);
  });

  it("usa el tema por defecto si el payload de Odoo no pasa Zod", async () => {
    const logs: string[] = [];
    const app = buildApp({
      config,
      odoo: fakeOdoo({
        getTheme: async () => ({
          version: "roto",
          colors: { primary: "rojo" },
          fonts: { sans: "Inter; } body{display:none" },
        }),
      }),
      logError: (message) => logs.push(message),
    });
    const res = await app.request("/api/v1/theme");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(DEFAULT_THEME);
    expect(logs).toHaveLength(1);
  });

  it("cachea el tema durante el TTL configurado", async () => {
    let calls = 0;
    let current = 1000;
    const app = buildApp({
      config: { ...config, catalogCacheTtlMs: 5000 },
      now: () => current,
      odoo: fakeOdoo({
        getTheme: async () => {
          calls += 1;
          return { ...testTheme, version: `v${calls}` };
        },
      }),
    });
    expect((await (await app.request("/api/v1/theme")).json()).version).toBe("v1");
    expect((await (await app.request("/api/v1/theme")).json()).version).toBe("v1");
    expect(calls).toBe(1);
    current += 5001;
    expect((await (await app.request("/api/v1/theme")).json()).version).toBe("v2");
    expect(calls).toBe(2);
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
    expect(odoo.calls[0]?.manufacturingSnapshot.hash).toMatch(/^[0-9a-f]{64}$/);
    const snapshot = JSON.parse(odoo.calls[0]!.manufacturingSnapshot.json);
    expect(snapshot.schemaVersion).toBe("1.0.0");
    expect(snapshot.components.length).toBeGreaterThan(0);
    expect(snapshot.pieces.length).toBeGreaterThan(0);
    expect(snapshot.catalogVersion).toBe("test-1");
  });

  it("incluye el fee de fabricación configurable en el precio recalculado y el snapshot", async () => {
    const odoo = fakeOdoo();
    const feeCatalog = {
      ...testCatalog,
      materialTypes: [
        {
          id: "melamine",
          code: "melamine",
          label: "Melamina",
          operationDurationMinutes: 30,
          costPerHourCents: 1200,
        },
        {
          id: "textured_melamine",
          code: "textured_melamine",
          label: "Melamina texturizada",
        },
      ],
      pricing: {
        ...testCatalog.pricing,
        assemblyDurationMinutes: 45,
        assemblyCostPerHourCents: 1500,
        finishingDurationMinutes: 30,
        finishingCostPerHourCents: 1300,
        fabricationFeeFixedCents: 1000,
      },
    };
    const app = buildApp({
      config,
      odoo: fakeOdoo({ getCatalog: async () => feeCatalog, addToCart: odoo.addToCart }),
    });
    const res = await app.request("/api/v1/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": key },
      body: JSON.stringify({ state: makeState() }),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    // La respuesta pública del carrito solo expone el presupuesto público.
    expect(body.totals).toMatchObject({
      currency: "EUR",
      taxIncluded: false,
      valid: true,
      pricingVersion: "test-pricing-1",
    });
    expect(typeof body.totals.totalCents).toBe("number");
    expect(body.totals).not.toHaveProperty("fabricationFeeCents");
    expect(body.totals).not.toHaveProperty("marginCents");
    expect(body.totals).not.toHaveProperty("costTotalCents");
    expect(odoo.calls[0]?.unitPriceCents).toBe(body.totals.totalCents);
    const sentTotals = odoo.calls[0]?.totals as Record<string, unknown>;
    expect(sentTotals).toMatchObject({
      fabricationOperationsCents: 2375,
      fabricationFeeFixedCents: 1000,
      fabricationFeeCents: 3375,
    });
    expect(sentTotals.costTotalCents).toBe(
      (sentTotals.subtotalCents as number) + 3375
    );
    const snapshot = JSON.parse(odoo.calls[0]!.manufacturingSnapshot.json);
    expect(snapshot.costs.fabricationFeeCents).toBe(3375);
    expect(snapshot.costs.operations).toHaveLength(3);
    expect(snapshot.costs.totalCents).toBe(body.totals.totalCents);
    expect(snapshot.pricingVersion).toBe("test-pricing-1");
    expect(snapshot.costs.breakdown).toMatchObject({ visibility: "internal" });
  });

  it("expone un catálogo público sanitizado y un endpoint de presupuesto sin costos internos", async () => {
    const odoo = fakeOdoo();
    const app = buildApp({ config, odoo });
    const catalogResponse = await app.request("/api/v1/catalog");
    const catalogText = await catalogResponse.text();
    expect(catalogResponse.status).toBe(200);
    for (const internalKey of [
      "marginPct",
      "fabricationFeeFixedCents",
      "costPerHourCents",
      "operationDurationMinutes",
      "pricePerM2Cents",
      "unitPriceCents",
      "pricePerMeterCents",
      "costPerBoardCents",
      "fabricationOperations",
      "doorHardwareRules",
    ]) {
      expect(catalogText).not.toContain(internalKey);
    }
    const catalogBody = JSON.parse(catalogText);
    expect(catalogBody.pricing.pricingVersion).toBe("test-pricing-1");
    expect(catalogBody.materials[0].boardSizes).toHaveLength(2);
    expect(catalogBody.materials[0].boardSizes[0]).not.toHaveProperty("costPerBoardCents");

    const quoteResponse = await app.request("/api/v1/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ state: makeState() }),
    });
    expect(quoteResponse.status).toBe(200);
    const quote = await quoteResponse.json();
    expect(quote).toMatchObject({
      currency: "EUR",
      taxIncluded: false,
      valid: true,
      pricingVersion: "test-pricing-1",
    });
    expect(typeof quote.totalCents).toBe("number");
    expect(typeof quote.weightKg).toBe("number");
    expect(quote).not.toHaveProperty("costTotalCents");
    expect(quote).not.toHaveProperty("marginCents");
    expect(quote).not.toHaveProperty("operations");
    expect(quote).not.toHaveProperty("breakdown");
    expect(quote).not.toHaveProperty("fabricationFeeCents");

    const invalidResponse = await app.request("/api/v1/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        state: makeState({
          interior: { shelvesCount: 2, verticalDivisionsPerShelf: 0, drawersCount: 2, drawerGapMm: 1 },
        }),
      }),
    });
    expect(invalidResponse.status).toBe(400);
    const invalidBody = await invalidResponse.json();
    expect(invalidBody.error.code).toBe("INVALID_CONFIGURATION");
    expect(invalidBody.error.details[0]).toHaveProperty("field");
    expect(invalidBody.error.details[0]).not.toHaveProperty("costCents");
  });

  it("reenvía la imagen de referencia del mueble si el cliente la envía", async () => {
    const odoo = fakeOdoo();
    const app = buildApp({ config, odoo });
    const referenceImage = {
      dataUrl:
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z2b8AAAAASUVORK5CYII=",
      source: "scene" as const,
    };
    const res = await app.request("/api/v1/cart", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": key,
      },
      body: JSON.stringify({ state: makeState(), referenceImage }),
    });
    expect(res.status).toBe(200);
    expect(odoo.calls).toHaveLength(1);
    expect(odoo.calls[0]?.referenceImage).toEqual(referenceImage);
  });

  it("rechaza una imagen de referencia con formato inválido", async () => {
    const odoo = fakeOdoo();
    const app = buildApp({ config, odoo });
    const res = await app.request("/api/v1/cart", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": key,
      },
      body: JSON.stringify({
        state: makeState(),
        referenceImage: { dataUrl: "data:text/html;base64,PHNjcmlwdD4=", source: "scene" },
      }),
    });
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("VALIDATION_ERROR");
    expect(odoo.calls).toHaveLength(0);
  });

  it("guarda la configuración visual del arquetipo y reenvía la referencia", async () => {
    const calls: Array<{ payload: unknown; ctx: unknown }> = [];
    const odoo = fakeOdoo({
      saveArchetype: async (payload, ctx) => {
        calls.push({ payload, ctx });
        return { ok: true, code: payload.code, referenceImageSaved: true };
      },
    });
    const app = buildApp({ config, odoo });
    const referenceImage = {
      dataUrl:
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z2b8AAAAASUVORK5CYII=",
      source: "scene" as const,
    };
    const state = makeState({
      interior: {
        shelvesCount: 2,
        verticalDivisionsPerShelf: 2,
        drawersCount: 2,
        drawerGapMm: 4,
      },
    });
    const res = await app.request("http://localhost:8080/api/v1/archetype", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:8080",
        Cookie: "session_id=admin123",
        Host: "localhost:8080",
      },
      body: JSON.stringify({ code: "under_stairs_cabinet", state, referenceImage }),
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      ok: true,
      code: "under_stairs_cabinet",
      referenceImageSaved: true,
    });
    expect(calls).toHaveLength(1);
    expect(calls[0]?.payload).toMatchObject({
      code: "under_stairs_cabinet",
      state: { type: "under_stairs_cabinet", params: { interior: { verticalDivisionsPerShelf: 2 } } },
      referencePriceCents: expect.any(Number),
      referenceImage,
    });
    expect(calls[0]?.ctx).toMatchObject({
      cookie: "session_id=admin123",
      forwardedHost: "localhost:8080",
    });
  });

  it("rechaza guardar un arquetipo con configuración inválida o código incoherente", async () => {
    const calls: unknown[] = [];
    const odoo = fakeOdoo({
      saveArchetype: async (payload) => {
        calls.push(payload);
        return { ok: true, code: payload.code };
      },
    });
    const app = buildApp({ config, odoo });
    const badState = makeState({
      interior: { shelvesCount: 2, verticalDivisionsPerShelf: 7, drawersCount: 2, drawerGapMm: 4 },
    });
    const invalid = await app.request("/api/v1/archetype", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "under_stairs_cabinet", state: badState }),
    });
    expect(invalid.status).toBe(400);
    expect((await invalid.json()).error.code).toBe("INVALID_CONFIGURATION");

    const mismatch = await app.request("/api/v1/archetype", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "custom_bench", state: makeState() }),
    });
    expect(mismatch.status).toBe(400);
    expect((await mismatch.json()).error.code).toBe("VALIDATION_ERROR");
    expect(calls).toHaveLength(0);
  });

  it("devuelve 403 si Odoo deniega el guardado del arquetipo a un no administrador", async () => {
    const odoo = fakeOdoo({
      saveArchetype: async () => {
        throw new OdooHttpError(403, "Solo un administrador puede guardar arquetipos.", {
          error: "Solo un administrador puede guardar arquetipos.",
        });
      },
    });
    const app = buildApp({ config, odoo });
    const res = await app.request("/api/v1/archetype", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "under_stairs_cabinet", state: makeState() }),
    });
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.error.code).toBe("FORBIDDEN");
    expect(body.error.message).toContain("administrador");
  });

  it("no llama a Odoo si la configuración es inválida", async () => {
    const odoo = fakeOdoo();
    const app = buildApp({ config, odoo });
    const badState = makeState({ interior: { shelvesCount: 2, verticalDivisionsPerShelf: 0, drawersCount: 2, drawerGapMm: 1 } });
    const res = await app.request("/api/v1/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": key },
      body: JSON.stringify({ state: badState }),
    });
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe("INVALID_CONFIGURATION");
    expect(odoo.calls).toHaveLength(0);
  });

  it("rechaza configuraciones con materiales no permitidos por el arquetipo", async () => {
    const restrictedCatalog = {
      ...testCatalog,
      archetypes: [
        {
          ...testCatalog.archetypes[0]!,
          allowedColorIds: ["oak"],
          defaultPrimaryMaterialId: "mel-oak-18",
        },
      ],
    };
    const odoo = fakeOdoo({ getCatalog: async () => restrictedCatalog });
    const app = buildApp({ config, odoo });
    const res = await app.request("/api/v1/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": key },
      body: JSON.stringify({ state: makeState() }),
    });
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe("INVALID_CONFIGURATION");
    expect(
      body.error.details.some(
        (issue: { code: string; field?: string }) =>
          issue.code === "MATERIAL_COLOR_NOT_ALLOWED" && issue.field === "materials.primaryId"
      )
    ).toBe(true);
    expect(odoo.calls).toHaveLength(0);
  });

  it("usa la etiqueta del arquetipo del catálogo en el nombre del pedido", async () => {
    const odoo = fakeOdoo();
    const app = buildApp({ config, odoo });
    const benchState = makeState({
      archetype: "custom_bench",
      dimensions: { widthCm: 140, depthCm: 40, heightLeftCm: 45, heightRightCm: 45 },
      interior: { shelvesCount: 1, verticalDivisionsPerShelf: 0, drawersCount: 0, drawerGapMm: 4 },
    });
    const res = await app.request("/api/v1/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": key },
      body: JSON.stringify({ state: benchState }),
    });
    expect(res.status).toBe(200);
    expect(odoo.calls).toHaveLength(1);
    expect(odoo.calls[0]?.displayName).toBe("Banco / mueble bajo 140×40×45 cm");
  });

  it("etiqueta arquetipos dinámicos usando el catálogo de Odoo", async () => {
    const dynamicCatalog = {
      ...testCatalog,
      archetypes: [
        {
          ...testCatalog.archetypes[1]!,
          id: "recibidor",
          code: "recibidor",
          label: "Mueble recibidor",
        },
      ],
    };
    const odoo = fakeOdoo({ getCatalog: async () => dynamicCatalog });
    const app = buildApp({ config, odoo });
    const state = makeState({
      type: "bench",
      archetype: "recibidor",
      dimensions: { widthCm: 140, depthCm: 40, heightLeftCm: 45, heightRightCm: 45 },
      interior: { shelvesCount: 1, verticalDivisionsPerShelf: 0, drawersCount: 0, drawerGapMm: 4 },
    });
    const res = await app.request("/api/v1/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": key },
      body: JSON.stringify({ state }),
    });
    expect(res.status).toBe(200);
    expect(odoo.calls[0]?.displayName).toBe("Mueble recibidor 140×40×45 cm");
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
