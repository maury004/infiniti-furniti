#!/usr/bin/env node
/**
 * Genera las capturas reales del instructivo de parametrización (FIX-001).
 *
 * Requisitos:
 *   - Stack Docker levantado (`docker compose up -d`) con Odoo 19, BFF y Nginx.
 *   - Microsoft Edge, Google Chrome o Chromium instalado en el sistema.
 *
 * Uso:
 *   npm run docs:screenshots
 *   INSTRUCTIVO_BASE_URL=http://localhost:8080 npm run docs:screenshots
 *   PLAYWRIGHT_CHROMIUM_EXECUTABLE=/ruta/al/navegador npm run docs:screenshots
 *
 * El script abre una sesión limpia contra `/configurador/`, recorre el asistente
 * y el modo experto con los dos arquetipos, añade el armario bajo escalera al
 * carrito real de Odoo y verifica `/shop/cart`. Las capturas se guardan en
 * `docs/guias/img/` y no contienen credenciales, tokens ni datos personales.
 *
 * Nota: `Añadir al carrito` crea un pedido borrador real en Odoo (carrito del
 * visitante anónimo). Cada ejecución de este script añade una línea a un carrito
 * nuevo, igual que haría un visitante en el navegador.
 */
import { existsSync, mkdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const OUT_DIR = join(ROOT, "docs", "guias", "img");
const BASE_URL = (process.env.INSTRUCTIVO_BASE_URL ?? "http://localhost:8080").replace(/\/+$/, "");

/** Ejemplo 1: armario bajo escalera (unidades en cm). */
const UNDER_STAIRS_EXAMPLE = {
  archetype: "under_stairs_cabinet",
  dimensionsCm: { width: 180, depth: 50, heightLeft: 190, heightRight: 110 },
  topCompartment: { enabled: true, heightCm: 35 },
  interior: { shelves: 3, drawers: 2, drawerGapMm: 4, openFactor: 1 },
  materials: { primaryId: "mel-white-18", secondaryId: "mel-oak-18", hardwareId: "kit-drawer-premium" },
};

/** Ejemplo 2: banco / mueble bajo (unidades en cm). */
const BENCH_EXAMPLE = {
  archetype: "custom_bench",
  dimensionsCm: { width: 140, depth: 40, height: 45 },
  interior: { shelves: 1, drawers: 1, drawerGapMm: 4 },
  materials: { primaryId: "mel-graphite-18", secondaryId: "mel-oak-18", hardwareId: "kit-drawer-basic" },
};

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

async function fetchJson(path) {
  const response = await fetch(`${BASE_URL}${path}`, { headers: { Accept: "application/json" } });
  if (!response.ok) {
    throw new Error(`GET ${path} respondió ${response.status}. ¿Está levantado el stack Docker?`);
  }
  return response.json();
}

function trackErrors(page, label, errors) {
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(`[${label}] console.error: ${message.text().slice(0, 300)}`);
    }
  });
  page.on("pageerror", (error) => {
    errors.push(`[${label}] pageerror: ${String(error).slice(0, 300)}`);
  });
}

async function settle(page, ms = 350) {
  await page.evaluate(
    () =>
      new Promise((resolveFrame) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolveFrame(undefined)));
      })
  );
  await page.waitForTimeout(ms);
}

async function waitForAppReady(page) {
  await page.goto(`${BASE_URL}/configurador/`, { waitUntil: "domcontentloaded", timeout: 30_000 });

  await page.waitForFunction(
    () => {
      const text = document.body.innerText;
      if (text.includes("No se pudo cargar el configurador")) return "error";
      return Boolean(
        document.querySelector("canvas") &&
          document.querySelector(".cart-bar .btn--cart") &&
          document.documentElement.dataset.themeVersion &&
          document.querySelectorAll(".sheet__piece").length > 0
      );
    },
    null,
    { timeout: 45_000 }
  );

  const loadError = await page.evaluate(() => document.body.innerText.includes("No se pudo cargar el configurador"));
  if (loadError) {
    const message = await page.locator(".screen-state").innerText().catch(() => "");
    throw new Error(`El configurador no cargó: ${message.replace(/\s+/g, " ").slice(0, 300)}`);
  }

  // El visor 3D es un chunk diferido: esperamos a que desaparezca el fallback.
  await page.waitForFunction(() => !document.querySelector(".stage-loading"), null, { timeout: 30_000 });
  await settle(page, 600);
}

