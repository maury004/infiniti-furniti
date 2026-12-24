import {
  solveGeometry,
  type Catalog,
  type ConfiguratorState,
  type PanelBox,
  type ReferenceImagePayload,
} from "../core";
import { getSceneReferenceCapture } from "../scene/captureRegistry";

const MAX_WIDTH = 960;
const MAX_HEIGHT = 720;
const JPEG_QUALITY = 0.84;
const BACKGROUND = "#f2f0ec";

function isDataImage(value: unknown): value is string {
  return typeof value === "string" && /^data:image\/(?:png|jpeg|webp);base64,/.test(value);
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("No se pudo cargar la imagen de referencia."));
    image.src = dataUrl;
  });
}

async function normalizeToJpeg(rawDataUrl: string): Promise<string | null> {
  if (typeof document === "undefined" || !isDataImage(rawDataUrl)) return null;
  const image = await loadImage(rawDataUrl);
  if (!image.naturalWidth || !image.naturalHeight) return null;
  const scale = Math.min(1, MAX_WIDTH / image.naturalWidth, MAX_HEIGHT / image.naturalHeight);
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);
  const jpeg = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
  return isDataImage(jpeg) ? jpeg : null;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

function panelCorners(panel: PanelBox): Vec3[] {
  const hx = panel.sizeMm.x / 2;
  const hy = panel.sizeMm.y / 2;
  const hz = panel.sizeMm.z / 2;
  const cos = Math.cos(panel.rotationZRad);
  const sin = Math.sin(panel.rotationZRad);
  const corners: Vec3[] = [];
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const lx = sx * hx;
        const ly = sy * hy;
        const lz = sz * hz;
        corners.push({
          x: panel.positionMm.x + lx * cos - ly * sin,
          y: panel.positionMm.y + lx * sin + ly * cos,
          z: panel.positionMm.z + lz,
        });
      }
    }
  }
  return corners;
}

function cornerIndex(x: number, y: number, z: number): number {
  return (x ? 4 : 0) + (y ? 2 : 0) + (z ? 1 : 0);
}

