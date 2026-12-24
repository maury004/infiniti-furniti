/** Registro ligero entre la escena 3D y la captura de imagen de referencia (sin dependencias de Three/React). */

export type SceneReferenceCapture = () => string | null;

let currentCapture: SceneReferenceCapture | null = null;

export function registerSceneReferenceCapture(capture: SceneReferenceCapture): void {
  currentCapture = capture;
}

export function unregisterSceneReferenceCapture(capture?: SceneReferenceCapture): void {
  if (!capture || currentCapture === capture) currentCapture = null;
}

export function getSceneReferenceCapture(): SceneReferenceCapture | null {
  return currentCapture;
}
