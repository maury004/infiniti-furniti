import { createHash } from "node:crypto";
import { Hono } from "hono";
import {
  ArchetypeSaveRequestSchema,
  CartRequestSchema,
  DEFAULT_THEME,
  ManufacturingSnapshotError,
  QuoteRequestSchema,
  buildBom,
  buildManufacturingSnapshot,
  buildPublicQuote,
  canonicalJson,
  describeManufacturingConfiguration,
  parseCatalog,
  parseTheme,
  sanitizePublicCatalog,
  solveGeometry,
  validateConfig,
  type Catalog,
  type ConfiguratorState,
  type QuoteTotals,
  type Theme,
} from "../src/core";
import type { ServerConfig } from "./config";
import {
  OdooHttpError,
  OdooUnavailableError,
  type OdooGateway,
} from "./odoo/client";

export interface AppDeps {
  config: ServerConfig;
  odoo: OdooGateway;
  now?: () => number;
  logError?: (message: string, error: unknown) => void;
}

class CatalogService {
  private cached: Catalog | null = null;
  private expiresAt = 0;
  private inFlight: Promise<Catalog> | null = null;

  constructor(
    private readonly odoo: OdooGateway,
    private readonly ttlMs: number,
    private readonly now: () => number
  ) {}

  async get(): Promise<Catalog> {
    if (this.cached && this.now() < this.expiresAt) return this.cached;
    if (this.inFlight) return this.inFlight;
    this.inFlight = (async () => {
      const raw = await this.odoo.getCatalog();
      const catalog = parseCatalog(raw);
      this.cached = catalog;
      this.expiresAt = this.now() + this.ttlMs;
      return catalog;
    })();
    try {
      return await this.inFlight;
    } finally {
      this.inFlight = null;
    }
  }
}

class ThemeService {
  private cached: Theme | null = null;
  private expiresAt = 0;
  private inFlight: Promise<Theme> | null = null;

  constructor(
    private readonly odoo: OdooGateway,
    private readonly ttlMs: number,
    private readonly now: () => number,
    private readonly logError: (message: string, error: unknown) => void
  ) {}

  async get(): Promise<Theme> {
    if (this.cached && this.now() < this.expiresAt) return this.cached;
    if (this.inFlight) return this.inFlight;
    this.inFlight = (async () => {
      const raw = await this.odoo.getTheme();
      const theme = parseTheme(raw);
      this.cached = theme;
      this.expiresAt = this.now() + this.ttlMs;
      return theme;
    })();
    try {
      return await this.inFlight;
    } finally {
      this.inFlight = null;
    }
  }

  async getWithFallback(): Promise<Theme> {
    try {
      return await this.get();
    } catch (error) {
      this.logError("[theme] no se pudo obtener el tema de Odoo; se usa el tema por defecto", error);
      return DEFAULT_THEME;
    }
  }
}

type ErrorCode =
  | "VALIDATION_ERROR"
  | "INVALID_CONFIGURATION"
  | "MISSING_IDEMPOTENCY_KEY"
  | "ORIGIN_NOT_ALLOWED"
  | "FORBIDDEN"
  | "ODOO_UNAVAILABLE"
  | "ODOO_INTEGRATION_ERROR"
  | "INTERNAL_ERROR";

function errorJson(
  code: ErrorCode,
  message: string,
  details?: unknown
): { error: { code: ErrorCode; message: string; details?: unknown } } {
  return { error: details === undefined ? { code, message } : { code, message, details } };
}

function describeConfiguration(state: ConfiguratorState, catalog: Catalog): string {
  return describeManufacturingConfiguration(state, catalog);
}

