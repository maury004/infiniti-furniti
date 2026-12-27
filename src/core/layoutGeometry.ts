import { requireMaterial } from "./catalog";
import type {
  Catalog,
  ConfiguratorState,
  HardwareSpec,
  LayoutDimensions,
  LayoutParams,
} from "./schema";
import type {
  FurnitureModel,
  HardwarePlacement,
  HardwareRole,
  Opening,
  PanelBox,
  PanelRole,
  Vec3Mm,
} from "./geometry";

interface PanelInput {
  id: string;
  label: string;
  role: PanelRole;
  materialId: string;
  thicknessMm: number;
  grain?: "horizontal" | "vertical" | "none";
  size: Vec3Mm;
  position: Vec3Mm;
  flatWidth?: number;
  flatHeight?: number;
  edges?: PanelBox["edgeBanding"];
  rotationZRad?: number;
}

function mm(cm: number): number {
  return Math.round(cm * 10);
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function panel(input: PanelInput): PanelBox {
  return {
    id: input.id,
    label: input.label,
    role: input.role,
    materialId: input.materialId,
    thicknessMm: input.thicknessMm,
    grain: input.grain ?? "horizontal",
    sizeMm: input.size,
    positionMm: input.position,
    rotationZRad: input.rotationZRad ?? 0,
    flat: {
      widthMm: Math.max(1, Math.round(input.flatWidth ?? input.size.x)),
      heightMm: Math.max(1, Math.round(input.flatHeight ?? input.size.y)),
    },
    ...(input.edges ? { edgeBanding: input.edges } : {}),
  };
}

function hardwareBy(
  catalog: Catalog,
  preferredId: string | undefined,
  roles: readonly string[],
  fallbackCategory?: HardwareSpec["category"]
): HardwareSpec {
  const preferred = preferredId
    ? catalog.hardware.find((item) => item.id === preferredId)
    : undefined;
  if (preferred) return preferred;
  const byCategory = catalog.hardware.find((item) => item.category === fallbackCategory);
  if (byCategory) return byCategory;
  const byRole = catalog.hardware.find((item) =>
    roles.includes(item.category) || item.id.includes(roles[0] ?? "")
  );
  return byRole ?? catalog.hardware[0]!;
}

function hardwareByCodeOrCategory(
  catalog: Catalog,
  code: string,
  category: HardwareSpec["category"]
): HardwareSpec {
  return (
    catalog.hardware.find((item) => item.id === code) ??
    catalog.hardware.find((item) => item.category === category) ??
    catalog.hardware[0]!
  );
}

function roundToStep(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value * 10) / 10));
}

/**
 * Resuelve geometría, herrajes y accesorios para los tipos modulares:
 * organizador, velador, cómoda, zapatera, escritorio, peinadora, closet y esquinero.
 * Es determinista y solo usa el estado + catálogo.
 */