async function screenshot(page, fileName, { log } = {}) {
  const outputPath = join(OUT_DIR, fileName);
  await page.screenshot({ path: outputPath, fullPage: false, animations: "disabled" });
  const size = statSync(outputPath).size;
  log.push(`${fileName} (${Math.round(size / 1024)} KB)`);
}

async function nextStep(page) {
  await page.getByRole("button", { name: /^Siguiente/ }).click();
  await settle(page, 250);
}

async function goToStep(page, stepNumber, title) {
  await page.getByRole("button", { name: `Paso ${stepNumber}: ${title}`, exact: true }).click();
  await settle(page, 250);
}

async function fillDimension(page, label, value) {
  const input = page.getByLabel(label, { exact: true }).first();
  await input.click();
  await input.fill(String(value));
  await input.blur();
}

async function waitForCaption(page, fragments) {
  await page.waitForFunction(
    (expected) => {
      const caption = document.querySelector(".stage-caption__dims")?.textContent ?? "";
      return expected.every((fragment) => caption.includes(fragment));
    },
    fragments,
    { timeout: 10_000 }
  );
}

async function setToggle(page, label, checked) {
  const toggle = page.locator(".toggle-field", { hasText: label }).locator('input[type="checkbox"]');
  if (checked) await toggle.check();
  else await toggle.uncheck();
  await settle(page, 200);
}

async function clickStepper(page, fieldLabel, direction, times = 1) {
  const field = page.locator(".stepper-field", { hasText: fieldLabel });
  const buttonName = direction === "add" ? /^Añadir / : /^Quitar /;
  const button = field.getByRole("button", { name: buttonName });
  for (let index = 0; index < times; index += 1) {
    await button.click();
    await settle(page, 120);
  }
}

async function chooseMaterial(page, radioName, materialId) {
  const input = page.locator(`input[name="${radioName}"][value="${materialId}"]`);
  if ((await input.count()) === 0) {
    throw new Error(`No se encontró el control ${radioName}=${materialId} en el catálogo de la UI.`);
  }
  const option = page.locator(`label.material-option:has(input[name="${radioName}"][value="${materialId}"])`).first();
  await option.scrollIntoViewIfNeeded();
  await option.click();
  await settle(page, 200);
  if (!(await input.isChecked())) {
    throw new Error(`No quedó seleccionado ${radioName}=${materialId}.`);
  }
}

async function setRangeToMax(page, selector) {
  const range = page.locator(selector);
  await range.focus();
  await range.press("End");
  await settle(page, 250);
}

async function scrollInspectorTo(page, selector, offset = -10) {
  await page.evaluate(
    ({ targetSelector, delta }) => {
      const inspector = document.querySelector(".inspector");
      const target = document.querySelector(targetSelector);
      if (!inspector || !target) throw new Error(`No se encontró ${targetSelector} en el inspector`);
      const inspectorRect = inspector.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      inspector.scrollTop += targetRect.top - inspectorRect.top + delta;
    },
    { targetSelector: selector, delta: offset }
  );
  await settle(page, 300);
}

async function scrollInspectorToTop(page) {
  await page.locator(".inspector").evaluate((element) => {
    element.scrollTop = 0;
  });
  await settle(page, 150);
}

async function scrollControlsToTop(page) {
  await page.locator(".controls-panel").evaluate((element) => {
    element.scrollTop = 0;
  });
  await settle(page, 150);
}

async function scrollControlsToBottom(page) {
  await page.locator(".controls-panel").evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await settle(page, 150);
}

async function scrollCutplanTableToRight(page) {
  await page.locator(".cutplan__table-wrap").evaluate((element) => {
    element.scrollLeft = element.scrollWidth;
  });
  await settle(page, 250);
}