export function buildApp(deps: AppDeps): Hono {
  const app = new Hono();
  const catalogService = new CatalogService(
    deps.odoo,
    deps.config.catalogCacheTtlMs,
    deps.now ?? Date.now
  );
  const now = deps.now ?? Date.now;
  const logError = deps.logError ?? ((message: string, error: unknown) => console.error(message, error));
  const themeService = new ThemeService(
    deps.odoo,
    deps.config.catalogCacheTtlMs,
    now,
    logError
  );

  const mapOdooError = (error: unknown) => {
    if (error instanceof OdooUnavailableError) {
      return { status: 503 as const, body: errorJson("ODOO_UNAVAILABLE", "Odoo no está disponible; intenta de nuevo.") };
    }
    if (error instanceof OdooHttpError) {
      if (error.status === 401 || error.status === 403) {
        return {
          status: 502 as const,
          body: errorJson("ODOO_INTEGRATION_ERROR", "La integración con Odoo rechazó las credenciales."),
        };
      }
      if (error.status === 404) {
        return { status: 502 as const, body: errorJson("ODOO_INTEGRATION_ERROR", "Ruta de integración no encontrada en Odoo.") };
      }
      return {
        status: 502 as const,
        body: errorJson("ODOO_INTEGRATION_ERROR", "Odoo rechazó la operación.", error.body),
      };
    }
    return { status: 500 as const, body: errorJson("INTERNAL_ERROR", "Error interno del servidor.") };
  };

  app.get("/api/health", (c) => c.json({ ok: true }));

  app.get("/api/v1/catalog", async (c) => {
    try {
      const catalog = await catalogService.get();
      c.header("Cache-Control", "no-store");
      return c.json(sanitizePublicCatalog(catalog));
    } catch (error) {
      const mapped = mapOdooError(error);
      if (mapped.status === 500) console.error("[catalog] error inesperado", error);
      return c.json(mapped.body, mapped.status);
    }
  });

  app.get("/api/v1/theme", async (c) => {
    const theme = await themeService.getWithFallback();
    c.header("Cache-Control", "no-store");
    return c.json(theme);
  });

  app.post("/api/v1/quote", async (c) => {
    let rawBody: unknown;
    try {
      rawBody = await c.req.json();
    } catch {
      return c.json(errorJson("VALIDATION_ERROR", "El cuerpo debe ser JSON válido."), 400);
    }
    const parsed = QuoteRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json(
        errorJson(
          "VALIDATION_ERROR",
          "El estado del configurador no es válido.",
          parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          }))
        ),
        400
      );
    }
    try {
      const catalog = await catalogService.get();
      const state = parsed.data.state;
      const validation = validateConfig(state, catalog);
      if (!validation.valid) {
        return c.json(
          errorJson(
            "INVALID_CONFIGURATION",
            "La configuración tiene errores bloqueantes.",
            validation.errors.map((issue) => ({
              code: issue.code,
              message: issue.message,
              field: issue.field,
            }))
          ),
          400
        );
      }
      const model = solveGeometry(state, catalog);
      const bom = buildBom(model, catalog, state);
      c.header("Cache-Control", "no-store");
      return c.json({
        ...buildPublicQuote({ breakdown: bom.breakdown }),
        warnings: validation.warnings.map((issue) => issue.message),
      });
    } catch (error) {
      const mapped = mapOdooError(error);
      if (mapped.status === 500) console.error("[quote] error inesperado", error);
      return c.json(mapped.body, mapped.status);
    }
  });

  app.post("/api/v1/archetype", async (c) => {
    const origin = c.req.header("origin");
    if (origin && deps.config.allowedOrigins.length > 0 && !deps.config.allowedOrigins.includes(origin)) {
      return c.json(errorJson("ORIGIN_NOT_ALLOWED", "Origen no permitido."), 403);
    }
    if (!deps.odoo.saveArchetype) {
      return c.json(errorJson("ODOO_INTEGRATION_ERROR", "Guardado de arquetipos no disponible."), 503);
    }

    let rawBody: unknown;
    try {
      rawBody = await c.req.json();
    } catch {
      return c.json(errorJson("VALIDATION_ERROR", "El cuerpo debe ser JSON válido."), 400);
    }
    const parsed = ArchetypeSaveRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json(
        errorJson(
          "VALIDATION_ERROR",
          "Los datos del arquetipo no son válidos.",
          parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message }))
        ),
        400
      );
    }

    try {
      const catalog = await catalogService.get();
      const { code, state, referenceImage } = parsed.data;
      if (state.archetype !== code) {
        return c.json(
          errorJson("VALIDATION_ERROR", "El código del arquetipo no coincide con la configuración."),
          400
        );
      }
      const submittedArchetype = catalog.archetypes.find(
        (archetype) =>
          archetype.active !== false && (archetype.id === code || archetype.code === code)
      );
      if (!submittedArchetype) {
        return c.json(errorJson("INVALID_CONFIGURATION", "El arquetipo no está activo en el catálogo."), 400);
      }
      const validation = validateConfig(state, catalog);
      if (!validation.valid) {
        return c.json(
          errorJson("INVALID_CONFIGURATION", "La configuración del arquetipo tiene errores bloqueantes.", validation.errors),
          400
        );
      }
      const referencePriceCents = buildBom(solveGeometry(state, catalog), catalog, state).totals.totalCents;
      const forwardedHost = c.req.header("x-forwarded-host") ?? c.req.header("host");
      const forwardedProto = c.req.header("x-forwarded-proto") ?? new URL(c.req.url).protocol.replace(":", "");
      const cookie = c.req.header("cookie");
      const result = await deps.odoo.saveArchetype(
        {
          code,
          state,
          referencePriceCents,
          ...(referenceImage ? { referenceImage } : {}),
        },
        { cookie, forwardedHost, forwardedProto }
      );
      return c.json(result);
    } catch (error) {
      if (error instanceof OdooHttpError && (error.status === 401 || error.status === 403)) {
        const message =
          typeof error.body === "object" &&
          error.body !== null &&
          "error" in error.body &&
          typeof (error.body as { error: unknown }).error === "string"
            ? (error.body as { error: string }).error
            : "Solo un administrador de Odoo puede guardar arquetipos.";
        return c.json(errorJson("FORBIDDEN", message), 403);
      }
      const mapped = mapOdooError(error);
      if (mapped.status === 500) console.error("[archetype] error inesperado", error);
      return c.json(mapped.body, mapped.status);
    }
  });

  app.post("/api/v1/cart", async (c) => {
    const origin = c.req.header("origin");
    if (origin && deps.config.allowedOrigins.length > 0 && !deps.config.allowedOrigins.includes(origin)) {
      return c.json(errorJson("ORIGIN_NOT_ALLOWED", "Origen no permitido."), 403);
    }

    const idempotencyKey = c.req.header("idempotency-key")?.trim();
    if (!idempotencyKey || idempotencyKey.length < 8 || idempotencyKey.length > 128) {
      return c.json(
        errorJson("MISSING_IDEMPOTENCY_KEY", "Falta la cabecera Idempotency-Key (8-128 caracteres)."),
        400
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await c.req.json();
    } catch {
      return c.json(errorJson("VALIDATION_ERROR", "El cuerpo debe ser JSON válido."), 400);
    }
    const parsed = CartRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return c.json(
        errorJson(
          "VALIDATION_ERROR",
          "El estado del configurador no es válido.",
          parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message }))
        ),
        400
      );
    }

    try {
      const catalog = await catalogService.get();
      const state = parsed.data.state;
      const validation = validateConfig(state, catalog);
      if (!validation.valid) {
        return c.json(
          errorJson("INVALID_CONFIGURATION", "La configuración tiene errores bloqueantes.", validation.errors),
          400
        );
      }

      const model = solveGeometry(state, catalog);
      const bom = buildBom(model, catalog, state);
      const totals: QuoteTotals = bom.totals;
      let manufacturingSnapshot: { json: string; hash: string };
      try {
        const snapshot = buildManufacturingSnapshot(state, catalog);
        const snapshotJson = canonicalJson(snapshot);
        manufacturingSnapshot = {
          json: snapshotJson,
          hash: createHash("sha256").update(snapshotJson, "utf8").digest("hex"),
        };
      } catch (error) {
        if (error instanceof ManufacturingSnapshotError) {
          return c.json(
            errorJson("INVALID_CONFIGURATION", "No se pudo generar el despiece de fabricación.", [
              { path: "cutPlan", message: error.message },
            ]),
            400
          );
        }
        throw error;
      }

      const forwardedHost = c.req.header("x-forwarded-host") ?? c.req.header("host");
      const forwardedProto = c.req.header("x-forwarded-proto") ?? new URL(c.req.url).protocol.replace(":", "");
      const cookie = c.req.header("cookie");

      const result = await deps.odoo.addToCart(
        {
          configUuid: idempotencyKey,
          config: state,
          catalogVersion: catalog.version,
          currency: catalog.currency,
          unitPriceCents: totals.totalCents,
          displayName: describeConfiguration(state, catalog),
          totals: {
            ...totals,
            panelCount: bom.panelCount,
            totalAreaM2: bom.totalAreaM2,
            breakdown: bom.breakdown,
          },
          ...(parsed.data.referenceImage
            ? { referenceImage: parsed.data.referenceImage }
            : {}),
          manufacturingSnapshot,
        },
        { cookie, forwardedHost, forwardedProto }
      );

      return c.json({
        cartUrl: result.cartUrl,
        orderId: result.orderId,
        orderName: result.orderName,
        lineId: result.lineId,
        configurationId: result.configurationId,
        totals: {
          ...buildPublicQuote({ breakdown: bom.breakdown }),
          warnings: validation.warnings.map((issue) => issue.message),
        },
      });
    } catch (error) {
      const mapped = mapOdooError(error);
      if (mapped.status === 500) console.error("[cart] error inesperado", error);
      return c.json(mapped.body, mapped.status);
    }
  });

  return app;
}
