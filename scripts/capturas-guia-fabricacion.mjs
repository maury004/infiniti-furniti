#!/usr/bin/env node
/**
 * Genera las capturas reales de la guía de fabricación bajo demanda en Odoo.
 *
 * Requisitos:
 *   - Stack Docker levantado (`docker compose up -d`) con Odoo 19, BFF y Nginx.
 *   - Addon `infiniti_manufacturing` instalado y catálogo semilla disponible.
 *   - Microsoft Edge, Google Chrome o Chromium instalado en el sistema.
 *   - Usuario administrador de Odoo (por defecto admin/admin del entorno local).
 *
 * Uso:
 *   npm run docs:screenshots:fabricacion
 *   ODOO_BASE_URL=http://localhost:8080 npm run docs:screenshots:fabricacion
 *   ODOO_ADMIN_LOGIN=admin ODOO_ADMIN_PASSWORD=... PLAYWRIGHT_CHROMIUM_EXECUTABLE=/ruta/navegador npm run docs:screenshots:fabricacion
 *
 * El script crea una configuración de ejemplo nueva (añadir al carrito), confirma
 * el pedido por RPC como administrador, planifica y asigna la orden de fabricación,
 * guarda las capturas en `docs/guias/img/fabricacion/` y completa el flujo
 * (inicio/fin de operaciones, cierre, consumo y retazos) para verificar la
 * integración real. Modifica la base de integración (pedidos/MOs de prueba).
 */
import { existsSync, mkdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const OUT_DIR = join(ROOT, "docs", "guias", "img", "fabricacion");
const BASE_URL = (process.env.ODOO_BASE_URL ?? "http://localhost:8080").replace(/\/+$/, "");
const LOGIN = process.env.ODOO_ADMIN_LOGIN ?? "admin";
const PASSWORD = process.env.ODOO_ADMIN_PASSWORD ?? "admin";

function findChromiumExecutable() {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE) {
    const fromEnv = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
    if (!existsSync(fromEnv)) {
      throw new Error(`PLAYWRIGHT_CHROMIUM_EXECUTABLE no existe: ${fromEnv}`);
    }
    return fromEnv;
  }
  const candidates = [];
  if (process.platform === "win32") {
    const programFiles = process.env["ProgramFiles"] ?? "C:\\Program Files";
    const programFilesX86 = process.env["ProgramFiles(x86)"] ?? "C:\\Program Files (x86)";
    const localAppData = process.env["LOCALAPPDATA"] ?? "";
    candidates.push(
      join(programFilesX86, "Microsoft", "Edge", "Application", "msedge.exe"),
      join(programFiles, "Microsoft", "Edge", "Application", "msedge.exe"),
      join(programFiles, "Google", "Chrome", "Application", "chrome.exe"),
      join(programFilesX86, "Google", "Chrome", "Application", "chrome.exe"),
      localAppData ? join(localAppData, "Google", "Chrome", "Application", "chrome.exe") : ""
    );
  } else if (process.platform === "darwin") {
    candidates.push(
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
      "/Applications/Chromium.app/Contents/MacOS/Chromium"
    );
  } else {
    candidates.push(
      "/usr/bin/microsoft-edge",
      "/usr/bin/microsoft-edge-stable",
      "/usr/bin/google-chrome",
      "/usr/bin/google-chrome-stable",
      "/usr/bin/chromium",
      "/usr/bin/chromium-browser"
    );
  }
  const found = candidates.find((candidate) => candidate && existsSync(candidate));
  if (!found) {
    throw new Error(
      "No se encontró Edge, Chrome ni Chromium. Instálalo o define PLAYWRIGHT_CHROMIUM_EXECUTABLE."
    );
  }
  return found;
}

class OdooRpc {
  constructor() {
    this.cookie = "";
    this.id = 0;
  }

