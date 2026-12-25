import { useEffect, useMemo, useRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Line, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import {
  registerSceneReferenceCapture,
  unregisterSceneReferenceCapture,
} from "./captureRegistry";
import {
  createHumanSilhouetteTexture,
  HUMAN_SILHOUETTE_ASPECT,
  HUMAN_SILHOUETTE_HEIGHT_FRACTION,
} from "./humanSilhouette";
import type {
  Catalog,
  ConfiguratorState,
  FurnitureModel,
  MaterialSpec,
  PanelBox,
} from "../core";

const MM = 0.001;
const FLOOR_Y = -0.004;

const SCENE_FALLBACKS = {
  line: "#5D5F62",
  floor: "#D4D4D4",
  human: "#919294",
  labelBg: "rgba(33, 37, 41, 0.86)",
  labelInk: "#FFFFFF",
  labelMutedBg: "rgba(255, 255, 255, 0.92)",
  labelMutedInk: "#212529",
  labelMutedBorder: "#8E8E8F",
  font: '"Inter", "Odoo Unicode Support Noto", sans-serif',
};

function readCssVar(name: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

interface SceneProps {
  model: FurnitureModel;
  catalog: Catalog;
  units: ConfiguratorState["units"];
  viewport: ConfiguratorState["viewport"];
  themeVersion: string;
}

interface MaterialEntry {
  spec: MaterialSpec;
  material: THREE.MeshStandardMaterial;
  texture: THREE.Texture | null;
}

function useCatalogMaterials(catalog: Catalog): Map<string, THREE.MeshStandardMaterial> {
  const entries = useMemo<MaterialEntry[]>(() => {
    const loader = new THREE.TextureLoader();
    const loadedTextures = new Set<THREE.Texture>();
    return catalog.materials.map((spec) => {
      const material = new THREE.MeshStandardMaterial({
        color: new THREE.Color(spec.colorHex),
        roughness: spec.roughness,
        metalness: spec.metalness,
      });
      let texture: THREE.Texture | null = null;
      if (spec.textureUrl) {
        texture = loader.load(
          spec.textureUrl,
          (loaded) => {
            if (!loadedTextures.has(loaded)) return;
            loaded.colorSpace = THREE.SRGBColorSpace;
            loaded.wrapS = THREE.RepeatWrapping;
            loaded.wrapT = THREE.RepeatWrapping;
            loaded.repeat.set(2, 2);
            loaded.anisotropy = 4;
            material.map = loaded;
            material.color.set("#ffffff");
            material.needsUpdate = true;
          },
          undefined,
          () => {
            // Si la textura falla se conserva el color plano de Odoo.
            if (texture) loadedTextures.delete(texture);
          }
        );
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(2, 2);
        loadedTextures.add(texture);
      }
      return { spec, material, texture };
    });
  }, [catalog]);

  useEffect(
    () => () => {
      for (const entry of entries) {
        entry.material.dispose();
        entry.texture?.dispose();
      }
    },
    [entries]
  );

  return useMemo(
    () => new Map(entries.map((entry) => [entry.spec.id, entry.material])),
    [entries]
  );
}

function dimLabel(cm: number, units: ConfiguratorState["units"]): string {
  if (units === "mm") return `${Math.round(cm * 10)} mm`;
  const rounded = Math.round(cm * 10) / 10;
  return `${rounded.toLocaleString("es-ES", { maximumFractionDigits: 1 })} cm`;
}

interface LabelSpec {
  text: string;
  position: [number, number, number];
  muted?: boolean;
}

const LABEL_HEIGHT_M = 0.105;

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function useLabelSprites(specs: LabelSpec[], themeVersion: string) {
  const specsKey = JSON.stringify(specs);
  const sprites = useMemo(() => {
    const fontPx = 28;
    const padX = 18;
    const padY = 10;
    const dpr = 2;
    const fontFamily = readCssVar("--font-sans", SCENE_FALLBACKS.font);
    const font = `600 ${fontPx}px ${fontFamily}`;
    const labelBg = readCssVar("--scene-label-bg", SCENE_FALLBACKS.labelBg);
    const labelInk = readCssVar("--scene-label-ink", SCENE_FALLBACKS.labelInk);
    const mutedBg = readCssVar("--scene-label-muted-bg", SCENE_FALLBACKS.labelMutedBg);
    const mutedInk = readCssVar("--scene-label-muted-ink", SCENE_FALLBACKS.labelMutedInk);
    const mutedBorder = readCssVar(
      "--scene-label-muted-border",
      SCENE_FALLBACKS.labelMutedBorder
    );

    return specs.map((spec) => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;

      ctx.font = font;
      const textWidth = Math.ceil(ctx.measureText(spec.text).width);
      const logicalW = textWidth + padX * 2;
      const logicalH = fontPx + padY * 2;
      canvas.width = Math.ceil(logicalW * dpr);
      canvas.height = Math.ceil(logicalH * dpr);

      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, logicalW, logicalH);
      roundedRectPath(ctx, 1, 1, logicalW - 2, logicalH - 2, logicalH / 2);
      ctx.fillStyle = spec.muted ? mutedBg : labelBg;
      ctx.fill();
      if (spec.muted) {
        ctx.strokeStyle = mutedBorder;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.fillStyle = spec.muted ? mutedInk : labelInk;
      ctx.font = font;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(spec.text, logicalW / 2, logicalH / 2 + 1);

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.generateMipmaps = false;
      texture.needsUpdate = true;

      const material = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });
      const heightM = spec.muted ? LABEL_HEIGHT_M * 0.92 : LABEL_HEIGHT_M;
      return {
        spec,
        material,
        texture,
        widthM: heightM * (logicalW / logicalH),
        heightM,
      };
    });
  }, [specsKey, themeVersion]);

  useEffect(
    () => () => {
      for (const sprite of sprites) {
        if (!sprite) continue;
        sprite.material.dispose();
        sprite.texture.dispose();
      }
    },
    [sprites]
  );

  return sprites;
}

