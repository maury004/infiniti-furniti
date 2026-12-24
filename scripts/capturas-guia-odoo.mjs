#!/usr/bin/env node
/**
 * Genera las capturas reales de la guía de administración del catálogo en Odoo.
 *
 * Requisitos:
 *   - Stack Docker levantado (`docker compose up -d`) con Odoo 19 accesible en /odoo.
 *   - Microsoft Edge, Google Chrome o Chromium instalado en el sistema.
 *   - Usuario administrador de Odoo (por defecto admin/admin del entorno de integración).
 *
 * Uso:
 *   npm run docs:screenshots:odoo
 *   ODOO_BASE_URL=http://localhost:8080 npm run docs:screenshots:odoo
 *   ODOO_ADMIN_LOGIN=admin ODOO_ADMIN_PASSWORD=... PLAYWRIGHT_CHROMIUM_EXECUTABLE=/ruta/navegador npm run docs:screenshots:odoo
 *
 * El script inicia sesión como administrador, recorre las vistas del menú
 * Configurador (solo lectura, sin modificar datos) y guarda las capturas en
 * `docs/guias/img/odoo/`. No imprime ni guarda credenciales en las imágenes.
 */
import { existsSync, mkdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const OUT_DIR = join(ROOT, "docs", "guias", "img", "odoo");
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
      "No se encontró Edge, Chrome ni Chromium. Instálalo o define PLAYWRIGHT_CHROMIUM_EXECUTABLE con la ruta del navegador."
    );
  }
  return found;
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
  await page.waitForTimeout(700);
}

async function waitForForm(page, expectedText) {
  await page.waitForSelector(".o_form_view", { timeout: 30_000 });
  if (expectedText) {
    await page.getByText(expectedText, { exact: false }).first().waitFor({ timeout: 30_000 });
  }
  await page.waitForTimeout(700);
}

async function openAction(page, action, listText) {
  await page.goto(
    `${BASE_URL}/odoo/action-infiniti_configurator.${action}`,
    { waitUntil: "domcontentloaded", timeout: 30_000 }
  );
  await waitForList(page, listText);
}

async function login(page) {
  await page.goto(`${BASE_URL}/web/login`, { waitUntil: "domcontentloaded", timeout: 30_000 });
  const loginInput = page.locator('input[name="login"]');
  if ((await loginInput.count()) === 0) {
    // Ya había sesión iniciada en el contexto nuevo (poco probable): continuar.
    await page.waitForSelector(".o_main_navbar", { timeout: 30_000 });
    return;
  }
  await loginInput.fill(LOGIN);
  await page.locator('input[name="password"]').fill(PASSWORD);
  await page.getByRole("button", { name: /Log in|Iniciar sesión/i }).click();
  await page.waitForURL(/\/odoo(\/|$)/, { timeout: 30_000 }).catch(async () => {
    const body = (await page.locator("body").innerText()).slice(0, 300).replace(/\s+/g, " ");
    throw new Error(`No se pudo iniciar sesión en Odoo como administrador: ${body}`);
  });
  await waitForListOrNavbar(page);
}

async function waitForListOrNavbar(page) {
  await page.waitForSelector(".o_main_navbar", { timeout: 30_000 });
  await page.waitForTimeout(1800);
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const log = [];
  const errors = [];
  const executablePath = findChromiumExecutable();
  const browser = await chromium.launch({ executablePath, headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: "es-ES",
  });
  const page = await context.newPage();
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(`console.error: ${message.text().slice(0, 300)}`);
    }
  });
  page.on("pageerror", (error) => errors.push(`pageerror: ${String(error).slice(0, 300)}`));

  try {
    await login(page);

    // 01: menú Catálogo desplegado sobre la lista de Arquetipos.
    await openAction(page, "action_infiniti_archetype", "under_stairs_cabinet");
    await page.getByText("Catálogo", { exact: true }).first().click();
    await page.getByText("Tipos de material", { exact: true }).first().waitFor({ timeout: 10_000 });
    await page.waitForTimeout(350);
    await screenshot(page, "01-menu-configurador.png", log);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(250);

    // 02: listado de arquetipos.
    await screenshot(page, "02-arquetipos-lista.png", log);

    // 03 y 04: formulario de arquetipo (parte superior y límites/restricciones).
    await page.locator("tr", { hasText: "under_stairs_cabinet" }).first().click();
    await waitForForm(page, "VALORES RECOMENDADOS");
    await screenshot(page, "03-arquetipo-formulario.png", log);
    await page.mouse.move(720, 500);
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(450);
    await page.getByText("RESTRICCIONES DE CATÁLOGO", { exact: false }).first().waitFor({ timeout: 10_000 });
    await screenshot(page, "04-arquetipo-limites.png", log);

    // 05: tipos de material.
    await openAction(page, "action_infiniti_material_type", "Melamina texturizada");
    await screenshot(page, "05-tipos-material.png", log);

    // 06: colores de material.
    await openAction(page, "action_infiniti_material_color", "Roble natural");
    await screenshot(page, "06-colores-material.png", log);

    // 07: materiales (tipo y color normalizados).
    await openAction(page, "action_infiniti_material", "mel-white-18");
    await screenshot(page, "07-materiales-lista.png", log);

    // 08: formulario de material con tipo, color, PBR y tamaños de tablero.
    await page.locator("tr", { hasText: "mel-white-18" }).first().click();
    await waitForForm(page, "Tamaños de tablero");
    await screenshot(page, "08-material-formulario.png", log);

    if (errors.length > 0) {
      throw new Error(`Errores de JavaScript durante las capturas:\n${errors.join("\n")}`);
    }
  } finally {
    await browser.close();
  }

  console.log(`Capturas de la guía de administración generadas en ${OUT_DIR}:`);
  for (const line of log) console.log(`- ${line}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
