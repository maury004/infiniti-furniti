export interface ServerConfig {
  port: number;
  odooInternalUrl: string;
  odooAddonToken: string;
  allowedOrigins: string[];
  catalogCacheTtlMs: number;
  requestTimeoutMs: number;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const port = Number(env.PORT ?? 3000);
  if (!Number.isInteger(port) || port <= 0) {
    throw new Error("PORT inválido");
  }
  const odooInternalUrl = (env.ODOO_INTERNAL_URL ?? "http://localhost:8069").replace(/\/+$/, "");
  const odooAddonToken = env.ODOO_ADDON_TOKEN ?? "dev-token";
  if (!odooAddonToken) throw new Error("ODOO_ADDON_TOKEN es obligatorio");
  const allowedOrigins = (env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  const catalogCacheTtlMs = Number(env.CATALOG_CACHE_TTL_MS ?? 5000);
  const requestTimeoutMs = Number(env.REQUEST_TIMEOUT_MS ?? 8000);

  return {
    port,
    odooInternalUrl,
    odooAddonToken,
    allowedOrigins,
    catalogCacheTtlMs: Number.isFinite(catalogCacheTtlMs) ? catalogCacheTtlMs : 5000,
    requestTimeoutMs: Number.isFinite(requestTimeoutMs) ? requestTimeoutMs : 8000,
  };
}
