import * as THREE from "three";

const VIEW_WIDTH = 500;
const VIEW_HEIGHT = 1000;
const TEXTURE_WIDTH = 512;
const TEXTURE_HEIGHT = 1024;
const CENTER_X = VIEW_WIDTH / 2;

/** Altura dibujada de la persona respecto a la textura (deja margen arriba). */
export const HUMAN_SILHOUETTE_HEIGHT_FRACTION = 996 / VIEW_HEIGHT;
/** Relación ancho/alto de la textura de la silueta. */
export const HUMAN_SILHOUETTE_ASPECT = TEXTURE_WIDTH / TEXTURE_HEIGHT;

function drawHead(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.bezierCurveTo(23, 4, 40, 20, 40, 50);
  ctx.bezierCurveTo(40, 62, 39, 70, 43, 77);
  ctx.bezierCurveTo(48, 82, 49, 94, 44, 99);
  ctx.bezierCurveTo(41, 103, 38, 102, 37, 101);
  ctx.bezierCurveTo(37, 116, 28, 134, 12, 140);
  ctx.bezierCurveTo(5, 143, -5, 143, -12, 140);
  ctx.bezierCurveTo(-28, 134, -37, 116, -37, 101);
  ctx.bezierCurveTo(-38, 102, -41, 103, -44, 99);
  ctx.bezierCurveTo(-49, 94, -48, 82, -43, 77);
  ctx.bezierCurveTo(-39, 70, -40, 62, -40, 50);
  ctx.bezierCurveTo(-40, 20, -23, 4, 0, 4);
  ctx.closePath();
  ctx.fill();
}

function drawNeck(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.moveTo(-17, 132);
  ctx.lineTo(17, 132);
  ctx.bezierCurveTo(19, 156, 24, 168, 29, 182);
  ctx.lineTo(-29, 182);
  ctx.bezierCurveTo(-24, 168, -19, 156, -17, 132);
  ctx.closePath();
  ctx.fill();
}

function drawTorso(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.moveTo(-28, 175);
  ctx.bezierCurveTo(-50, 180, -78, 188, -92, 210);
  ctx.bezierCurveTo(-100, 228, -94, 260, -82, 292);
  ctx.bezierCurveTo(-70, 330, -64, 365, -60, 405);
  ctx.bezierCurveTo(-58, 435, -70, 460, -82, 482);
  ctx.bezierCurveTo(-88, 495, -82, 516, -62, 528);
  ctx.bezierCurveTo(-42, 540, -20, 546, 0, 546);
  ctx.bezierCurveTo(20, 546, 42, 540, 62, 528);
  ctx.bezierCurveTo(82, 516, 88, 495, 82, 482);
  ctx.bezierCurveTo(70, 460, 58, 435, 60, 405);
  ctx.bezierCurveTo(64, 365, 70, 330, 82, 292);
  ctx.bezierCurveTo(94, 260, 100, 228, 92, 210);
  ctx.bezierCurveTo(78, 188, 50, 180, 28, 175);
  ctx.closePath();
  ctx.fill();
}

function drawArm(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.moveTo(-70, 200);
  ctx.bezierCurveTo(-96, 204, -116, 230, -124, 276);
  ctx.bezierCurveTo(-128, 318, -124, 352, -116, 392);
  ctx.bezierCurveTo(-110, 432, -102, 488, -96, 548);
  ctx.bezierCurveTo(-95, 562, -100, 578, -99, 598);
  ctx.bezierCurveTo(-98, 622, -90, 646, -80, 650);
  ctx.bezierCurveTo(-70, 652, -63, 636, -63, 616);
  ctx.bezierCurveTo(-63, 596, -67, 578, -67, 560);
  ctx.bezierCurveTo(-68, 528, -70, 486, -73, 446);
  ctx.bezierCurveTo(-75, 422, -72, 405, -70, 386);
  ctx.bezierCurveTo(-66, 346, -68, 302, -70, 270);
  ctx.bezierCurveTo(-72, 236, -84, 212, -94, 202);
  ctx.closePath();
  ctx.fill();
}

function drawLeg(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.moveTo(-84, 490);
  ctx.bezierCurveTo(-92, 540, -92, 600, -86, 660);
  ctx.bezierCurveTo(-82, 690, -78, 708, -78, 730);
  ctx.bezierCurveTo(-82, 770, -84, 820, -80, 866);
  ctx.bezierCurveTo(-76, 900, -72, 930, -68, 950);
  ctx.bezierCurveTo(-78, 964, -90, 980, -94, 1000);
  ctx.lineTo(-18, 1000);
  ctx.bezierCurveTo(-19, 984, -22, 968, -22, 952);
  ctx.bezierCurveTo(-14, 920, -8, 872, -10, 830);
  ctx.bezierCurveTo(-12, 800, -16, 770, -16, 742);
  ctx.bezierCurveTo(-14, 690, -8, 630, 0, 546);
  ctx.bezierCurveTo(-30, 544, -64, 520, -84, 490);
  ctx.closePath();
  ctx.fill();
}

function drawCentered(
  ctx: CanvasRenderingContext2D,
  draw: (ctx: CanvasRenderingContext2D) => void
) {
  ctx.save();
  ctx.translate(CENTER_X, 0);
  draw(ctx);
  ctx.restore();
}

function drawMirrored(
  ctx: CanvasRenderingContext2D,
  draw: (ctx: CanvasRenderingContext2D) => void
) {
  drawCentered(ctx, draw);
  ctx.save();
  ctx.translate(CENTER_X, 0);
  ctx.scale(-1, 1);
  draw(ctx);
  ctx.restore();
}

/**
 * Dibuja una silueta humana adulta de pie, con proporciones anatómicas,
 * brazos junto al cuerpo y los pies apoyados en el borde inferior (y = 1000).
 */
export function drawHumanSilhouette(ctx: CanvasRenderingContext2D) {
  const scale = TEXTURE_WIDTH / VIEW_WIDTH;
  ctx.save();
  ctx.scale(scale, scale);
  ctx.fillStyle = "#ffffff";
  drawCentered(ctx, drawNeck);
  drawCentered(ctx, drawTorso);
  drawMirrored(ctx, drawArm);
  drawMirrored(ctx, drawLeg);
  drawCentered(ctx, drawHead);
  ctx.restore();
}

export function createHumanSilhouetteTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = TEXTURE_WIDTH;
  canvas.height = TEXTURE_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  drawHumanSilhouette(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}