function resolveCatalogIds(catalog) {
  const material = (preferredId, fallbackIndex) =>
    catalog.materials.find((item) => item.id === preferredId)?.id ?? catalog.materials[fallbackIndex]?.id;
  const hardware = (preferredId, fallbackIndex) =>
    catalog.hardware.find((item) => item.id === preferredId)?.id ?? catalog.hardware[fallbackIndex]?.id;

  const white = material(UNDER_STAIRS_EXAMPLE.materials.primaryId, 0);
  const oak = material(UNDER_STAIRS_EXAMPLE.materials.secondaryId, 1);
  const graphite = material(BENCH_EXAMPLE.materials.primaryId, 2);
  const premium = hardware(UNDER_STAIRS_EXAMPLE.materials.hardwareId, 0);
  const basic = hardware(BENCH_EXAMPLE.materials.hardwareId, 1);

  if (!white || !oak || !graphite || !premium || !basic) {
    throw new Error("El catálogo de Odoo no contiene los materiales o herrajes mínimos para el instructivo.");
  }

  const labelOf = (collection, id) => collection.find((item) => item.id === id)?.label ?? id;
  return {
    stairs: {
      primaryId: white,
      primary: labelOf(catalog.materials, white),
      secondaryId: oak,
      secondary: labelOf(catalog.materials, oak),
      hardwareId: premium,
      hardware: labelOf(catalog.hardware, premium),
    },
    bench: {
      primaryId: graphite,
      primary: labelOf(catalog.materials, graphite),
      secondaryId: oak,
      secondary: labelOf(catalog.materials, oak),
      hardwareId: basic,
      hardware: labelOf(catalog.hardware, basic),
    },
  };
}