function drawFallbackReferenceImage(
  config: ConfiguratorState,
  catalog: Catalog
): string | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 880;
  canvas.height = 660;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const model = solveGeometry(config, catalog);
  const panels = model.panels
    .map((panel) => ({ panel, corners: panelCorners(panel) }))
    .sort(
      (a, b) =>
        a.panel.positionMm.z - b.panel.positionMm.z ||
        a.panel.positionMm.y - b.panel.positionMm.y ||
        a.panel.id.localeCompare(b.panel.id)
    );
  const allPoints = panels.flatMap((entry) => entry.corners);
  if (allPoints.length === 0) return null;

  const obliqueZ = 0.42;
  const obliqueY = 0.26;
  const projected = (point: Vec3) => ({
    x: point.x + point.z * obliqueZ,
    y: point.y + point.z * obliqueY,
  });
  const rawPoints = allPoints.map(projected);
  const minX = Math.min(...rawPoints.map((point) => point.x));
  const maxX = Math.max(...rawPoints.map((point) => point.x));
  const minY = Math.min(...rawPoints.map((point) => point.y));
  const maxY = Math.max(...rawPoints.map((point) => point.y));

  const padding = 70;
  const titleHeight = 54;
  const availableW = canvas.width - padding * 2;
  const availableH = canvas.height - padding * 2 - titleHeight;
  const scale = Math.min(availableW / Math.max(1, maxX - minX), availableH / Math.max(1, maxY - minY));
  const offsetX = padding + (availableW - (maxX - minX) * scale) / 2;
  const offsetY = padding + titleHeight + (availableH - (maxY - minY) * scale) / 2;
  const toCanvas = (point: Vec3) => {
    const p = projected(point);
    return {
      x: offsetX + (p.x - minX) * scale,
      y: offsetY + (maxY - p.y) * scale,
    };
  };

  const colors = new Map(catalog.materials.map((material) => [material.id, material.colorHex]));
  const shadeColor = (hex: string, factor: number): string => {
    const match = /^#([0-9a-fA-F]{6})$/.exec(hex);
    if (!match) return hex;
    const value = parseInt(match[1]!, 16);
    const r = Math.min(255, Math.max(0, Math.round(((value >> 16) & 255) * factor)));
    const g = Math.min(255, Math.max(0, Math.round(((value >> 8) & 255) * factor)));
    const b = Math.min(255, Math.max(0, Math.round((value & 255) * factor)));
    return `rgb(${r}, ${g}, ${b})`;
  };

  const drawFace = (points: Vec3[], fill: string) => {
    ctx.beginPath();
    points.forEach((point, index) => {
      const screen = toCanvas(point);
      if (index === 0) ctx.moveTo(screen.x, screen.y);
      else ctx.lineTo(screen.x, screen.y);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = "rgba(30, 30, 30, 0.28)";
    ctx.lineWidth = 1;
    ctx.stroke();
  };

  for (const { panel, corners } of panels) {
    const base = colors.get(panel.materialId) ?? "#c8b8a0";
    const face = (x: 0 | 1, y: 0 | 1, z: 0 | 1) =>
      corners[cornerIndex(x, y, z)]!;
    // Cara frontal (z=1), superior (y=1) y lateral derecha (x=1); suficiente para una referencia esquemática.
    drawFace(
      [face(0, 0, 1), face(1, 0, 1), face(1, 1, 1), face(0, 1, 1)],
      shadeColor(base, 1.0)
    );
    drawFace(
      [face(0, 1, 0), face(1, 1, 0), face(1, 1, 1), face(0, 1, 1)],
      shadeColor(base, 1.12)
    );
    drawFace(
      [face(1, 0, 0), face(1, 1, 0), face(1, 1, 1), face(1, 0, 1)],
      shadeColor(base, 0.78)
    );
  }

  const archetype = catalog.archetypes.find(
    (item) => item.id === config.archetype || item.code === config.archetype
  );
  const heights =
    config.dimensions.heightLeftCm === config.dimensions.heightRightCm
      ? `${config.dimensions.heightLeftCm}`
      : `${config.dimensions.heightLeftCm}/${config.dimensions.heightRightCm}`;
  const title = `${archetype?.label ?? config.archetype} · ${config.dimensions.widthCm}×${config.dimensions.depthCm}×${heights} cm`;
  ctx.fillStyle = "#2c2a27";
  ctx.font = "600 24px Arial, Helvetica, sans-serif";
  ctx.fillText(title, padding, 34);
  ctx.fillStyle = "#6d6862";
  ctx.font = "15px Arial, Helvetica, sans-serif";
  ctx.fillText("Referencia visual 2D (sin WebGL) · uso interno de fabricación", padding, 56);

  const jpeg = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
  return isDataImage(jpeg) ? jpeg : null;
}

/**
 * Obtiene la imagen de referencia del mueble configurado: primero intenta capturar
 * la escena 3D (WebGL) y, si no está disponible o falla, dibuja una referencia 2D.
 */
export async function captureReferenceImage(
  config: ConfiguratorState,
  catalog: Catalog
): Promise<ReferenceImagePayload | null> {
  try {
    const capture = getSceneReferenceCapture();
    const raw = capture?.();
    if (raw) {
      const normalized = await normalizeToJpeg(raw);
      if (normalized) return { dataUrl: normalized, source: "scene" };
    }
  } catch {
    // Fallback a la referencia 2D.
  }
  try {
    const fallback = drawFallbackReferenceImage(config, catalog);
    if (fallback) return { dataUrl: fallback, source: "fallback" };
  } catch {
    // Sin canvas disponible: Odoo generará una referencia de respaldo.
  }
  return null;
}