function Labels({ specs, themeVersion }: { specs: LabelSpec[]; themeVersion: string }) {
  const sprites = useLabelSprites(specs, themeVersion);
  return (
    <group>
      {sprites.map((sprite, index) =>
        sprite ? (
          <sprite
            key={`${index}-${sprite.spec.text}`}
            position={sprite.spec.position}
            scale={[sprite.widthM, sprite.heightM, 1]}
            renderOrder={10}
          >
            <primitive object={sprite.material} attach="material" />
          </sprite>
        ) : null
      )}
    </group>
  );
}

function Panels({
  model,
  materials,
  openFactor,
  openDoorsFactor,
}: {
  model: FurnitureModel;
  materials: Map<string, THREE.MeshStandardMaterial>;
  openFactor: number;
  openDoorsFactor: number;
}) {
  const doorAngle = Math.max(0, Math.min(1, openDoorsFactor)) * (Math.PI / 2);
  return (
    <group>
      {model.panels.map((panel: PanelBox) => {
        const material = materials.get(panel.materialId);
        if (!material) return null;
        if (panel.role === "door") {
          const width = panel.sizeMm.x * MM;
          const height = panel.sizeMm.y * MM;
          const depth = panel.sizeMm.z * MM;
          const x = panel.positionMm.x * MM;
          const y = panel.positionMm.y * MM;
          const z = panel.positionMm.z * MM;
          const direction = model.doors?.opening ?? "left";
          let hingeX = x;
          let hingeY = y;
          let childX = 0;
          let childY = 0;
          const rotation: [number, number, number] = [0, 0, 0];
          if (direction === "left") {
            hingeX = x - width / 2;
            childX = width / 2;
            rotation[1] = -doorAngle;
          } else if (direction === "right") {
            hingeX = x + width / 2;
            childX = -width / 2;
            rotation[1] = doorAngle;
          } else if (direction === "up") {
            hingeY = y + height / 2;
            childY = -height / 2;
            rotation[0] = -doorAngle;
          } else {
            hingeY = y - height / 2;
            childY = height / 2;
            rotation[0] = doorAngle;
          }
          return (
            <group
              key={panel.id}
              position={[hingeX, hingeY, z]}
              rotation={rotation}
            >
              <mesh
                position={[childX, childY, 0]}
                castShadow
                receiveShadow
                name={panel.id}
              >
                <boxGeometry args={[width, height, depth]} />
                <primitive object={material} attach="material" />
              </mesh>
            </group>
          );
        }
        const opening = model.openings.find((o) => o.panelId === panel.id);
        const pullMm = opening ? Math.min(opening.travelMm, 380) * openFactor : 0;
        return (
          <mesh
            key={panel.id}
            position={[
              panel.positionMm.x * MM,
              panel.positionMm.y * MM,
              (panel.positionMm.z + pullMm) * MM,
            ]}
            rotation={[0, 0, panel.rotationZRad]}
            castShadow
            receiveShadow
            name={panel.id}
          >
            <boxGeometry
              args={[panel.sizeMm.x * MM, panel.sizeMm.y * MM, panel.sizeMm.z * MM]}
            />
            <primitive object={material} attach="material" />
          </mesh>
        );
      })}
    </group>
  );
}