async function captureUnderStairsFlow(browser, catalog, labels, log, errors) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    locale: "es-ES",
    colorScheme: "light",
  });
  const page = await context.newPage();
  trackErrors(page, "under_stairs_cabinet", errors);
  await waitForAppReady(page);

  // Paso 1 — Arquetipo (estado inicial: armario bajo escalera).
  const selectedArchetype = await page.locator('input[name="archetype"]:checked').getAttribute("value");
  if (selectedArchetype !== "under_stairs_cabinet") {
    await page.locator(".choice-card", { hasText: "Armario bajo escalera" }).click();
    await settle(page);
  }
  await scrollInspectorToTop(page);
  await screenshot(page, "01-arquetipo.png", { log });

  // Paso 2 — Dimensiones del ejemplo (180 × 50 × 190 / 110 cm).
  await nextStep(page);
  await fillDimension(page, "Ancho total", UNDER_STAIRS_EXAMPLE.dimensionsCm.width);
  await fillDimension(page, "Fondo", UNDER_STAIRS_EXAMPLE.dimensionsCm.depth);
  await fillDimension(page, "Alto lado izquierdo", UNDER_STAIRS_EXAMPLE.dimensionsCm.heightLeft);
  await fillDimension(page, "Alto lado derecho", UNDER_STAIRS_EXAMPLE.dimensionsCm.heightRight);
  await waitForCaption(page, ["180 cm", "50 cm", "190 cm", "110 cm"]);
  await settle(page, 450);
  await screenshot(page, "02-dimensiones.png", { log });

  // Paso 3 — Maletero superior.
  await nextStep(page);
  await setToggle(page, "Añadir maletero superior", true);
  await fillDimension(page, "Alto del maletero", UNDER_STAIRS_EXAMPLE.topCompartment.heightCm);
  await settle(page, 450);
  await screenshot(page, "03-maletero.png", { log });

  // Paso 4 — Interior: 3 repisas, 2 cajones, holgura 4 mm y cajones abiertos.
  await nextStep(page);
  await clickStepper(page, "Repisas", "add", 1); // 2 -> 3
  await setRangeToMax(page, "#open-factor");
  await page.waitForFunction(
    () => document.querySelector("#open-factor")?.value === "1" && document.body.innerText.includes("100 %"),
    null,
    { timeout: 5_000 }
  );
  await settle(page, 650);
  await screenshot(page, "04-interior.png", { log });

  // Paso 5 — Materiales y herrajes.
  await nextStep(page);
  await chooseMaterial(page, "material-primaryId", labels.stairs.primaryId);
  await chooseMaterial(page, "material-secondaryId", labels.stairs.secondaryId);
  await chooseMaterial(page, "hardware", labels.stairs.hardwareId);
  await scrollControlsToTop(page);
  await settle(page, 400);
  await screenshot(page, "05-materiales.png", { log });
  await scrollControlsToBottom(page);
  await settle(page, 300);
  await screenshot(page, "05b-materiales-herraje.png", { log });
  await scrollControlsToTop(page);

  // Paso 6 — Resumen y comprobaciones.
  await nextStep(page);
  await page.locator(".issues-empty").waitFor({ state: "visible", timeout: 5_000 });
  const cartButton = page.locator(".btn--cart");
  if (await cartButton.isDisabled()) {
    throw new Error("La configuración del ejemplo under_stairs_cabinet no es válida: el botón de carrito está deshabilitado.");
  }
  await settle(page, 400);
  await screenshot(page, "06-resumen.png", { log });

  // Modo experto.
  await page.getByRole("button", { name: "Experto", exact: true }).click();
  await page.locator(".expert-section").first().waitFor({ state: "visible", timeout: 5_000 });
  await settle(page, 450);
  await screenshot(page, "07-experto.png", { log });

  // Unidades en mm sobre el paso de dimensiones.
  await page.getByRole("button", { name: "mm", exact: true }).click();
  await settle(page, 250);
  await page.getByRole("button", { name: "Asistente", exact: true }).click();
  await settle(page, 250);
  await goToStep(page, 2, "Dimensiones");
  await waitForCaption(page, ["1800 mm", "500 mm", "1900 mm", "1100 mm"]);
  await settle(page, 400);
  await screenshot(page, "08-unidades-mm.png", { log });

  // Despiece 2D (en mm) y tabla de componentes y cantos.
  await scrollInspectorTo(page, "#cutplan-title", -14);
  await screenshot(page, "09-despiece.png", { log });

  await scrollInspectorTo(page, "#cutplan-demand-title", 120);
  await screenshot(page, "10-componentes-cantos.png", { log });
  await scrollCutplanTableToRight(page);
  await screenshot(page, "10b-componentes-cantos-bordes.png", { log });
  await scrollInspectorToTop(page);

  // Volver a cm, paso Resumen y añadir al carrito real de Odoo.
  await page.getByRole("button", { name: "cm", exact: true }).click();
  await settle(page, 200);
  await goToStep(page, 6, "Resumen");
  await page.locator(".issues-empty").waitFor({ state: "visible", timeout: 5_000 });
  await cartButton.click();
  await page.locator(".cart-success").waitFor({ state: "visible", timeout: 30_000 });
  const successText = (await page.locator(".cart-success").innerText()).replace(/\s+/g, " ");
  if (!/Pedido\s+\S+/.test(successText)) {
    throw new Error(`Odoo no devolvió el nombre del pedido en la confirmación: ${successText}`);
  }
  await settle(page, 500);
  await screenshot(page, "11-carrito.png", { log });

  // Verificación en el carrito de Odoo (`/shop/cart`).
  const cartLink = page.locator(".cart-success a.btn");
  const cartHref = await cartLink.getAttribute("href");
  await Promise.all([
    page.waitForURL((url) => url.pathname.includes("/shop/cart"), { timeout: 30_000 }),
    cartLink.click(),
  ]);
  await page.waitForLoadState("load");
  await settle(page, 900);
  const cartText = await page.evaluate(() => document.body.innerText.replace(/\s+/g, " "));
  const productName = catalog.product?.name?.split("]").pop()?.trim() ?? "Mueble a medida";
  if (!cartText.includes(productName) && !/carrito|cart/i.test(cartText)) {
    throw new Error(`La página /shop/cart no parece contener el carrito: ${cartText.slice(0, 200)}`);
  }
  await screenshot(page, "12-shop-cart.png", { log });
  log.push(`Carrito verificado en ${cartHref ?? "/shop/cart"} (${successText}).`);

  await context.close();
}

async function captureMobile(browser, log, errors) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    locale: "es-ES",
    colorScheme: "light",
  });
  const page = await context.newPage();
  trackErrors(page, "mobile", errors);
  await waitForAppReady(page);
  await screenshot(page, "13-movil.png", { log });

  await page.locator(".controls-panel").evaluate((element) => element.scrollIntoView({ block: "start" }));
  await settle(page, 450);
  await screenshot(page, "14-movil-parametros.png", { log });
  await context.close();
}