export function solveLayoutGeometry(
  state: ConfiguratorState,
  catalog: Catalog,
  instanceId = "m1"
): FurnitureModel {
  const params = state.params as LayoutParams;
  const dimensions = state.dimensions as LayoutDimensions;
  const primary = requireMaterial(catalog, state.materials.primaryId);
  const secondary = requireMaterial(catalog, state.materials.secondaryId);
  const t = primary.thicknessMm;
  const ts = secondary.thicknessMm;
  const W = mm(dimensions.widthCm);
  const D = mm(dimensions.depthCm);
  const H = mm(dimensions.heightCm ?? dimensions.heightLeftCm);
  const panels: PanelBox[] = [];
  const openings: Opening[] = [];
  const placements: HardwarePlacement[] = [];
  const warnings: FurnitureModel["warnings"] = [];

  const drawerSlideHardware = hardwareBy(
    catalog,
    state.materials.hardwareId,
    ["slide"],
    "slide"
  );
  const handleHardware = hardwareByCodeOrCategory(catalog, "handle-bar-128", "handle");
  const hingeHardware = hardwareByCodeOrCategory(catalog, "hinge-standard", "hinge");
  const rodHardware = hardwareByCodeOrCategory(catalog, "rod-chrome", "rod");
  const rodSupportHardware = hardwareByCodeOrCategory(catalog, "rod-support", "rod_support");
  const legHardware = hardwareByCodeOrCategory(catalog, "leg-15", "leg");
  const adjustableFootHardware = hardwareByCodeOrCategory(
    catalog,
    "adjustable-foot",
    "adjustable_foot"
  );
  const grommetHardware = hardwareByCodeOrCategory(catalog, "grommet-60", "grommet");
  const wallFixingHardware = hardwareByCodeOrCategory(
    catalog,
    "wall-fixing-kit",
    "wall_fixing"
  );
  const slideDoorHardware = hardwareByCodeOrCategory(
    catalog,
    "slide-door-kit",
    "slide"
  );

  const addHardware = (
    id: string,
    hardware: HardwareSpec,
    role: HardwareRole,
    quantity: number,
    position: Vec3Mm,
    extra: { unit?: "unit" | "m"; lengthMm?: number; panelId?: string } = {}
  ) => {
    placements.push({
      id,
      hardwareId: hardware.id,
      role,
      quantity,
      unit: extra.unit ?? hardware.uom,
      panelId: extra.panelId,
      lengthMm: extra.lengthMm,
      positionMm: position,
    });
  };

  const addBackPanel = (
    prefix: string,
    x0: number,
    z0: number,
    w: number,
    d: number,
    h: number,
    options: { baseY?: number; bottomInset?: number; topInset?: number } = {}
  ) => {
    if (!params.backPanel.enabled) return;
    const backMaterial = requireMaterial(catalog, params.backPanel.materialId);
    const backThickness =
      params.backPanel.thicknessMode === "same"
        ? primary.thicknessMm
        : params.backPanel.thicknessMm;
    const safeThickness = Math.min(Math.max(backThickness, 0.5), 50);
    const baseY = options.baseY ?? 0;
    const bottomInset = options.bottomInset ?? 0;
    const topInset = options.topInset ?? 0;
    const panelHeight = Math.max(1, h - bottomInset - topInset);
    const panelWidth = Math.max(1, w - 2 * t);
    panels.push(
      panel({
        id: `${prefix}-back`,
        label: "Respaldo",
        role: "back_panel",
        materialId: backMaterial.id,
        thicknessMm: safeThickness,
        grain: "vertical",
        size: { x: panelWidth, y: panelHeight, z: safeThickness },
        position: {
          x: x0 + w / 2,
          y: baseY + bottomInset + panelHeight / 2,
          z: z0 + safeThickness / 2,
        },
        flatWidth: panelWidth,
        flatHeight: panelHeight,
      })
    );
  };

  const addBoxCarcass = (
    prefix: string,
    label: string,
    x0: number,
    z0: number,
    w: number,
    d: number,
    bodyHeight: number,
    baseY: number,
    options: {
      shelves?: number;
      topMaterial?: "primary" | "secondary";
      backPanel?: boolean;
      skipTop?: boolean;
    } = {}
  ) => {
    const innerW = Math.max(100, w - 2 * t);
    const innerD = Math.max(80, d - 20);
    const topMat = options.topMaterial === "primary" ? primary.id : secondary.id;
    const topThickness = options.topMaterial === "primary" ? t : ts;
    panels.push(
      panel({
        id: `${prefix}-side-l`,
        label: `${label} - lateral izquierdo`,
        role: "side",
        materialId: primary.id,
        thicknessMm: t,
        grain: "vertical",
        size: { x: t, y: bodyHeight, z: d },
        position: { x: x0 + t / 2, y: baseY + bodyHeight / 2, z: z0 + d / 2 },
        flatWidth: d,
        flatHeight: bodyHeight,
        edges: { top: true, bottom: true, left: true, right: true },
      }),
      panel({
        id: `${prefix}-side-r`,
        label: `${label} - lateral derecho`,
        role: "side",
        materialId: primary.id,
        thicknessMm: t,
        grain: "vertical",
        size: { x: t, y: bodyHeight, z: d },
        position: { x: x0 + w - t / 2, y: baseY + bodyHeight / 2, z: z0 + d / 2 },
        flatWidth: d,
        flatHeight: bodyHeight,
        edges: { top: true, bottom: true, left: true, right: true },
      }),
      panel({
        id: `${prefix}-bottom`,
        label: `${label} - base`,
        role: "bottom",
        materialId: primary.id,
        thicknessMm: t,
        grain: "horizontal",
        size: { x: innerW, y: t, z: d },
        position: { x: x0 + w / 2, y: baseY + t / 2, z: z0 + d / 2 },
        flatWidth: innerW,
        flatHeight: d,
        edges: { top: true },
      })
    );
    if (!options.skipTop) {
      panels.push(
        panel({
          id: `${prefix}-top`,
          label: `${label} - cubierta`,
          role: "top",
          materialId: topMat,
          thicknessMm: topThickness,
          grain: "horizontal",
          size: { x: w, y: topThickness, z: d },
          position: { x: x0 + w / 2, y: baseY + bodyHeight - topThickness / 2, z: z0 + d / 2 },
          flatWidth: w,
          flatHeight: d,
          edges: { top: true, bottom: true, left: true, right: true },
        })
      );
    }
    const shelves = Math.max(0, Math.round(options.shelves ?? 0));
    const innerH = Math.max(1, bodyHeight - t - topThickness);
    for (let i = 0; i < shelves; i++) {
      const fraction = (i + 1) / (shelves + 1);
      const shelfY = baseY + t + innerH * fraction;
      panels.push(
        panel({
          id: `${prefix}-shelf-${i + 1}`,
          label: `${label} - repisa ${i + 1}`,
          role: "shelf",
          materialId: primary.id,
          thicknessMm: t,
          grain: "horizontal",
          size: { x: innerW, y: t, z: innerD },
          position: { x: x0 + w / 2, y: shelfY, z: z0 + d / 2 },
          flatWidth: innerW,
          flatHeight: innerD,
          edges: { top: true },
        })
      );
    }
    if (options.backPanel) {
      addBackPanel(prefix, x0, z0, w, d, bodyHeight, {
        baseY,
        bottomInset: t,
        topInset: topThickness,
      });
    }
    return { innerW, innerD, innerH, topThickness };
  };

  const addFrontRect = (
    id: string,
    label: string,
    role: "drawer_front" | "door",
    xCenter: number,
    zFace: number,
    width: number,
    height: number,
    yCenter: number,
    openingType?: Opening["type"],
    travelMm = 200,
    direction?: Opening["direction"]
  ) => {
    const panelId = id;
    panels.push(
      panel({
        id: panelId,
        label,
        role,
        materialId: secondary.id,
        thicknessMm: ts,
        grain: role === "door" ? "vertical" : "horizontal",
        size: { x: Math.max(1, width), y: Math.max(1, height), z: ts },
        position: { x: xCenter, y: yCenter, z: zFace + ts / 2 + 2 },
        flatWidth: Math.max(1, width),
        flatHeight: Math.max(1, height),
        edges: { top: true, bottom: true, left: true, right: true },
      })
    );
    if (openingType) {
      openings.push({
        id: `${id}-opening`,
        type: openingType,
        panelId,
        travelMm,
        ...(direction ? { direction } : {}),
      });
    }
    return panelId;
  };

  const addDrawer = (
    id: string,
    label: string,
    xCenter: number,
    zFace: number,
    width: number,
    height: number,
    yCenter: number,
    options: { handle?: boolean; depth?: number } = {}
  ) => {
    const gap = Math.min(3, Math.max(1, params.interior.drawerGapMm));
    const frontW = Math.max(10, width - gap);
    const frontH = Math.max(10, height - gap);
    const panelId = addFrontRect(
      id,
      label,
      "drawer_front",
      xCenter,
      zFace,
      frontW,
      frontH,
      yCenter,
      "drawer",
      Math.max(150, (options.depth ?? D) - 50)
    );
    addHardware(
      `${id}-slide`,
      drawerSlideHardware,
      "drawer_slide",
      1,
      { x: xCenter, y: yCenter, z: (options.depth ?? D) / 2 },
      { panelId }
    );
    if (options.handle !== false) {
      addHardware(
        `${id}-handle`,
        handleHardware,
        "handle",
        1,
        { x: xCenter, y: yCenter + frontH / 2 - 25, z: zFace + ts + 10 },
        { panelId }
      );
    }
    return panelId;
  };

  const addDoor = (
    id: string,
    label: string,
    xCenter: number,
    zFace: number,
    width: number,
    height: number,
    yCenter: number,
    style: "hinged" | "sliding",
    openingDirection: "left" | "right" | "up" | "down",
    columns = 1
  ) => {
    const gap = 2;
    const panelId = addFrontRect(
      id,
      label,
      "door",
      xCenter,
      zFace,
      Math.max(10, width / columns - gap),
      Math.max(10, height - gap),
      yCenter,
      style === "sliding" ? "slide" : "door",
      Math.max(180, width),
      openingDirection
    );
    if (style === "sliding") {
      addHardware(
        `${id}-slide-kit`,
        slideDoorHardware,
        "slide_rail",
        1,
        { x: xCenter, y: yCenter, z: zFace },
        { panelId }
      );
    } else {
      addHardware(
        `${id}-hinges`,
        hingeHardware,
        "door_hinge",
        2,
        { x: xCenter, y: yCenter, z: zFace },
        { panelId }
      );
      addHardware(
        `${id}-handle`,
        handleHardware,
        "handle",
        1,
        { x: xCenter, y: yCenter, z: zFace + ts + 10 },
        { panelId }
      );
    }
  };

  const addLegs = (prefix: string, w: number, d: number, legHeightMm: number) => {
    const positions: Vec3Mm[] = [
      { x: 60, y: legHeightMm / 2, z: 60 },
      { x: w - 60, y: legHeightMm / 2, z: 60 },
      { x: 60, y: legHeightMm / 2, z: d - 60 },
      { x: w - 60, y: legHeightMm / 2, z: d - 60 },
    ].map((position) => ({ ...position, y: Math.max(1, position.y) }));
    positions.forEach((position, index) => {
      addHardware(
        `${prefix}-leg-${index + 1}`,
        legHardware,
        "leg",
        1,
        position
      );
    });
  };

  const addWallFixings = (prefix: string, w: number, h: number) => {
    addHardware(`${prefix}-wall-1`, wallFixingHardware, "wall_fixing", 1, { x: 80, y: h - 80, z: 20 });
    addHardware(`${prefix}-wall-2`, wallFixingHardware, "wall_fixing", 1, { x: w - 80, y: h - 80, z: 20 });
  };

  const addRod = (prefix: string, xCenter: number, y: number, z: number, widthMm: number) => {
    const lengthM = round3(widthMm / 1000);
    addHardware(
      `${prefix}-rod`,
      rodHardware,
      "rod",
      lengthM,
      { x: xCenter, y, z },
      { unit: "m", lengthMm: widthMm }
    );
    addHardware(`${prefix}-rod-support-l`, rodSupportHardware, "rod_support", 1, {
      x: xCenter - widthMm / 2 + 30,
      y,
      z,
    });
    addHardware(`${prefix}-rod-support-r`, rodSupportHardware, "rod_support", 1, {
      x: xCenter + widthMm / 2 - 30,
      y,
      z,
    });
  };

  const addGrommet = (prefix: string, x: number, y: number, z: number) => {
    addHardware(`${prefix}-grommet`, grommetHardware, "grommet", 1, { x, y, z });
  };

  h: {
    if (state.type === "organizer") {
      const back = params.interior;
      const baseY = 0;
      addBoxCarcass(`${instanceId}-org`, "Organizador", 0, 0, W, D, H, baseY, {
        topMaterial: "secondary",
        backPanel: params.backPanel.enabled,
        shelves: 0,
      });
      const columns = Math.max(1, Math.round(roundToStep(back.columnsCount, 1, 8)));
      const rows = Math.max(1, Math.round(roundToStep(back.rowsCount, 1, 8)));
      const innerW = Math.max(100, W - 2 * t);
      const innerD = Math.max(80, D - 20);
      const innerH = Math.max(10, H - t - ts);
      const gap = Math.min(3, Math.max(1, back.drawerGapMm));
      const drawerRows = Math.max(0, Math.min(8, Math.round(back.drawersCount)));
      const totalRows = Math.max(rows, drawerRows > 0 ? drawerRows + 1 : rows);
      const rowH = innerH / totalRows;
      const compartmentW = (innerW - (columns - 1) * t) / columns;

      // Divisiones verticales alineadas con los vanos de cajones.
      for (let c = 1; c < columns; c++) {
        const x = t + compartmentW * c + t * (c - 0.5);
        panels.push(
          panel({
            id: `${instanceId}-org-div-${c}`,
            label: `División vertical ${c}`,
            role: "vertical_divider",
            materialId: primary.id,
            thicknessMm: t,
            grain: "vertical",
            size: { x: t, y: innerH, z: innerD },
            position: { x, y: t + innerH / 2, z: D / 2 },
            flatWidth: innerD,
            flatHeight: innerH,
            edges: { right: true },
          })
        );
      }

      const addOrganizerShelf = (id: string, label: string, yCenter: number) => {
        panels.push(
          panel({
            id,
            label,
            role: "shelf",
            materialId: primary.id,
            thicknessMm: t,
            grain: "horizontal",
            size: { x: innerW, y: t, z: innerD },
            position: { x: W / 2, y: yCenter, z: D / 2 },
            flatWidth: innerW,
            flatHeight: innerD,
            edges: { top: true },
          })
        );
      };

      // Repisas de la grilla: desde el borde superior del bloque de cajones.
      const shelfBoundaries: number[] = [];
      const firstBoundary = drawerRows > 0 ? drawerRows : 1;
      for (let k = firstBoundary; k <= totalRows - 1; k++) {
        shelfBoundaries.push(k);
      }
      shelfBoundaries.forEach((k, index) => {
        addOrganizerShelf(
          `${instanceId}-org-shelf-${index + 1}`,
          `Repisa ${index + 1}`,
          t + k * rowH - (k === drawerRows ? t / 2 : t / 2)
        );
      });
      const extraShelves = Math.max(0, back.shelvesCount - shelfBoundaries.length);
      const openBottom = t + drawerRows * rowH;
      const openTop = t + innerH;
      for (let extra = 0; extra < extraShelves; extra++) {
        const y = openBottom + ((openTop - openBottom) * (extra + 1)) / (extraShelves + 1);
        addOrganizerShelf(
          `${instanceId}-org-shelf-extra-${extra + 1}`,
          `Repisa interior ${extra + 1}`,
          y - t / 2
        );
      }

      if (drawerRows > 0) {
        const drawerAreaBottom = t + gap;
        const drawerAreaTop = t + drawerRows * rowH - t;
        const cellH = Math.max(
          30,
          (drawerAreaTop - drawerAreaBottom - (drawerRows - 1) * gap) / drawerRows
        );
        for (let r = 0; r < drawerRows; r++) {
          const y = drawerAreaBottom + cellH / 2 + r * (cellH + gap);
          for (let c = 0; c < columns; c++) {
            addDrawer(
              `${instanceId}-org-drawer-${r + 1}-${c + 1}`,
              `Cajón ${r + 1} - ${c + 1}`,
              t + compartmentW / 2 + c * (compartmentW + t),
              D,
              compartmentW,
              cellH + gap,
              y,
              { depth: D }
            );
          }
        }
      }

      if (params.doors.mode !== "none") {
        const style = params.doors.style;
        const doorBottom = t + drawerRows * rowH;
        const doorHeight = Math.max(100, H - ts - doorBottom);
        if (params.doors.mode === "vertical") {
          for (let c = 0; c < columns; c++) {
            addDoor(
              `${instanceId}-org-door-${c + 1}`,
              `Puerta ${c + 1}`,
              t + compartmentW / 2 + c * (compartmentW + t),
              D,
              compartmentW,
              doorHeight,
              doorBottom + doorHeight / 2,
              style,
              params.doors.opening,
              1
            );
          }
        } else {
          const openRows = Math.max(1, totalRows - drawerRows);
          for (let r = drawerRows; r < totalRows; r++) {
            addDoor(
              `${instanceId}-org-door-${r + 1}`,
              `Puerta ${r + 1}`,
              W / 2,
              D,
              innerW,
              doorHeight / openRows,
              doorBottom + (doorHeight * (r - drawerRows + 0.5)) / openRows,
              style,
              params.doors.opening,
              1
            );
          }
        }
      }
      if (back.plinthHeightCm > 0) {
        const plinthMm = mm(Math.min(back.plinthHeightCm, 20));
        panels.push(
          panel({
            id: `${instanceId}-org-plinth`,
            label: "Zócalo",
            role: "plinth",
            materialId: primary.id,
            thicknessMm: t,
            grain: "horizontal",
            size: { x: Math.max(10, W - 2 * t), y: plinthMm, z: t },
            position: { x: W / 2, y: plinthMm / 2, z: D + t / 2 + 2 },
            flatWidth: Math.max(10, W - 2 * t),
            flatHeight: plinthMm,
          })
        );
      }
      break h;
    }

    if (state.type === "closet") {
      const interior = params.interior;
      const baseY = 0;
      addBoxCarcass(`${instanceId}-closet`, "Closet", 0, 0, W, D, H, baseY, {
        topMaterial: "secondary",
        backPanel: params.backPanel.enabled,
      });
      const innerW = Math.max(100, W - 2 * t);
      const innerH = Math.max(10, H - t - ts);
      const innerD = Math.max(80, D - 20);
      const requested =
        params.bays.length > 0
          ? params.bays
          : [{ id: "bay-1", widthCm: dimensions.widthCm, modules: ["shelf", "hang"] as const }];
      const totalCm = requested.reduce((sum, bay) => sum + Math.max(1, bay.widthCm), 0);
      const scale = totalCm > 0 ? Math.min(1, (dimensions.widthCm * 1000 - 2 * t) / (totalCm * 10)) : 1;
      let cursor = t;
      requested.forEach((bay, bayIndex) => {
        const bayW = Math.max(50, Math.round(bay.widthCm * 10 * scale));
        const prefix = `${instanceId}-closet-bay-${bayIndex + 1}`;
        if (bayIndex > 0) {
          panels.push(
            panel({
              id: `${prefix}-divider`,
              label: `División bahía ${bayIndex + 1}`,
              role: "vertical_divider",
              materialId: primary.id,
              thicknessMm: t,
              grain: "vertical",
              size: { x: t, y: innerH, z: innerD },
              position: { x: cursor - t / 2, y: t + innerH / 2, z: D / 2 },
              flatWidth: innerD,
              flatHeight: innerH,
              edges: { right: true },
            })
          );
        }
        const bayX = cursor + bayW / 2;
        const modules = bay.modules.length > 0 ? bay.modules : (["shelf"] as const);
        const moduleH = innerH / modules.length;
        let drawersGlobalIndex = 0;
        modules.forEach((moduleType, moduleIndex) => {
          const moduleBottom = t + moduleIndex * moduleH;
          const moduleTop = moduleBottom + moduleH;
          const moduleCenterY = (moduleBottom + moduleTop) / 2;
          if (moduleType === "shelf") {
            for (let level = 1; level <= 3; level++) {
              const y = moduleBottom + (moduleH * level) / 4;
              panels.push(
                panel({
                  id: `${prefix}-m${moduleIndex + 1}-shelf-${level}`,
                  label: `Repisa bahía ${bayIndex + 1} - módulo ${moduleIndex + 1} - nivel ${level}`,
                  role: "shelf",
                  materialId: primary.id,
                  thicknessMm: t,
                  grain: "horizontal",
                  size: { x: Math.max(10, bayW - t), y: t, z: innerD },
                  position: { x: bayX, y, z: D / 2 },
                  flatWidth: Math.max(10, bayW - t),
                  flatHeight: innerD,
                  edges: { top: true },
                })
              );
            }
          } else if (moduleType === "hang") {
            panels.push(
              panel({
                id: `${prefix}-m${moduleIndex + 1}-shelf-top`,
                label: `Repisa superior bahía ${bayIndex + 1}`,
                role: "shelf",
                materialId: primary.id,
                thicknessMm: t,
                grain: "horizontal",
                size: { x: Math.max(10, bayW - t), y: t, z: innerD },
                position: { x: bayX, y: moduleTop - t / 2, z: D / 2 },
                flatWidth: Math.max(10, bayW - t),
                flatHeight: innerD,
                edges: { top: true },
              })
            );
            if (interior.hangingRodEnabled) {
              addRod(
                `${prefix}-m${moduleIndex + 1}`,
                bayX,
                moduleTop - 80,
                D / 2,
                Math.max(50, bayW - 2 * t)
              );
            }
          } else if (moduleType === "drawers") {
            const count = 3;
            const frontH = Math.max(40, (moduleH - 2 * t - (count - 1) * 3) / count);
            for (let d = 0; d < count; d++) {
              drawersGlobalIndex += 1;
              addDrawer(
                `${prefix}-m${moduleIndex + 1}-drawer-${d + 1}`,
                `Cajón bahía ${bayIndex + 1} - ${d + 1}`,
                bayX,
                D,
                Math.max(20, bayW - t - 3),
                frontH,
                moduleBottom + t + frontH / 2 + d * (frontH + 3),
                { depth: D }
              );
            }
          } else if (moduleType === "shoe") {
            for (let level = 1; level <= 3; level++) {
              const y = moduleBottom + (moduleH * level) / 4;
              panels.push(
                panel({
                  id: `${prefix}-m${moduleIndex + 1}-shoe-${level}`,
                  label: `Zapatero bahía ${bayIndex + 1} - nivel ${level}`,
                  role: "shoe_shelf",
                  materialId: primary.id,
                  thicknessMm: t,
                  grain: "horizontal",
                  size: { x: Math.max(10, bayW - t), y: t, z: innerD },
                  position: { x: bayX, y, z: D / 2 },
                  flatWidth: Math.max(10, bayW - t),
                  flatHeight: innerD,
                  edges: { top: true },
                })
              );
            }
          }
          void moduleCenterY;
        });
        if (params.doors.mode !== "none") {
          addDoor(
            `${prefix}-door`,
            `Puerta bahía ${bayIndex + 1}`,
            bayX,
            D,
            Math.max(20, bayW - t),
            innerH,
            t + innerH / 2,
            params.doors.style,
            params.doors.opening,
            1
          );
        }
        cursor += bayW;
      });
      break h;
    }

    if (state.type === "desk" || state.type === "vanity") {
      const interior = params.interior;
      const topThickness = ts;
      const topY = H - topThickness / 2;
      panels.push(
        panel({
          id: `${instanceId}-worktop`,
          label: "Tablero de trabajo",
          role: "worktop",
          materialId: secondary.id,
          thicknessMm: topThickness,
          grain: "horizontal",
          size: { x: W, y: topThickness, z: D },
          position: { x: W / 2, y: topY, z: D / 2 },
          flatWidth: W,
          flatHeight: D,
          edges: { top: true, bottom: true, left: true, right: true },
        })
      );
      const underTopY = H - topThickness;
      if (params.backPanel.enabled) {
        addBackPanel(`${instanceId}-desk`, 0, 0, W, D, underTopY);
      }
      const support = interior.supportType;
      const pedestalWidth = Math.min(450, Math.max(350, W * 0.35));
      const pedestalLeft = interior.pedestalSide === "left";
      const pedestalX0 = pedestalLeft ? 0 : Math.max(0, W - pedestalWidth);
      const addPedestalBank = (
        prefix: string,
        x0: number,
        width: number,
        drawerCount: number,
        options: { label: string; includeSides?: boolean }
      ) => {
        const sideThickness = t;
        const bodyH = Math.max(100, underTopY);
        if (options.includeSides !== false) {
          panels.push(
            panel({
              id: `${prefix}-side-l`,
              label: `${options.label} - lateral izquierdo`,
              role: "pedestal_side",
              materialId: primary.id,
              thicknessMm: sideThickness,
              grain: "vertical",
              size: { x: sideThickness, y: bodyH, z: Math.max(100, D - 20) },
              position: { x: x0 + sideThickness / 2, y: bodyH / 2, z: D / 2 },
              flatWidth: Math.max(100, D - 20),
              flatHeight: bodyH,
              edges: { top: true, bottom: true, left: true, right: true },
            }),
            panel({
              id: `${prefix}-side-r`,
              label: `${options.label} - lateral derecho`,
              role: "pedestal_side",
              materialId: primary.id,
              thicknessMm: sideThickness,
              grain: "vertical",
              size: { x: sideThickness, y: bodyH, z: Math.max(100, D - 20) },
              position: { x: x0 + width - sideThickness / 2, y: bodyH / 2, z: D / 2 },
              flatWidth: Math.max(100, D - 20),
              flatHeight: bodyH,
              edges: { top: true, bottom: true, left: true, right: true },
            }),
            panel({
              id: `${prefix}-bottom`,
              label: `${options.label} - base`,
              role: "bottom",
              materialId: primary.id,
              thicknessMm: sideThickness,
              grain: "horizontal",
              size: { x: Math.max(10, width - 2 * sideThickness), y: sideThickness, z: D },
              position: { x: x0 + width / 2, y: sideThickness / 2, z: D / 2 },
              flatWidth: Math.max(10, width - 2 * sideThickness),
              flatHeight: D,
              edges: { top: true },
            })
          );
        }
        const gap = 3;
        const usableH = Math.max(3 * 80, bodyH - sideThickness - gap * (drawerCount + 1));
        const frontH = Math.max(40, usableH / drawerCount);
        for (let index = 0; index < drawerCount; index++) {
          addDrawer(
            `${prefix}-drawer-${index + 1}`,
            `${options.label} - cajón ${index + 1}`,
            x0 + width / 2,
            D,
            Math.max(20, width - 2 * sideThickness - gap),
            frontH,
            sideThickness + gap + frontH / 2 + index * (frontH + gap),
            { depth: D }
          );
        }
      };

      if (support === "legs") {
        const legHeight = Math.max(1, mm(interior.legHeightCm));
        addLegs(`${instanceId}-desk`, W, D, legHeight);
      } else if (support === "pedestal") {
        addPedestalBank(
          `${instanceId}-pedestal`,
          pedestalX0,
          pedestalWidth,
          Math.max(1, interior.pedestalDrawers),
          { label: "Cajonera" }
        );
        const otherX = pedestalLeft ? W - t / 2 : t / 2;
        panels.push(
          panel({
            id: `${instanceId}-desk-support`,
            label: "Soporte lateral",
            role: "desk_support",
            materialId: primary.id,
            thicknessMm: t,
            grain: "vertical",
            size: { x: t, y: Math.max(100, underTopY), z: Math.max(100, D - 20) },
            position: { x: otherX, y: underTopY / 2, z: D / 2 },
            flatWidth: Math.max(100, D - 20),
            flatHeight: Math.max(100, underTopY),
            edges: { top: true, bottom: true, left: true, right: true },
          })
        );
      } else {
        const sideHeight = Math.max(100, underTopY);
        panels.push(
          panel({
            id: `${instanceId}-desk-support-l`,
            label: "Soporte lateral izquierdo",
            role: "desk_support",
            materialId: primary.id,
            thicknessMm: t,
            grain: "vertical",
            size: { x: t, y: sideHeight, z: Math.max(100, D - 20) },
            position: { x: t / 2, y: sideHeight / 2, z: D / 2 },
            flatWidth: Math.max(100, D - 20),
            flatHeight: sideHeight,
            edges: { top: true, bottom: true, left: true, right: true },
          }),
          panel({
            id: `${instanceId}-desk-support-r`,
            label: "Soporte lateral derecho",
            role: "desk_support",
            materialId: primary.id,
            thicknessMm: t,
            grain: "vertical",
            size: { x: t, y: sideHeight, z: Math.max(100, D - 20) },
            position: { x: W - t / 2, y: sideHeight / 2, z: D / 2 },
            flatWidth: Math.max(100, D - 20),
            flatHeight: sideHeight,
            edges: { top: true, bottom: true, left: true, right: true },
          })
        );
        if (state.type === "vanity" && interior.drawersCount > 0) {
          const bankW = Math.min(350, Math.max(250, W * 0.25));
          addPedestalBank(
            `${instanceId}-vanity-drawers`,
            t,
            bankW,
            Math.min(3, interior.drawersCount),
            { label: "Cajones laterales" }
          );
        }
      }
      // Falda / panel frontal opcional: disponible con patas, soportes laterales
      // y también cuando el escritorio incluye cajonera o cajones laterales.
      if (interior.modestyPanelEnabled) {
        let panelWidth = Math.max(10, W - 2 * t);
        let panelCenter = W / 2;
        if (support === "pedestal") {
          panelWidth = Math.max(100, W - t - pedestalWidth);
          panelCenter = pedestalLeft
            ? pedestalWidth + panelWidth / 2
            : t + panelWidth / 2;
        } else if (state.type === "vanity" && interior.drawersCount > 0) {
          const bankW = Math.min(350, Math.max(250, W * 0.25));
          panelWidth = Math.max(100, W - 2 * t - bankW);
          panelCenter = (W + bankW) / 2;
        }
        const panelH =
          support === "legs"
            ? Math.min(300, Math.max(150, underTopY - mm(interior.legHeightCm) - 100))
            : Math.min(300, Math.max(120, underTopY * 0.35));
        panels.push(
          panel({
            id: `${instanceId}-modesty`,
            label: "Panel frontal / falda",
            role: "modesty_panel",
            materialId: primary.id,
            thicknessMm: t,
            grain: "horizontal",
            size: { x: panelWidth, y: panelH, z: t },
            position: { x: panelCenter, y: underTopY - panelH / 2, z: Math.max(40, D - 60) },
            flatWidth: panelWidth,
            flatHeight: panelH,
            edges: { top: true },
          })
        );
      }
      if (state.type === "vanity" && interior.mirrorEnabled) {
        const mirrorW = Math.min(W - 2 * t, mm(Math.min(dimensions.widthCm * 0.75, 90)));
        const mirrorH = mm(60);
        panels.push(
          panel({
            id: `${instanceId}-mirror`,
            label: "Espejo",
            role: "mirror",
            materialId: secondary.id,
            thicknessMm: ts,
            grain: "vertical",
            size: { x: mirrorW, y: mirrorH, z: ts },
            position: { x: W / 2, y: H + mirrorH / 2, z: ts / 2 + 2 },
            flatWidth: mirrorW,
            flatHeight: mirrorH,
            edges: { top: true, bottom: true, left: true, right: true },
          })
        );
      }
      if (interior.cableGrommetEnabled) {
        addGrommet(`${instanceId}-desk`, W - 80, H + 5, Math.max(80, D - 100));
      }
      break h;
    }

    if (state.type === "corner_cabinet") {
      const interior = params.interior;
      const runA = mm(dimensions.runACm ?? dimensions.widthCm);
      const runB = mm(dimensions.runBCm ?? dimensions.widthCm);
      const depthA = mm(dimensions.depthACm ?? dimensions.depthCm);
      const depthB = mm(dimensions.depthBCm ?? dimensions.depthCm);
      const boxBH = Math.max(100, runB);
      const innerWA = Math.max(100, runA - 2 * t);
      const innerDA = Math.max(80, depthA - 20);
      const innerHA = Math.max(10, H - t - ts);
      addBoxCarcass(`${instanceId}-corner-a`, "Esquinero tramo A", 0, 0, runA, depthA, H, 0, {
        topMaterial: "secondary",
        backPanel: params.backPanel.enabled,
        shelves: 0,
      });
      addBoxCarcass(
        `${instanceId}-corner-b`,
        "Esquinero tramo B",
        Math.max(0, runA - depthB),
        depthA,
        depthB,
        boxBH,
        H,
        0,
        {
          topMaterial: "secondary",
          backPanel: params.backPanel.enabled,
          shelves: interior.shelvesCount,
        }
      );
      if (interior.cornerPostEnabled) {
        panels.push(
          panel({
            id: `${instanceId}-corner-post`,
            label: "Poste de esquina",
            role: "corner_post",
            materialId: primary.id,
            thicknessMm: t,
            grain: "vertical",
            size: { x: t, y: Math.max(10, H - 2 * t), z: t },
            position: { x: runA - t / 2, y: H / 2, z: depthA - t / 2 },
            flatWidth: t,
            flatHeight: Math.max(10, H - 2 * t),
          })
        );
      }
      if (interior.cornerModuleEnabled) {
        const cornerShelfW = Math.min(depthB, runA * 0.5);
        panels.push(
          panel({
            id: `${instanceId}-corner-shelf`,
            label: "Repisa módulo de esquina",
            role: "shelf",
            materialId: primary.id,
            thicknessMm: t,
            grain: "horizontal",
            size: {
              x: Math.max(10, cornerShelfW),
              y: t,
              z: Math.max(80, Math.min(depthA, depthB)),
            },
            position: {
              x: Math.max(cornerShelfW / 2, runA - cornerShelfW / 2),
              y: Math.min(H * 0.55, H - ts - t),
              z: Math.max(40, depthA - Math.min(depthA, depthB) / 2),
            },
            flatWidth: Math.max(10, cornerShelfW),
            flatHeight: Math.max(80, Math.min(depthA, depthB)),
            edges: { top: true },
          })
        );
      }
      const drawerRows = Math.max(0, Math.round(interior.drawersCount));
      const drawerCols = Math.max(1, Math.round(interior.verticalDivisionsPerShelf) + 1);
      const gap = Math.min(3, Math.max(1, interior.drawerGapMm));
      let drawerZoneHeight = 0;
      if (drawerRows > 0) {
        const preferredFrontH = 180;
        const preferredZone = drawerRows * preferredFrontH + (drawerRows + 1) * gap;
        const maxZone = Math.max(drawerRows * 120 + (drawerRows + 1) * gap, innerHA * 0.5);
        drawerZoneHeight = Math.min(innerHA, Math.min(maxZone, preferredZone));
        const frontH = Math.max(
          100,
          (drawerZoneHeight - gap * (drawerRows + 1)) / drawerRows
        );
        drawerZoneHeight = drawerRows * frontH + gap * (drawerRows + 1);
        const compartmentW = (innerWA - (drawerCols - 1) * t) / drawerCols;
        for (let col = 1; col < drawerCols; col++) {
          const x = t + compartmentW * col + t * (col - 0.5);
          panels.push(
            panel({
              id: `${instanceId}-corner-divider-${col}`,
              label: `División vertical tramo A ${col}`,
              role: "vertical_divider",
              materialId: primary.id,
              thicknessMm: t,
              grain: "vertical",
              size: { x: t, y: drawerZoneHeight, z: innerDA },
              position: { x, y: t + drawerZoneHeight / 2, z: depthA / 2 },
              flatWidth: innerDA,
              flatHeight: drawerZoneHeight,
              edges: { right: true },
            })
          );
        }
        for (let row = 0; row < drawerRows; row++) {
          for (let col = 0; col < drawerCols; col++) {
            const y = t + gap + frontH / 2 + row * (frontH + gap);
            addDrawer(
              `${instanceId}-corner-drawer-${row + 1}-${col + 1}`,
              `Cajón tramo A ${row + 1} - ${col + 1}`,
              t + compartmentW / 2 + col * (compartmentW + t),
              depthA,
              compartmentW,
              frontH + gap,
              y,
              { depth: depthA }
            );
          }
        }
      }
      // Repisas del tramo A siempre por encima del bloque de cajones.
      const shelfBottom = t + drawerZoneHeight;
      const shelfTop = H - ts;
      for (let index = 1; index <= interior.shelvesCount; index++) {
        const y = shelfBottom + ((shelfTop - shelfBottom) * index) / (interior.shelvesCount + 1);
        panels.push(
          panel({
            id: `${instanceId}-corner-a-shelf-${index}`,
            label: `Repisa tramo A ${index}`,
            role: "shelf",
            materialId: primary.id,
            thicknessMm: t,
            grain: "horizontal",
            size: { x: innerWA, y: t, z: innerDA },
            position: { x: runA / 2, y: y - t / 2, z: depthA / 2 },
            flatWidth: innerWA,
            flatHeight: innerDA,
            edges: { top: true },
          })
        );
      }
      if (params.doors.mode !== "none") {
        addDoor(
          `${instanceId}-corner-door-b`,
          "Puerta tramo B",
          Math.max(depthB / 2, runA - depthB / 2),
          depthA + boxBH,
          Math.max(100, depthB - 2 * t),
          Math.max(100, H - 2 * t),
          H / 2,
          params.doors.style,
          params.doors.opening,
          1
        );
        if (drawerRows === 0) {
          addDoor(
            `${instanceId}-corner-door-a`,
            "Puerta tramo A",
            runA / 2,
            depthA,
            Math.max(100, runA - 2 * t),
            Math.max(100, H - 2 * t),
            H / 2,
            params.doors.style,
            params.doors.opening,
            1
          );
        }
      }
      break h;
    }

    // Velador, cómoda y zapatera comparten caja con cajones/niveles y soportes.
    const interior = params.interior;
    const layoutW = W;
    const layoutD = D;
    const layoutH = H;
    const support = interior.supportType;
    const useLegs = support === "legs" && !interior.wallMounted;
    const legHeightMm = useLegs ? Math.min(mm(Math.max(interior.legHeightCm, 5)), layoutH * 0.4) : 0;
    const baseY = legHeightMm;
    const bodyH = layoutH - legHeightMm;
    const drawersCount =
      state.type === "dresser"
        ? Math.max(1, interior.drawersPerColumn) * Math.max(1, interior.columnsCount)
        : state.type === "nightstand"
          ? Math.max(0, interior.drawersCount)
          : 0;
    const drawerColumns = state.type === "dresser" ? Math.max(1, interior.columnsCount) : 1;
    const drawerRows =
      state.type === "dresser"
        ? Math.max(1, interior.drawersPerColumn)
        : Math.max(0, interior.drawersCount);
    const carcass = addBoxCarcass(
      `${instanceId}-${state.type}`,
      state.type === "dresser" ? "Cómoda" : state.type === "shoe_rack" ? "Zapatera" : "Velador",
      0,
      0,
      layoutW,
      layoutD,
      bodyH,
      baseY,
      {
        topMaterial:
          state.type === "shoe_rack" && interior.benchEnabled ? "secondary" : "primary",
        backPanel: params.backPanel.enabled,
        shelves: 0,
      }
    );
    const usableInnerW = carcass.innerW;
    const usableInnerH = carcass.innerH;
    const usableInnerD = carcass.innerD;
    const innerBottomY = baseY + t;
    const innerTopY = innerBottomY + usableInnerH;
    let drawerZoneTopY = innerBottomY;
    const zFace = layoutD;
    if (useLegs) addLegs(`${instanceId}-${state.type}`, layoutW, layoutD, legHeightMm);
    if (interior.wallMounted) addWallFixings(`${instanceId}-${state.type}`, layoutW, layoutH);
    if (support === "sides" && interior.plinthHeightCm > 0 && !interior.wallMounted) {
      const plinthH = Math.min(mm(interior.plinthHeightCm), 200);
      panels.push(
        panel({
          id: `${instanceId}-${state.type}-plinth`,
          label: "Zócalo",
          role: "plinth",
          materialId: primary.id,
          thicknessMm: t,
          grain: "horizontal",
          size: { x: Math.max(10, layoutW - 2 * t), y: plinthH, z: t },
          position: { x: layoutW / 2, y: plinthH / 2, z: layoutD + t / 2 + 2 },
          flatWidth: Math.max(10, layoutW - 2 * t),
          flatHeight: plinthH,
        })
      );
    }

    if (state.type === "dresser" || state.type === "nightstand") {
      const isDresser = state.type === "dresser";
      const rows = isDresser
        ? Math.max(1, Math.round(interior.drawersPerColumn))
        : Math.max(0, Math.round(drawerRows));
      const cols = isDresser ? Math.max(1, Math.round(interior.columnsCount)) : 1;
      const gap = Math.min(3, Math.max(1, interior.drawerGapMm));
      const nicheEnabled = state.type === "nightstand" && interior.nicheEnabled;
      const nicheHeight = nicheEnabled
        ? Math.min(mm(interior.nicheHeightCm), usableInnerH * 0.5)
        : 0;
      const nicheBottomY = innerTopY - nicheHeight;
      if (nicheEnabled) {
        panels.push(
          panel({
            id: `${instanceId}-nightstand-niche-bottom`,
            label: "Base del nicho",
            role: "shelf",
            materialId: primary.id,
            thicknessMm: t,
            grain: "horizontal",
            size: { x: usableInnerW, y: t, z: usableInnerD },
            position: { x: layoutW / 2, y: nicheBottomY - t / 2, z: layoutD / 2 },
            flatWidth: usableInnerW,
            flatHeight: usableInnerD,
            edges: { top: true },
          })
        );
      }
      const availableTop = nicheEnabled ? nicheBottomY - t : innerTopY;
      const shelfCount = Math.max(0, Math.round(interior.shelvesCount));
      const compartmentW = (usableInnerW - (cols - 1) * t) / cols;

      if (rows > 0) {
        const availableHeight = Math.max(120, availableTop - innerBottomY);
        const shelfZoneHeight =
          shelfCount > 0
            ? Math.min(availableHeight * 0.45, shelfCount * 180 + t)
            : 0;
        const drawerZoneHeight = Math.max(120, availableHeight - shelfZoneHeight);
        drawerZoneTopY = innerBottomY + drawerZoneHeight;

        // Divisiones verticales alineadas con las columnas de cajones.
        for (let col = 1; col < cols; col++) {
          const x = t + compartmentW * col + t * (col - 0.5);
          panels.push(
            panel({
              id: `${instanceId}-${state.type}-drawer-divider-${col}`,
              label: `División vertical cajones ${col}`,
              role: "vertical_divider",
              materialId: primary.id,
              thicknessMm: t,
              grain: "vertical",
              size: { x: t, y: drawerZoneHeight, z: usableInnerD },
              position: { x, y: innerBottomY + drawerZoneHeight / 2, z: layoutD / 2 },
              flatWidth: usableInnerD,
              flatHeight: drawerZoneHeight,
              edges: { right: true },
            })
          );
        }

        const frontH = Math.max(
          40,
          (drawerZoneHeight - gap * (rows + 1)) / Math.max(1, rows)
        );
        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < cols; col++) {
            const y = innerBottomY + gap + frontH / 2 + row * (frontH + gap);
            addDrawer(
              `${instanceId}-${state.type}-drawer-${row + 1}-${col + 1}`,
              `${isDresser ? "Cajón cómoda" : "Cajón velador"} ${row + 1} - ${col + 1}`,
              t + compartmentW / 2 + col * (compartmentW + t),
              zFace,
              compartmentW,
              frontH + gap,
              y,
              { depth: layoutD }
            );
          }
        }

        if (shelfCount > 0) {
          const shelfBottom = drawerZoneTopY;
          const shelfTop = availableTop;
          for (let index = 1; index <= shelfCount; index++) {
            const y = shelfBottom + ((shelfTop - shelfBottom) * index) / (shelfCount + 1);
            panels.push(
              panel({
                id: `${instanceId}-${state.type}-shelf-${index}`,
                label: `Repisa ${index}`,
                role: "shelf",
                materialId: primary.id,
                thicknessMm: t,
                grain: "horizontal",
                size: { x: usableInnerW, y: t, z: usableInnerD },
                position: { x: layoutW / 2, y: y - t / 2, z: layoutD / 2 },
                flatWidth: usableInnerW,
                flatHeight: usableInnerD,
                edges: { top: true },
              })
            );
          }
        }
      } else {
        drawerZoneTopY = innerBottomY;
        if (shelfCount > 0) {
          for (let index = 1; index <= shelfCount; index++) {
            const y =
              innerBottomY + ((availableTop - innerBottomY) * index) / (shelfCount + 1);
            panels.push(
              panel({
                id: `${instanceId}-${state.type}-shelf-${index}`,
                label: `Repisa ${index}`,
                role: "shelf",
                materialId: primary.id,
                thicknessMm: t,
                grain: "horizontal",
                size: { x: usableInnerW, y: t, z: usableInnerD },
                position: { x: layoutW / 2, y: y - t / 2, z: layoutD / 2 },
                flatWidth: usableInnerW,
                flatHeight: usableInnerD,
                edges: { top: true },
              })
            );
          }
        }
      }
      void drawersCount;
    }

    if (state.type === "shoe_rack") {
      const levels = Math.max(1, Math.round(interior.shoeLevels));
      const availableH = interior.benchEnabled
        ? Math.max(100, usableInnerH - mm(Math.min(interior.benchHeightCm, layoutH * 0.6)))
        : usableInnerH;
      const bottomY = baseY + t;
      for (let level = 1; level <= levels; level++) {
        const y = bottomY + (availableH * level) / (levels + 1);
        panels.push(
          panel({
            id: `${instanceId}-shoe-level-${level}`,
            label: `Nivel zapatero ${level}`,
            role: "shoe_shelf",
            materialId: primary.id,
            thicknessMm: t,
            grain: "horizontal",
            size: { x: usableInnerW, y: t, z: carcass.innerD },
            position: { x: layoutW / 2, y, z: layoutD / 2 },
            flatWidth: usableInnerW,
            flatHeight: carcass.innerD,
            edges: { top: true },
          })
        );
      }
      if (interior.towerEnabled) {
        panels.push(
          panel({
            id: `${instanceId}-shoe-tower-divider`,
            label: "División torre zapatera",
            role: "vertical_divider",
            materialId: primary.id,
            thicknessMm: t,
            grain: "vertical",
            size: { x: t, y: availableH, z: carcass.innerD },
            position: { x: layoutW / 2, y: bottomY + availableH / 2, z: layoutD / 2 },
            flatWidth: carcass.innerD,
            flatHeight: availableH,
            edges: { right: true },
          })
        );
      }
      if (interior.benchEnabled) {
        const benchH = mm(Math.min(interior.benchHeightCm, layoutH * 0.6));
        const benchY = baseY + t + availableH + benchH / 2;
        panels.push(
          panel({
            id: `${instanceId}-shoe-bench`,
            label: "Banco superior",
            role: "bench_top",
            materialId: secondary.id,
            thicknessMm: ts,
            grain: "horizontal",
            size: { x: layoutW, y: ts, z: layoutD },
            position: { x: layoutW / 2, y: benchY, z: layoutD / 2 },
            flatWidth: layoutW,
            flatHeight: layoutD,
            edges: { top: true, bottom: true, left: true, right: true },
          })
        );
      }
    }

    if (state.type === "nightstand" && interior.cableGrommetEnabled) {
      addGrommet(`${instanceId}-nightstand`, layoutW - 70, layoutH + 5, Math.max(70, layoutD - 90));
    }

    if (state.type === "dresser" && interior.mirrorEnabled) {
      const mirrorW = Math.min(layoutW - 2 * t, mm(70));
      const mirrorH = mm(80);
      panels.push(
        panel({
          id: `${instanceId}-dresser-mirror`,
          label: "Espejo",
          role: "mirror",
          materialId: secondary.id,
          thicknessMm: ts,
          grain: "vertical",
          size: { x: mirrorW, y: mirrorH, z: ts },
          position: { x: layoutW / 2, y: layoutH + mirrorH / 2, z: ts / 2 + 2 },
          flatWidth: mirrorW,
          flatHeight: mirrorH,
          edges: { top: true, bottom: true, left: true, right: true },
        })
      );
    }

    if (params.doors.mode !== "none" && state.type !== "dresser") {
      const doorTop = baseY + bodyH - ts;
      const doorBottom =
        state.type === "nightstand" ? Math.max(baseY + t, drawerZoneTopY) : baseY + t;
      const doorH = Math.max(60, doorTop - doorBottom);
      const cols = params.doors.mode === "vertical" ? Math.max(1, interior.columnsCount) : 1;
      for (let col = 0; col < cols; col++) {
        addDoor(
          `${instanceId}-${state.type}-door-${col + 1}`,
          `Puerta ${col + 1}`,
          t + (usableInnerW * (col + 0.5)) / cols,
          zFace,
          usableInnerW / cols,
          doorH,
          doorBottom + doorH / 2,
          params.doors.style,
          params.doors.opening,
          1
        );
      }
    }
    break h;
  }

  if (params.interior.lightEnabled) {
    const lightingHardware = hardwareByCodeOrCategory(catalog, "led-light-kit", "lighting");
    if (lightingHardware) {
      addHardware(
        `${instanceId}-led-light-kit`,
        lightingHardware,
        "other",
        1,
        { x: W / 2, y: Math.max(40, H - 80), z: Math.max(20, D / 2) }
      );
    }
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  let maxY = 0;
  for (const item of panels) {
    minX = Math.min(minX, item.positionMm.x - item.sizeMm.x / 2);
    maxX = Math.max(maxX, item.positionMm.x + item.sizeMm.x / 2);
    minZ = Math.min(minZ, item.positionMm.z - item.sizeMm.z / 2);
    maxZ = Math.max(maxZ, item.positionMm.z + item.sizeMm.z / 2);
    maxY = Math.max(maxY, item.positionMm.y + item.sizeMm.y / 2);
  }
  const widthMm = Number.isFinite(minX) ? Math.max(1, maxX - Math.max(0, minX)) : W;
  const depthMm = Number.isFinite(minZ) ? Math.max(1, maxZ - Math.max(0, minZ)) : D;
  const heightMm = Math.max(1, maxY || H);

  return {
    archetype: state.archetype,
    boundsMm: {
      widthMm: widthMm,
      depthMm: depthMm,
      heightLeftMm: heightMm,
      heightRightMm: heightMm,
      heightMaxMm: heightMm,
    },
    panels,
    openings,
    hardwarePlacements: placements,
    accessories: placements.filter((placement) => placement.role !== "drawer_slide"),
    doors: {
      mode: params.doors?.mode ?? "none",
      opening: params.doors?.opening ?? "left",
    },
    warnings,
  };
}

function interiorRows(interior: { rowsCount: number }): number {
  return Math.max(1, Math.round(interior.rowsCount));
}
