#!/usr/bin/env node
/**
 * Genera las capturas reales del sitio web Odoo (FIX-021).
 *
 * Requisitos:
 *   - Stack Docker levantado (`docker compose up -d`) con Odoo 19 y Website/eCommerce.
 *   - Microsoft Edge, Google Chrome o Chromium instalado en el sistema.
 *
 * Uso:
 *   npm run docs:screenshots:web
 *   ODOO_BASE_URL=http://localhost:8080 npm run docs:screenshots:web
 *   PLAYWRIGHT_CHROMIUM_EXECUTABLE=/ruta/navegador npm run docs:screenshots:web
 *
 * Las capturas se guardan en `docs/guias/img/web/`. El script es de solo
 * lectura: no crea pedidos ni modifica datos de Odoo.
 */
import { existsSync, mkdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const OUT_DIR = join(ROOT, "docs", "guias", "img", "web");
const BASE_URL = (process.env.ODOO_BASE_URL ?? "http://localhost:8080").replace(/\/+$/, "");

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

async function shot(page, fileName, log) {
  const path = join(OUT_DIR, fileName);
  await page.screenshot({ path, fullPage: true, animations: "disabled" });
  log.push(`${fileName} (${Math.round(statSync(path).size / 1024)} KB)`);
}

async function checkLinks(page, expected, label) {
  const html = await page.content();
  for (const snippet of expected) {
    if (!html.includes(snippet)) {
      throw new Error(`${label}: no se encontró el enlace/referencia esperada: ${snippet}`);
    }
  }
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const log = [];
  const errors = [];
  const browser = await chromium.launch({
    executablePath: findChromiumExecutable(),
    headless: true,
  });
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

  const pages = [
    {
      name: "01-inicio.png",
      url: "/",
      expected: [
        "Muebles a medida y todo para organizar tu espacio",
        "/configurador/?arquetipo=under_stairs_cabinet",
        "/configurador/?arquetipo=custom_bench",
        "/muebles-a-medida",
        "/shop",
      ],
    },
    {
      name: "02-muebles-a-medida.png",
      url: "/muebles-a-medida",
      expected: [
        "Configurar este arquetipo",
        "Ver producto en la tienda",
        "/configurador/?arquetipo=under_stairs_cabinet",
        "/configurador/?arquetipo=custom_bench",
      ],
    },
    {
      name: "03-fabrica.png",
      url: "/fabrica",
      expected: ["Nuestra fábrica: tecnología, oficio y materiales", "/configurador/", "/shop"],
    },
    {
      name: "04-contacto.png",
      url: "/contacto",
      expected: ["contactus_form", "/configurador/", "/shop", "/privacidad"],
    },
  ];

  try {
    for (const item of pages) {
      await page.goto(`${BASE_URL}${item.url}`, {
        waitUntil: "domcontentloaded",
        timeout: 30_000,
      });
      await page.waitForTimeout(700);
      await checkLinks(page, item.expected, item.url);
      // Fuerza la carga de imágenes diferidas antes de la captura completa.
      await page.evaluate(async () => {
        const images = Array.from(document.querySelectorAll("img"));
        images.forEach((img) => {
          img.loading = "eager";
        });
        await Promise.all(
          images.map(
            (img) =>
              new Promise((resolveImage) => {
                if (img.complete) return resolveImage();
                img.addEventListener("load", resolveImage, { once: true });
                img.addEventListener("error", resolveImage, { once: true });
                setTimeout(resolveImage, 1500);
              })
          )
        );
      });
      await page.waitForTimeout(400);
      await shot(page, item.name, log);
    }

    // Producto publicado de ejemplo: enlaces cruzados a configuradores y ficha completa.
    await page.goto(`${BASE_URL}/shop`, { waitUntil: "domcontentloaded", timeout: 30_000 });
    await checkLinks(
      page,
      [
        "Caja organizadora plegable 30×30 cm gris x1",
        "Corredera telescópica 45 cm para cajón (par)",
        "Tablero de melamina 18 mm",
        "Armario bajo escalera a medida",
        "Banco / mueble bajo a medida",
      ],
      "/shop"
    );
    await shot(page, "05-tienda.png", log);

    const productHref = await page
      .locator('a[href*="org-caja-pleg-30-gris"]')
      .first()
      .getAttribute("href");
    if (!productHref) {
      throw new Error("No se encontró en /shop el enlace al producto de ejemplo ORG-CAJA-PLEG-30-GRIS.");
    }
    await page.goto(`${BASE_URL}${productHref}`, { waitUntil: "domcontentloaded", timeout: 30_000 });
    await page.waitForTimeout(500);
    await checkLinks(
      page,
      [
        "¿Necesitas un mueble a medida?",
        "Configuradores por arquetipo",
        "/configurador/",
        "/configurador/?arquetipo=under_stairs_cabinet",
        "/configurador/?arquetipo=custom_bench",
        "/muebles-a-medida",
        "Ficha técnica",
      ],
      "ficha de producto"
    );
    await shot(page, "06-producto-enlaces-configurador.png", log);

    // Producto de arquetipo: la tienda lo muestra como producto configurable y
    // reemplaza el carrito directo por el acceso al configurador con deep link.
    await page.goto(`${BASE_URL}/shop`, { waitUntil: "domcontentloaded", timeout: 30_000 });
    const archetypeProductHref = await page
      .locator('a[href*="inf-arch-under-stairs-cabinet"]')
      .first()
      .getAttribute("href");
    if (!archetypeProductHref) {
      throw new Error("No se encontró en /shop el producto del arquetipo under_stairs_cabinet.");
    }
    await page.goto(`${BASE_URL}${archetypeProductHref}`, {
      waitUntil: "domcontentloaded",
      timeout: 30_000,
    });
    await page.waitForTimeout(600);
    await checkLinks(
      page,
      [
        "Configura tu",
        "Armario bajo escalera",
        "Configurar este arquetipo",
        "/configurador/?arquetipo=under_stairs_cabinet",
        "Producto configurable",
      ],
      "producto de arquetipo"
    );
    const addWrapDisplay = await page
      .locator("#add_to_cart_wrap")
      .evaluate((element) => getComputedStyle(element).display)
      .catch(() => "missing");
    if (addWrapDisplay !== "none" && addWrapDisplay !== "missing") {
      throw new Error(
        `El carrito directo debe ocultarse en el producto de arquetipo (display=${addWrapDisplay}).`
      );
    }
    await shot(page, "07-producto-arquetipo.png", log);

    if (errors.length > 0) {
      throw new Error(`Errores de JavaScript durante las capturas:\n${errors.join("\n")}`);
    }
  } finally {
    await browser.close();
  }

  console.log(`Capturas del sitio web generadas en ${OUT_DIR}:`);
  for (const line of log) console.log(`- ${line}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