async function captureBenchFlow(browser, catalog, labels, log, errors) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    locale: "es-ES",
    colorScheme: "light",
  });
  const page = await context.newPage();
  trackErrors(page, "custom_bench", errors);
  await waitForAppReady(page);

  // Paso 1 — elegir el arquetipo Banco / mueble bajo.
  await page.locator(".choice-card", { hasText: "Banco / mueble bajo" }).click();
  await page.waitForFunction(
    () => document.querySelector(".stage-caption strong")?.textContent?.includes("Banco / mueble bajo"),
    null,
    { timeout: 10_000 }
  );
  await settle(page, 400);

  // Paso 2 — dimensiones del ejemplo (140 × 40 × 45 cm, altura uniforme).
  await nextStep(page);
  await fillDimension(page, "Ancho total", BENCH_EXAMPLE.dimensionsCm.width);
  await fillDimension(page, "Fondo", BENCH_EXAMPLE.dimensionsCm.depth);
  await fillDimension(page, "Alto", BENCH_EXAMPLE.dimensionsCm.height);
  await waitForCaption(page, ["140 cm", "40 cm", "45 cm"]);
  await settle(page, 400);

  // Paso 3 — maletero (no aplica en este ejemplo, se deja desactivado).
  await nextStep(page);

  // Paso 4 — 1 repisa, 1 cajón, holgura 4 mm.
  await nextStep(page);
  await clickStepper(page, "Repisas", "remove", 1); // 2 -> 1
  await clickStepper(page, "Cajones", "remove", 1); // 2 -> 1
  await settle(page, 350);

  // Paso 5 — materiales y herrajes del ejemplo.
  await nextStep(page);
  await chooseMaterial(page, "material-primaryId", labels.bench.primaryId);
  await chooseMaterial(page, "material-secondaryId", labels.bench.secondaryId);
  await chooseMaterial(page, "hardware", labels.bench.hardwareId);
  await settle(page, 450);

  // Paso 6 — resumen válido y despiece con el tablero del material principal.
  await nextStep(page);
  await page.locator(".issues-empty").waitFor({ state: "visible", timeout: 5_000 });
  await settle(page, 450);
  await screenshot(page, "15-banco-resumen.png", { log });

  await scrollInspectorTo(page, "#cutplan-title", -14);
  const inspectorText = (await page.locator(".inspector").innerText()).replace(/\s+/g, " ");
  const primaryMaterial = catalog.materials.find((material) => material.id === labels.bench.primaryId);
  if (primaryMaterial) {
    const expectedBoards =
      Array.isArray(primaryMaterial.boardSizes) && primaryMaterial.boardSizes.length > 0
        ? primaryMaterial.boardSizes.map((size) => `${size.widthMm} × ${size.heightMm}`)
        : primaryMaterial.boardWidthMm && primaryMaterial.boardHeightMm
          ? [`${primaryMaterial.boardWidthMm} × ${primaryMaterial.boardHeightMm}`]
          : [];
    if (expectedBoards.length > 0 && !expectedBoards.some((board) => inspectorText.includes(board))) {
      throw new Error(
        `El despiece del banco no muestra ninguno de los tableros de ${primaryMaterial.label}: ${expectedBoards.join(", ")}.`
      );
    }
  }
  await screenshot(page, "16-banco-despiece.png", { log });

  const cartDisabled = await page.locator(".btn--cart").isDisabled();
  if (cartDisabled) {
    throw new Error("La configuración del ejemplo custom_bench no es válida: el botón de carrito está deshabilitado.");
  }
  await context.close();
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });

  const health = await fetchJson("/api/health");
  if (!health.ok) throw new Error("El BFF no respondió ok en /api/health.");
  const catalog = await fetchJson("/api/v1/catalog");
  const theme = await fetchJson("/api/v1/theme");
  const labels = resolveCatalogIds(catalog);

  const executablePath = findChromiumExecutable();
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--hide-scrollbars", "--force-color-profile=srgb"],
  });

  const log = [];
  const errors = [];
  try {
    await captureUnderStairsFlow(browser, catalog, labels, log, errors);
    await captureMobile(browser, log, errors);
    await captureBenchFlow(browser, catalog, labels, log, errors);
  } finally {
    await browser.close();
  }

  console.log(`Capturas generadas en ${OUT_DIR}`);
  for (const line of log) console.log(`  - ${line}`);
  console.log(
    `Catálogo ${catalog.version} · ${catalog.currency} · tema ${theme.version} · ${catalog.materials.length} materiales · ${labels.stairs.primary} / ${labels.bench.primary}`
  );

  if (errors.length > 0) {
    console.error(`\nSe detectaron ${errors.length} error(es) de consola/navegador:`);
    for (const error of errors) console.error(`  - ${error}`);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(`\nNo se pudieron generar las capturas: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
