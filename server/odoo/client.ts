export interface CartForwardContext {
  cookie?: string;
  forwardedHost?: string;
  forwardedProto?: string;
}

export interface OdooCartPayload {
  configUuid: string;
  config: unknown;
  catalogVersion: string;
  currency: string;
  unitPriceCents: number;
  displayName: string;
  totals: Record<string, unknown>;
  referenceImage?: {
    dataUrl: string;
    source: "scene" | "fallback";
  };
  manufacturingSnapshot: {
    /** JSON canónico (claves ordenadas, sin espacios) del snapshot de fabricación. */
    json: string;
    /** SHA-256 hexadecimal del JSON canónico. */
    hash: string;
  };
}

export interface OdooCartResult {
  cartUrl: string;
  orderId?: number;
  orderName?: string;
  lineId?: number;
  configurationId?: number;
}

export interface OdooSaveArchetypePayload {
  code: string;
  state: unknown;
  referencePriceCents?: number;
  referenceImage?: {
    dataUrl: string;
    source: "scene" | "fallback";
  };
}

export interface OdooSaveArchetypeResult {
  ok: boolean;
  code: string;
  referenceImageSaved?: boolean;
  archetype?: Record<string, unknown>;
}

export interface OdooGateway {
  getCatalog(): Promise<unknown>;
  getTheme(): Promise<unknown>;
  addToCart(payload: OdooCartPayload, ctx: CartForwardContext): Promise<OdooCartResult>;
  saveArchetype?(
    payload: OdooSaveArchetypePayload,
    ctx: CartForwardContext
  ): Promise<OdooSaveArchetypeResult>;
}

export class OdooHttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly body?: unknown
  ) {
    super(message);
    this.name = "OdooHttpError";
  }
}

export class OdooUnavailableError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = "OdooUnavailableError";
  }
}

export class OdooAddonClient implements OdooGateway {
  constructor(
    private readonly baseUrl: string,
    private readonly token: string,
    private readonly timeoutMs: number,
    private readonly fetchImpl: typeof fetch = fetch
  ) {}

  async getCatalog(): Promise<unknown> {
    return this.request("/infiniti/api/v1/catalog", { method: "GET" });
  }

  async getTheme(): Promise<unknown> {
    return this.request("/infiniti/api/v1/theme", { method: "GET" });
  }

  async addToCart(payload: OdooCartPayload, ctx: CartForwardContext): Promise<OdooCartResult> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };
    if (ctx.cookie) headers.Cookie = ctx.cookie;
    if (ctx.forwardedHost) headers["X-Forwarded-Host"] = ctx.forwardedHost;
    if (ctx.forwardedProto) headers["X-Forwarded-Proto"] = ctx.forwardedProto;
    const data = (await this.request("/infiniti/api/v1/cart", {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    })) as OdooCartResult;
    if (!data || typeof data.cartUrl !== "string") {
      throw new OdooHttpError(502, "Respuesta de carrito de Odoo inválida");
    }
    return data;
  }

  async saveArchetype(
    payload: OdooSaveArchetypePayload,
    ctx: CartForwardContext
  ): Promise<OdooSaveArchetypeResult> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };
    if (ctx.cookie) headers.Cookie = ctx.cookie;
    if (ctx.forwardedHost) headers["X-Forwarded-Host"] = ctx.forwardedHost;
    if (ctx.forwardedProto) headers["X-Forwarded-Proto"] = ctx.forwardedProto;
    const data = (await this.request("/infiniti/api/v1/archetype", {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    })) as OdooSaveArchetypeResult;
    if (!data || data.ok !== true) {
      throw new OdooHttpError(502, "Respuesta inválida al guardar el arquetipo");
    }
    return data;
  }

  private async request(path: string, init: RequestInit): Promise<unknown> {
    const url = `${this.baseUrl}${path}`;
    const headers = new Headers(init.headers);
    headers.set("X-Configurator-Token", this.token);
    let response: Response;
    try {
      response = await this.fetchImpl(url, {
        ...init,
        headers,
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      throw new OdooUnavailableError("No se pudo conectar con Odoo", error);
    }
    const text = await response.text();
    let body: unknown = undefined;
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        body = text;
      }
    }
    if (!response.ok) {
      const message =
        body && typeof body === "object" && "error" in body && typeof (body as { error: unknown }).error === "string"
          ? (body as { error: string }).error
          : `Odoo respondió ${response.status}`;
      throw new OdooHttpError(response.status, message, body);
    }
    return body;
  }
}