  async authenticate() {
    const res = await fetch(`${BASE_URL}/web/session/authenticate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        method: "call",
        params: { db: process.env.ODOO_DB ?? "odoo", login: LOGIN, password: PASSWORD },
        id: ++this.id,
      }),
    });
    const cookies = typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
    const combined = cookies.join("; ") || res.headers.get("set-cookie") || "";
    const session = combined.match(/session_id=[^;,\s]+/);
    if (!session) {
      throw new Error("No se pudo obtener la cookie de sesión de Odoo.");
    }
    this.cookie = session[0];
    const body = await res.json();
    if (body.error) {
      throw new Error(`No se pudo iniciar sesión por RPC: ${body.error.message ?? JSON.stringify(body.error)}`);
    }
    return body.result;
  }

  async call(model, method, args = [], kwargs = {}) {
    const res = await fetch(`${BASE_URL}/web/dataset/call_kw`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: this.cookie },
      body: JSON.stringify({
        jsonrpc: "2.0",
        method: "call",
        params: { model, method, args, kwargs },
        id: ++this.id,
      }),
    });
    const body = await res.json();
    if (body.error) {
      const message = body.error.data?.message || body.error.message || JSON.stringify(body.error);
      throw new Error(`RPC ${model}.${method}: ${message}`);
    }
    return body.result;
  }

  async searchRead(model, domain, fields, extra = {}) {
    return this.call(model, "search_read", [domain], { fields, ...extra });
  }

  async create(model, vals) {
    return this.call(model, "create", [vals]);
  }

  async write(model, ids, vals) {
    return this.call(model, "write", [Array.isArray(ids) ? ids : [ids], vals]);
  }
}

async function screenshot(page, fileName, log) {
  const outputPath = join(OUT_DIR, fileName);
  await page.screenshot({ path: outputPath, fullPage: false, animations: "disabled" });
  const size = statSync(outputPath).size;
  log.push(`${fileName} (${Math.round(size / 1024)} KB)`);
}

async function waitForList(page, expectedText) {
  await page.waitForSelector(".o_list_view", { timeout: 30_000 });
  if (expectedText) {
    await page.getByText(expectedText, { exact: false }).first().waitFor({ timeout: 30_000 });
  }
  await page.waitForTimeout(800);
}

async function waitForForm(page, expectedText) {
  await page.waitForSelector(".o_form_view", { timeout: 30_000 });
  if (expectedText) {
    await page.getByText(expectedText, { exact: false }).first().waitFor({ timeout: 30_000 });
  }
  await page.waitForTimeout(800);
}

async function openAction(page, action, listText) {
  await page.goto(`${BASE_URL}/odoo/action-${action}`, { waitUntil: "domcontentloaded", timeout: 30_000 });
  await waitForList(page, listText);
}

async function login(page) {
  await page.goto(`${BASE_URL}/web/login`, { waitUntil: "domcontentloaded", timeout: 30_000 });
  const loginInput = page.locator('input[name="login"]');
  if ((await loginInput.count()) > 0) {
    await loginInput.fill(LOGIN);
    await page.locator('input[name="password"]').fill(PASSWORD);
    await page.getByRole("button", { name: /Log in|Iniciar sesión/i }).click();
    await page.waitForURL(/\/odoo(\/|$)/, { timeout: 30_000 }).catch(async () => {
      const body = (await page.locator("body").innerText()).slice(0, 300).replace(/\s+/g, " ");
      throw new Error(`No se pudo iniciar sesión en Odoo como administrador: ${body}`);
    });
  }
  await page.waitForSelector(".o_main_navbar", { timeout: 30_000 });
  await page.waitForTimeout(1800);
}

async function addSampleToCart(page) {
  await page.goto(`${BASE_URL}/configurador/`, {
    waitUntil: "domcontentloaded",
    timeout: 30_000,
  });
  await page.waitForSelector("canvas", { timeout: 45_000 });
  await page.waitForFunction(
    () => Boolean(document.querySelector(".cart-bar .btn--cart")),
    null,
    { timeout: 30_000 }
  );
  await page.waitForTimeout(1400);
  const responsePromise = page.waitForResponse(
    (response) =>
      response.url().includes("/api/v1/cart") && response.request().method() === "POST",
    { timeout: 60_000 }
  );
  await page.locator(".cart-bar .btn--cart").click();
  const response = await responsePromise;
  const body = await response.json();
  if (!response.ok()) {
    throw new Error(
      `No se pudo añadir la configuración de ejemplo al carrito (${response.status()}): ${JSON.stringify(body).slice(0, 500)}`
    );
  }
  await page
    .getByText("Añadido al carrito", { exact: false })
    .first()
    .waitFor({ timeout: 15_000 })
    .catch(() => {});
  return body;
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const log = [];
  const errors = [];
  const rpc = new OdooRpc();
  await rpc.authenticate();

  const executablePath = findChromiumExecutable();
  const browser = await chromium.launch({ executablePath, headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "es-ES" });
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(`pageerror: ${String(error).slice(0, 300)}`));
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(`console.error: ${message.text().slice(0, 300)}`);
    }
  });

  try {
    // La configuración de ejemplo se añade desde la UI real (captura la imagen de referencia del render 3D).
    const cart = await addSampleToCart(page);
    const [document] = await rpc.searchRead(
      "infiniti.despiece.document",
      [["configuration_id", "=", cart.configurationId]],
      ["id", "name", "reference_image_source", "reference_image_mime", "reference_image_hash"],
      { limit: 1 }
    );
    if (!document) {
      throw new Error(`No se encontró el documento histórico de la configuración ${cart.configurationId}.`);
    }
    if (!document.reference_image_hash) {
      throw new Error("El documento histórico no tiene imagen de referencia adjunta.");
    }

    const [company] = await rpc.searchRead("res.company", [], ["id", "name"], { limit: 1 });
    let [employee] = await rpc.searchRead(
      "hr.employee",
      [["name", "=", "Operario de taller (demo)"]],
      ["id", "name"],
      { limit: 1 }
    );
    if (!employee) {
      const employeeId = await rpc.create("hr.employee", {
        name: "Operario de taller (demo)",
        company_id: company.id,
      });
      employee = { id: employeeId, name: "Operario de taller (demo)" };
    }

    await rpc.call("sale.order", "action_confirm", [[cart.orderId]]);
    const [production] = await rpc.searchRead(
      "mrp.production",
      [["sale_line_id.order_id", "=", cart.orderId]],
      ["id", "name", "state", "infiniti_reference_image_attachment_id"],
      { limit: 1 }
    );
    if (!production) {
      throw new Error(`No se creó la orden de fabricación para el pedido ${cart.orderName}.`);
    }
    await rpc.call("mrp.production", "button_plan", [[production.id]]);
    const workorders = await rpc.searchRead(
      "mrp.workorder",
      [["production_id", "=", production.id]],
      ["id", "name", "sequence"],
      { order: "sequence, id" }
    );
    await rpc.write(
      "mrp.workorder",
      workorders.map((wo) => wo.id),
      { infiniti_employee_id: employee.id }
    );

    await login(page);

    // 01: materiales con su producto de inventario.
    await openAction(page, "infiniti_configurator.action_infiniti_material", "mel-white-18");
    await screenshot(page, "01-materiales-producto-inventario.png", log);

    // 02: centros de trabajo.
    await openAction(page, "mrp.mrp_workcenter_action", "Producción Melamina");
    await screenshot(page, "02-centros-trabajo.png", log);

    // 03: tipo de material con centro/operación.
    await openAction(page, "infiniti_configurator.action_infiniti_material_type", "Melamina");
    await page.locator("tr", { hasText: "melamine" }).first().click();
    await waitForForm(page, "Fabricación");
    await screenshot(page, "03-tipo-material-centro.png", log);

    // 04: ajustes de fabricación.
    await openAction(page, "infiniti_configurator.action_infiniti_settings", "Producto configurable");
    await page.locator(".o_data_row").first().click();
    await waitForForm(page, "Fabricación");
    await screenshot(page, "04-ajustes-fabricacion.png", log);

    // 05: configuración con la pestaña Fabricación.
    await openAction(page, "infiniti_configurator.action_infiniti_configuration", "INF-CFG-");
    await page.locator(".o_data_row").first().click();
    await waitForForm(page, "Fabricación");
    await page.getByRole("tab", { name: "Fabricación" }).click();
    await page.waitForTimeout(600);
    await screenshot(page, "05-configuracion-fabricacion.png", log);

    // 06: orden de fabricación planificada y asignada con despiece adjunto.
    await page.goto(`${BASE_URL}/odoo/action-mrp.mrp_production_action/${production.id}`, {
      waitUntil: "domcontentloaded",
      timeout: 30_000,
    });
    await waitForForm(page, production.name);
    await screenshot(page, "06-orden-fabricacion.png", log);

    // 07: trabajos por centro de trabajo (primer grupo expandido).
    await openAction(
      page,
      "infiniti_manufacturing.action_infiniti_workorders_by_center",
      "Producción Melamina"
    );
    await page.locator(".o_group_header").first().click();
    await page.waitForTimeout(700);
    await screenshot(page, "07-trabajos-por-centro.png", log);

    // 08: documento histórico del despiece.
    await page.goto(
      `${BASE_URL}/odoo/action-infiniti_manufacturing.action_infiniti_despiece_document/${document.id}`,
      { waitUntil: "domcontentloaded", timeout: 30_000 }
    );
    await waitForForm(page, "Snapshot JSON");
    await screenshot(page, "08-despiece-historico.png", log);

    // Completar el flujo real por RPC: iniciar/finalizar cada operación y cerrar la MO.
    for (const workorder of workorders) {
      await rpc.call("mrp.workorder", "button_start", [[workorder.id]]);
      await rpc.call("mrp.workorder", "button_finish", [[workorder.id]]);
    }
    await rpc.call("mrp.production", "button_mark_done", [[production.id]]);
    const [productionDone] = await rpc.searchRead(
      "mrp.production",
      [["id", "=", production.id]],
      ["id", "name", "state", "infiniti_business_state", "infiniti_progress_pct"],
      { limit: 1 }
    );
    const offcuts = await rpc.searchRead(
      "infiniti.offcut",
      [["production_id", "=", production.id]],
      ["id", "width_mm", "height_mm", "material_id"],
      { limit: 5 }
    );

    // 09: orden finalizada.
    await page.goto(`${BASE_URL}/odoo/action-mrp.mrp_production_action/${production.id}`, {
      waitUntil: "domcontentloaded",
      timeout: 30_000,
    });
    await waitForForm(page, "Finalizada");
    await screenshot(page, "09-orden-finalizada.png", log);

    if (errors.length > 0) {
      throw new Error(`Errores de JavaScript durante las capturas:\n${errors.join("\n")}`);
    }

    console.log(
      JSON.stringify(
        {
          order: cart.orderName,
          orderId: cart.orderId,
          configurationId: cart.configurationId,
          production: productionDone,
          employee: employee.name,
          referenceImage: {
            source: document.reference_image_source,
            mime: document.reference_image_mime,
            hash: document.reference_image_hash,
          },
          moReferenceImageAttachmentId: production.infiniti_reference_image_attachment_id?.[0] ?? null,
          offcuts: offcuts.length,
          captures: log,
        },
        null,
        2
      )
    );
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
