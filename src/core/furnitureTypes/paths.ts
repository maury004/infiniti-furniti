/**
 * Utilidades puras para leer/escribir valores del estado mediante rutas con
 * notación de puntos y corchetes (`params.bays[0].widthCm`).
 */
function splitPath(path: string): string[] {
  return path.match(/[^.[\]]+/g) ?? [];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function getValueAtPath(source: unknown, path: string): unknown {
  let current: unknown = source;
  for (const segment of splitPath(path)) {
    if (current === null || current === undefined) return undefined;
    if (Array.isArray(current)) {
      const index = Number(segment);
      if (!Number.isInteger(index)) return undefined;
      current = current[index];
      continue;
    }
    if (typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

/**
 * Devuelve una copia inmutable del origen con el valor asignado en `path`.
 * Crea objetos o arrays intermedios según el siguiente segmento de la ruta.
 */
export function setValueAtPath<T>(source: T, path: string, value: unknown): T {
  const parts = splitPath(path);
  if (parts.length === 0) return source;

  const cloneSet = (node: unknown, index: number): unknown => {
    const segment = parts[index]!;
    if (index === parts.length - 1) {
      if (Array.isArray(node)) {
        const copy = node.slice();
        copy[Number(segment)] = value;
        return copy;
      }
      return { ...(isRecord(node) ? node : {}), [segment]: value };
    }

    const nextSegment = parts[index + 1]!;
    const currentChild =
      node !== null && typeof node === "object"
        ? (node as Record<string, unknown>)[segment]
        : undefined;
    const baseChild =
      currentChild !== undefined
        ? currentChild
        : /^\d+$/.test(nextSegment)
          ? []
          : {};
    const updatedChild = cloneSet(baseChild, index + 1);

    if (Array.isArray(node)) {
      const copy = node.slice();
      copy[Number(segment)] = updatedChild;
      return copy;
    }
    return { ...(isRecord(node) ? node : {}), [segment]: updatedChild };
  };

  return cloneSet(source, 0) as T;
}

export function setValuesAtPaths<T>(
  source: T,
  entries: readonly (readonly [path: string, value: unknown])[]
): T {
  let result = source;
  for (const [path, value] of entries) {
    result = setValueAtPath(result, path, value);
  }
  return result;
}