function HumanScale({
  x,
  heightCm,
  units,
  themeVersion,
}: {
  x: number;
  heightCm: number;
  units: ConfiguratorState["units"];
  themeVersion: string;
}) {
  const h = heightCm / 100;
  const humanColor = readCssVar("--scene-human", SCENE_FALLBACKS.human);
  const silhouetteTexture = useMemo(() => createHumanSilhouetteTexture(), []);
  useEffect(
    () => () => {
      silhouetteTexture?.dispose();
    },
    [silhouetteTexture]
  );
  // La textura deja un pequeño margen superior; se compensa para que la
  // estatura real de la persona sea exactamente `heightCm`.
  const spriteHeight = h / HUMAN_SILHOUETTE_HEIGHT_FRACTION;
  const spriteWidth = spriteHeight * HUMAN_SILHOUETTE_ASPECT;
  return (
    <group position={[x, FLOOR_Y, 0.18]}>
      {silhouetteTexture && (
        <>
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.001, 0]}
            scale={[h * 0.14, h * 0.06, 1]}
            renderOrder={1}
          >
            <circleGeometry args={[1, 40]} />
            <meshBasicMaterial
              color="#000000"
              transparent
              opacity={0.07}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.0012, 0]}
            scale={[h * 0.095, h * 0.04, 1]}
            renderOrder={1}
          >
            <circleGeometry args={[1, 40]} />
            <meshBasicMaterial
              color="#000000"
              transparent
              opacity={0.12}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <sprite
            position={[0, spriteHeight / 2, 0]}
            scale={[spriteWidth, spriteHeight, 1]}
            renderOrder={2}
          >
            <spriteMaterial
              map={silhouetteTexture}
              color={humanColor}
              transparent
              opacity={0.55}
              depthWrite={false}
              toneMapped={false}
            />
          </sprite>
        </>
      )}
      <Labels
        themeVersion={themeVersion}
        specs={[
          {
            text: `Referencia humana · ${dimLabel(heightCm, units)}`,
            position: [0, h + 0.14, 0],
            muted: true,
          },
        ]}
      />
    </group>
  );
}

function Dimensions({
  model,
  units,
  themeVersion,
}: {
  model: FurnitureModel;
  units: ConfiguratorState["units"];
  themeVersion: string;
}) {
  const w = model.boundsMm.widthMm * MM;
  const d = model.boundsMm.depthMm * MM;
  const hL = model.boundsMm.heightLeftMm * MM;
  const hR = model.boundsMm.heightRightMm * MM;
  const { widthCm, depthCm, heightLeftCm, heightRightCm } = {
    widthCm: model.boundsMm.widthMm / 10,
    depthCm: model.boundsMm.depthMm / 10,
    heightLeftCm: model.boundsMm.heightLeftMm / 10,
    heightRightCm: model.boundsMm.heightRightMm / 10,
  };
  const lineColor = readCssVar("--scene-line", SCENE_FALLBACKS.line);
  const frontZ = d + 0.16;
  const rightX = w + 0.22;

  const widthLine: [number, number, number][] = [
    [0, 0.004, frontZ],
    [w, 0.004, frontZ],
  ];
  const depthLine: [number, number, number][] = [
    [rightX, 0.004, 0],
    [rightX, 0.004, d],
  ];
  const leftLine: [number, number, number][] = [
    [-0.12, 0, 0],
    [-0.12, hL, 0],
  ];
  const rightLine: [number, number, number][] = [
    [w + 0.1, 0, d + 0.02],
    [w + 0.1, hR, d + 0.02],
  ];

  const showRightHeight = Math.abs(hL - hR) > 0.0005;
  const labelSpecs: LabelSpec[] = [
    { text: `Ancho ${dimLabel(widthCm, units)}`, position: [w / 2, 0.02, frontZ + 0.08] },
    { text: `Fondo ${dimLabel(depthCm, units)}`, position: [rightX + 0.11, 0.02, d / 2] },
    { text: `Alto ${dimLabel(heightLeftCm, units)}`, position: [-0.22, hL / 2, 0] },
  ];
  if (showRightHeight) {
    labelSpecs.push({
      text: `Alto ${dimLabel(heightRightCm, units)}`,
      position: [w + 0.25, hR / 2, d + 0.02],
    });
  }

  return (
    <group>
      <Line points={widthLine} color={lineColor} lineWidth={1.5} />
      <Line points={depthLine} color={lineColor} lineWidth={1.5} />
      <Line points={leftLine} color={lineColor} lineWidth={1.5} />
      {showRightHeight && <Line points={rightLine} color={lineColor} lineWidth={1.5} />}
      <Labels specs={labelSpecs} themeVersion={themeVersion} />
    </group>
  );
}

