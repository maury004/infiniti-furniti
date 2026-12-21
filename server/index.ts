import { serve } from "@hono/node-server";
import { buildApp } from "./app";
import { loadConfig } from "./config";
import { OdooAddonClient } from "./odoo/client";

const config = loadConfig();
const odoo = new OdooAddonClient(
  config.odooInternalUrl,
  config.odooAddonToken,
  config.requestTimeoutMs
);
const app = buildApp({ config, odoo });

serve({ fetch: app.fetch, port: config.port, hostname: "0.0.0.0" });
console.log(`[bff] escuchando en http://0.0.0.0:${config.port} → Odoo ${config.odooInternalUrl}`);
