import {
  ArchetypeSaveRequestSchema,
  CartRequestSchema,
  CatalogSchema,
  PublicQuoteSchema,
  QuoteRequestSchema,
  ThemeSchema,
  type Catalog,
  type ConfiguratorState,
  type PublicQuote,
  type ReferenceImagePayload,
  type Theme,
} from "../core";

const rawBase = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "/api";
const API_BASE = rawBase.replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export type CartTotals = PublicQuote;

export interface CartResponse {
  cartUrl: string;
  orderId?: number;
  orderName?: string;
  lineId?: number;
  configurationId?: number;
  totals: PublicQuote;
}

export interface SaveArchetypeResponse {
  ok: boolean;
  code: string;
  referenceImageSaved?: boolean;
  archetype?: Record<string, unknown>;
}

interface ErrorEnvelope {
  error?: { code?: unknown; message?: unknown; details?: unknown };
}

async function requestJson(path: string, init: RequestInit): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      credentials: "same-origin",
      headers: { Accept: "application/json", ...(init.headers ?? {}) },
    });
  } catch {
    throw new ApiError(
      "NETWORK_ERROR",
      "No se pudo conectar con el servidor. Comprueba tu conexión e inténtalo de nuevo.",
      0
    );
  }

  const text = await response.text();
  let body: unknown = null;
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
  }

  if (!response.ok) {
    const envelope = (body ?? {}) as ErrorEnvelope;
    const code = typeof envelope.error?.code === "string" ? envelope.error.code : "HTTP_ERROR";
    const message =
      typeof envelope.error?.message === "string"
        ? envelope.error.message
        : `El servidor respondió con un error (${response.status}).`;
    throw new ApiError(code, message, response.status, envelope.error?.details);
  }

  if (body === null) {
    throw new ApiError("INVALID_RESPONSE", "Respuesta vacía o no JSON del servidor.", response.status);
  }
  return body;
}

export async function fetchCatalog(): Promise<Catalog> {
  const raw = await requestJson("/v1/catalog", { method: "GET" });
  const parsed = CatalogSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(
      "INVALID_CATALOG",
      "El catálogo recibido de Odoo no tiene el formato esperado.",
      200,
      parsed.error.issues
    );
  }
  return parsed.data;
}

export async function fetchQuote(state: ConfiguratorState): Promise<PublicQuote> {
  const payload = QuoteRequestSchema.parse({ state });
  const raw = await requestJson("/v1/quote", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const parsed = PublicQuoteSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(
      "INVALID_QUOTE",
      "El presupuesto recibido no tiene el formato público esperado.",
      200,
      parsed.error.issues
    );
  }
  return parsed.data;
}

export async function fetchTheme(): Promise<Theme> {
  const raw = await requestJson("/v1/theme", { method: "GET" });
  const parsed = ThemeSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(
      "INVALID_THEME",
      "El tema recibido del servidor no tiene el formato esperado.",
      200,
      parsed.error.issues
    );
  }
  return parsed.data;
}

export async function addConfigurationToCart(
  state: ConfiguratorState,
  idempotencyKey: string,
  referenceImage?: ReferenceImagePayload
): Promise<CartResponse> {
  const payload = CartRequestSchema.parse({
    state,
    ...(referenceImage ? { referenceImage } : {}),
  });
  const raw = (await requestJson("/v1/cart", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(payload),
  })) as Partial<CartResponse> | null;

  if (!raw || typeof raw.cartUrl !== "string" || !raw.totals) {
    throw new ApiError("INVALID_RESPONSE", "El servidor devolvió una respuesta de carrito inválida.", 200);
  }
  return raw as CartResponse;
}

export async function saveArchetypeToOdoo(
  state: ConfiguratorState,
  referenceImage?: ReferenceImagePayload
): Promise<SaveArchetypeResponse> {
  const payload = ArchetypeSaveRequestSchema.parse({
    code: state.archetype,
    state,
    ...(referenceImage ? { referenceImage } : {}),
  });
  const raw = (await requestJson("/v1/archetype", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })) as Partial<SaveArchetypeResponse> | null;
  if (!raw || raw.ok !== true) {
    throw new ApiError("INVALID_RESPONSE", "El servidor devolvió una respuesta inválida al guardar el arquetipo.", 200);
  }
  return raw as SaveArchetypeResponse;
}