function CameraRig({ width, depth, height }: { width: number; depth: number; height: number }) {
  const camera = useThree((state) => state.camera);
  const controls = useThree((state) => state.controls);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);

  const w = width;
  const d = depth;
  const h = height;
  const signature = `${Math.round(w * 10)}:${Math.round(d * 10)}:${Math.round(h * 10)}`;

  useEffect(() => {
    const perspective = camera as THREE.PerspectiveCamera;
    const target = new THREE.Vector3(0, h * 0.48, 0);
    const radius = Math.max(w, d, h) * 0.62;
    const vHalf = ((perspective.fov ?? 40) * Math.PI) / 360;
    const aspect = size.width > 0 && size.height > 0 ? size.width / size.height : 1;
    const hHalf = Math.atan(Math.tan(vHalf) * aspect);
    const distance = (radius / Math.sin(Math.min(vHalf, hHalf))) * 1.3;
    const direction = new THREE.Vector3(0.62, 0.42, 0.88).normalize();
    perspective.position.copy(target).addScaledVector(direction, distance);
    perspective.near = Math.max(0.05, distance / 100);
    perspective.far = distance * 20;
    perspective.updateProjectionMatrix();
    perspective.lookAt(target);

    const orbit = controls as
      | { target?: THREE.Vector3; update?: () => void }
      | null
      | undefined;
    if (orbit?.target && typeof orbit.update === "function") {
      orbit.target.copy(target);
      orbit.update();
    }
    invalidate();
  }, [signature, camera, controls, invalidate, size.width, size.height, w, d, h]);

  return null;
}

export function FurnitureScene({ model, catalog, units, viewport, themeVersion }: SceneProps) {
  const materials = useCatalogMaterials(catalog);
  const captureRef = useRef<(() => string | null) | null>(null);
  const floorColor = readCssVar("--scene-floor", SCENE_FALLBACKS.floor);
  const widthM = model.boundsMm.widthMm * MM;
  const depthM = model.boundsMm.depthMm * MM;
  const heightM = model.boundsMm.heightMaxMm * MM;
  const humanM = viewport.humanHeightCm / 100;
  const framing = {
    width: widthM + (viewport.showHumanScale ? 0.95 : 0.12),
    depth: depthM + 0.24,
    height: Math.max(heightM + 0.12, viewport.showHumanScale ? humanM + 0.25 : 0),
  };

  useEffect(
    () => () => {
      if (captureRef.current) {
        unregisterSceneReferenceCapture(captureRef.current);
        captureRef.current = null;
      }
    },
    []
  );

  return (
    <div className="stage-canvas" role="img" aria-label="Vista 3D del mueble configurado">
      <Canvas
        shadows
        dpr={[1, 2]}
        frameloop="demand"
        camera={{ position: [2.4, 1.7, 3.2], fov: 40, near: 0.05, far: 80 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
          preserveDrawingBuffer: true,
        }}
        onCreated={({ gl, scene, camera }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
          const capture = () => {
            try {
              gl.render(scene, camera);
              return gl.domElement.toDataURL("image/png");
            } catch {
              return null;
            }
          };
          captureRef.current = capture;
          registerSceneReferenceCapture(capture);
        }}
      >
        <hemisphereLight args={["#fff7ea", "#6f6a5c", 1.0]} />
        <ambientLight intensity={0.2} />
        <directionalLight
          position={[3.2, 5.2, 2.6]}
          intensity={2.3}
          color="#fff2dc"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-left={-3.5}
          shadow-camera-right={3.5}
          shadow-camera-top={3.5}
          shadow-camera-bottom={-3.5}
          shadow-camera-near={0.1}
          shadow-camera-far={18}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[-3.5, 2.2, -2.4]} intensity={0.55} color="#dbe7f5" />

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y, 0]} receiveShadow>
          <circleGeometry args={[6, 64]} />
          <meshStandardMaterial color={floorColor} roughness={0.96} metalness={0} />
        </mesh>

        <group position={[-widthM / 2, 0, -depthM / 2]}>
          <Panels
            model={model}
            materials={materials}
            openFactor={viewport.openFactor}
            openDoorsFactor={viewport.openDoorsFactor ?? 0}
          />
          {viewport.showHumanScale && (
            <HumanScale
              x={widthM + 0.4}
              heightCm={viewport.humanHeightCm}
              units={units}
              themeVersion={themeVersion}
            />
          )}
          {viewport.showDimensions && (
            <Dimensions model={model} units={units} themeVersion={themeVersion} />
          )}
        </group>

        <CameraRig width={framing.width} depth={framing.depth} height={framing.height} />
        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.08}
          minDistance={0.6}
          maxDistance={14}
          maxPolarAngle={Math.PI / 2 - 0.02}
          target={[0, (model.boundsMm.heightMaxMm * MM) / 2, 0]}
        />
      </Canvas>
    </div>
  );
}
