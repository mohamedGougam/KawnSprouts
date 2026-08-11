import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type {
  CollisionBox,
  InteriorProp,
  InteriorSceneConfig,
} from '../../../../config/interiorSceneConfig';
import type { HouseFurniturePose, HouseInteriorRoomState, SproutColor } from '../../../../models';
import type { FurniturePlacement } from '../../../../features/shop/models/shopTypes';
import {
  dragFurniturePlacement,
  placementsToInteriorProps,
} from '../../../../features/shop/services/furnitureService';
import { buildHouseInteriorProps } from '../../../../services/houseDecorService';
import {
  applyFurnitureLayout,
  isMovableProp,
  snapFurniturePosition,
  upsertFurniturePose,
} from '../../../../services/houseLayoutService';
import { CozyDioramaShell } from './CozyDioramaShell';
import { CozyPropMesh } from './CozyPropMesh';
import { InteriorCameraRig } from './InteriorCamera';
import { clampWalkTarget } from './interiorCollision';
import {
  buildCollisionsFromProps,
  buildInteriorNavGrid,
  interactionPointFor,
  resolveWalkTarget,
  type NavPoint,
  type WalkBounds,
} from '../../../../services/interiorNavService';
import {
  DIORAMA_FLOOR_D,
  DIORAMA_FLOOR_W,
  INTERIOR_CHARACTER_HEIGHT,
  INTERIOR_DPR_MAX,
  INTERIOR_DPR_MIN,
  INTERIOR_MARKER_DISTANCE,
  INTERIOR_MARKER_SCALE,
  INTERIOR_SHADOW_RADIUS,
} from './roomConstants';
import { playHouseSound } from '../../../../services/houseAudioService';
import { VillageSproutMarker } from '../../VillageSproutMarker';

const SHOW_INTERIOR_NAV_DEBUG =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).has('interiorDebug');

const WALK_SPEED = 2.4;

function InteriorNavDebug({
  bounds,
  collisions,
  props,
  pathRef,
}: {
  bounds: WalkBounds;
  collisions: CollisionBox[];
  props: InteriorProp[];
  pathRef: MutableRefObject<NavPoint[]>;
}) {
  const grid = useMemo(() => buildInteriorNavGrid(bounds, collisions), [bounds, collisions]);
  const [path, setPath] = useState<NavPoint[]>([]);

  useFrame(() => {
    const next = pathRef.current;
    setPath((prev) => {
      if (prev.length === next.length && prev.every((p, i) => p.x === next[i]?.x && p.z === next[i]?.z)) {
        return prev;
      }
      return [...next];
    });
  });

  return (
    <group>
      {grid.walkable.map((row, r) =>
        row.map((ok, c) => {
          if (!ok) return null;
          const x = grid.originX + (c + 0.5) * grid.cellSize;
          const z = grid.originZ + (r + 0.5) * grid.cellSize;
          return (
            <mesh key={`w-${c}-${r}`} position={[x, 0.04, z]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[grid.cellSize * 0.9, grid.cellSize * 0.9]} />
              <meshBasicMaterial color="#22c55e" transparent opacity={0.22} depthWrite={false} />
            </mesh>
          );
        }),
      )}
      {collisions.map((box) => (
        <mesh key={`col-${box.id}`} position={[box.x, 0.06, box.z]}>
          <boxGeometry args={[box.halfW * 2, 0.04, box.halfD * 2]} />
          <meshBasicMaterial color="#ef4444" transparent opacity={0.4} depthWrite={false} />
        </mesh>
      ))}
      {props
        .filter((p) =>
          ['bed', 'sofa', 'chair', 'door', 'lamp', 'window', 'table', 'nightstand'].includes(p.type),
        )
        .map((p) => {
          const pt = interactionPointFor(p);
          return (
            <mesh key={`ix-${p.id}`} position={[pt.x, 0.08, pt.z]}>
              <sphereGeometry args={[0.07, 10, 10]} />
              <meshBasicMaterial color="#3b82f6" />
            </mesh>
          );
        })}
      {path.map((p, i) => (
        <mesh key={`path-${i}`} position={[p.x, 0.09, p.z]}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshBasicMaterial color="#fbbf24" />
        </mesh>
      ))}
    </group>
  );
}

export interface CozyHouseSceneProps {
  scene: InteriorSceneConfig;
  theme: 'day' | 'evening' | 'night';
  sproutColor: SproutColor;
  sproutName: string;
  residentName: string;
  residentEmoji: string;
  interactive: boolean;
  onDoorExit: () => void;
  furniturePlacements?: FurniturePlacement[];
  ownedItemIds?: string[];
  furnitureLayout?: HouseFurniturePose[];
  decorMode?: boolean;
  selectedPropId?: string | null;
  onSelectProp?: (propId: string | null) => void;
  onUpdateLayout?: (layout: HouseFurniturePose[]) => void;
  onUpdatePlacements?: (placements: FurniturePlacement[]) => void;
  hatOverlay?: string | null;
  hatOffset?: { offsetX?: number; offsetY?: number; scale?: number } | null;
  interiorState?: HouseInteriorRoomState;
  onPatchInteriorState?: (patch: Partial<HouseInteriorRoomState>) => void;
}

function RoomLighting({
  themeTime,
  lampOn,
  curtainsOpen,
}: {
  themeTime: 'day' | 'evening' | 'night';
  lampOn: boolean;
  curtainsOpen: boolean;
}) {
  const ambient =
    themeTime === 'night'
      ? lampOn
        ? 0.38
        : 0.28
      : themeTime === 'evening'
        ? curtainsOpen
          ? 0.5
          : lampOn
            ? 0.48
            : 0.4
        : curtainsOpen
          ? 0.72
          : 0.55;
  const key = themeTime === 'day' ? (curtainsOpen ? 1.05 : 0.7) : themeTime === 'evening' ? 0.5 : 0.22;
  const lampBoost = lampOn ? (curtainsOpen ? 0.65 : 0.95) : 0;
  return (
    <>
      <ambientLight intensity={ambient} color={curtainsOpen ? '#fff5eb' : '#f5e6d3'} />
      <directionalLight
        position={[-2.8, 6.5, 2.2]}
        intensity={key}
        color="#ffe8b8"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.5}
        shadow-camera-far={22}
        shadow-camera-left={-5.5}
        shadow-camera-right={5.5}
        shadow-camera-top={5.5}
        shadow-camera-bottom={-5.5}
        shadow-bias={-0.0008}
      />
      <directionalLight position={[2.5, 3.5, 3.5]} intensity={0.28} color="#ffd6c8" />
      <hemisphereLight args={['#fff7ed', '#c4b5a0', 0.42]} />
      <pointLight
        position={[-1.8, 1.4, -0.1]}
        intensity={themeTime === 'night' ? 0.06 : curtainsOpen ? 0.35 : 0.12}
        color="#fde68a"
        distance={4}
      />
      {lampOn && (
        <pointLight
          position={[-0.9, 0.95, -1.55]}
          intensity={lampBoost}
          color="#fbbf24"
          distance={3.8}
          decay={2}
        />
      )}
    </>
  );
}

function ContactShadow() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
      <circleGeometry args={[INTERIOR_SHADOW_RADIUS, 12]} />
      <meshBasicMaterial color="#000000" transparent opacity={0.2} depthWrite={false} />
    </mesh>
  );
}

function PlayerCharacter({
  color,
  name,
  positionRef,
  movingRef,
  hatOverlay,
  hatOffset,
}: {
  color: SproutColor;
  name: string;
  positionRef: MutableRefObject<THREE.Vector3>;
  movingRef: MutableRefObject<boolean>;
  hatOverlay?: string | null;
  hatOffset?: { offsetX?: number; offsetY?: number; scale?: number } | null;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const [labelOpacity, setLabelOpacity] = useState(1);
  const [showLabel, setShowLabel] = useState(true);
  const [isMoving, setIsMoving] = useState(false);

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.position.copy(positionRef.current);
      groupRef.current.renderOrder = Math.round(positionRef.current.z * 100) + 50;
      // Subtle walk bob
      groupRef.current.position.y = positionRef.current.y + (movingRef.current ? Math.sin(Date.now() * 0.012) * 0.02 : 0);
    }
    const moving = movingRef.current;
    setIsMoving((prev) => (prev === moving ? prev : moving));
    setLabelOpacity((prev) => {
      const next = moving ? Math.max(0.12, prev - 0.08) : Math.min(1, prev + 0.06);
      return Math.abs(next - prev) < 0.01 ? prev : next;
    });
  });

  return (
    <group ref={groupRef}>
      <ContactShadow />
      <Html
        center
        position={[0, INTERIOR_CHARACTER_HEIGHT, 0]}
        distanceFactor={INTERIOR_MARKER_DISTANCE}
        style={{ pointerEvents: 'none' }}
        zIndexRange={[40, 0]}
        transform
        sprite
        occlude
      >
        <button
          type="button"
          className="pointer-events-auto border-0 bg-transparent p-0"
          onClick={() => setShowLabel(true)}
          aria-label={name}
        >
          <VillageSproutMarker
            color={color}
            name={name}
            isPlayer
            position={{ x: 0, y: 0 }}
            onTap={() => setShowLabel(true)}
            embedded
            animate={isMoving}
            labelScale={0.34}
            interiorScale={INTERIOR_MARKER_SCALE}
            hatOverlay={hatOverlay}
            hatOffset={hatOffset}
            compactLabel
            labelOpacity={labelOpacity}
            showLabel={showLabel && labelOpacity > 0.2}
          />
        </button>
      </Html>
    </group>
  );
}

function ResidentCharacter({
  name,
  emoji,
  positionRef,
}: {
  name: string;
  emoji: string;
  positionRef: MutableRefObject<THREE.Vector3>;
}) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.position.copy(positionRef.current);
      groupRef.current.renderOrder = Math.round(positionRef.current.z * 100) + 50;
    }
  });

  return (
    <group ref={groupRef}>
      <ContactShadow />
      <Html
        center
        position={[0, INTERIOR_CHARACTER_HEIGHT, 0]}
        distanceFactor={INTERIOR_MARKER_DISTANCE}
        style={{ pointerEvents: 'none' }}
        transform
        sprite
      >
        <div
          className="flex flex-col items-center"
          style={{ transform: `scale(${INTERIOR_MARKER_SCALE * 0.92})`, transformOrigin: 'center bottom' }}
        >
          <span className="text-lg drop-shadow-lg">{emoji}</span>
          <span className="mt-0.5 rounded-full bg-amber-100/90 px-1.5 py-0 text-[7px] font-semibold text-amber-900 shadow">
            {name}
          </span>
        </div>
      </Html>
    </group>
  );
}

function SceneContent({
  scene,
  theme,
  sproutColor,
  sproutName,
  residentName,
  residentEmoji,
  interactive,
  onDoorExit,
  furniturePlacements = [],
  ownedItemIds = [],
  furnitureLayout = [],
  decorMode = false,
  selectedPropId = null,
  onSelectProp,
  onUpdateLayout,
  onUpdatePlacements,
  hatOverlay,
  hatOffset,
  interiorState,
  onPatchInteriorState,
}: CozyHouseSceneProps) {
  const curtainsOpen = interiorState?.curtainsOpen ?? true;
  const windowOpen = interiorState?.windowOpen ?? false;
  const lampOn = interiorState?.lampOn ?? theme !== 'day';
  const nightstandOpen = interiorState?.nightstandOpen ?? false;
  const cabinetOpen = interiorState?.cabinetOpen ?? false;
  const [sittingOnBed, setSittingOnBed] = useState(false);
  const [doorAjar, setDoorAjar] = useState(false);
  const [bedHint, setBedHint] = useState(false);
  const playerPos = useRef(new THREE.Vector3(scene.playerStart.x, 0.02, scene.playerStart.z));
  const targetPos = useRef(new THREE.Vector3(scene.playerStart.x, 0.02, scene.playerStart.z));
  const pathRef = useRef<NavPoint[]>([]);
  const pathIndexRef = useRef(0);
  const movingRef = useRef(false);
  const pendingActionRef = useRef<(() => void) | null>(null);
  const npcPos = useRef(new THREE.Vector3(scene.npcStart.x, 0.02, scene.npcStart.z));
  const stepRef = useRef(0);
  const draggingId = useRef<string | null>(null);
  const floorPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
  const hitPoint = useMemo(() => new THREE.Vector3(), []);
  const ndc = useMemo(() => new THREE.Vector2(), []);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const { camera, pointer, gl } = useThree();
  const layoutRef = useRef(furnitureLayout);
  const placementsRef = useRef(furniturePlacements);
  layoutRef.current = furnitureLayout;
  placementsRef.current = furniturePlacements;

  const patchState = (patch: Partial<HouseInteriorRoomState>) => {
    onPatchInteriorState?.(patch);
  };

  const breeze = (windowOpen ? 1 : 0) + (curtainsOpen ? 0.35 : 0);

  const renderProps = useMemo(() => {
    const built = buildHouseInteriorProps(
      scene.props.filter((p) => p.type !== 'window'),
      ownedItemIds,
    );
    return applyFurnitureLayout(built, furnitureLayout);
  }, [scene.props, ownedItemIds, furnitureLayout]);

  const shopProps = useMemo(
    () => placementsToInteriorProps(furniturePlacements),
    [furniturePlacements],
  );
  const allProps = useMemo(() => [...renderProps, ...shopProps], [renderProps, shopProps]);
  const allPropsRef = useRef(allProps);
  allPropsRef.current = allProps;

  const liveCollisions = useMemo(
    () => buildCollisionsFromProps(allProps),
    [allProps],
  );
  const liveCollisionsRef = useRef(liveCollisions);
  liveCollisionsRef.current = liveCollisions;

  const beginWalkTo = (goal: NavPoint, onArrive?: () => void) => {
    const from = { x: playerPos.current.x, z: playerPos.current.z };
    const resolved = resolveWalkTarget(from, goal, scene.walkBounds, liveCollisionsRef.current);
    if (!resolved) {
      const clamped = clampWalkTarget(
        goal.x,
        goal.z,
        scene.walkBounds,
        liveCollisionsRef.current,
      );
      pathRef.current = [clamped];
      pathIndexRef.current = 0;
      targetPos.current.set(clamped.x, 0.02, clamped.z);
    } else {
      pathRef.current = resolved.path.length > 1 ? resolved.path.slice(1) : resolved.path;
      pathIndexRef.current = 0;
      const first = pathRef.current[0] ?? resolved.goal;
      targetPos.current.set(first.x, 0.02, first.z);
    }
    pendingActionRef.current = onArrive ?? null;
    movingRef.current = true;
  };

  const moveSelectedTo = (x: number, z: number) => {
    const id = draggingId.current ?? selectedPropId;
    if (!id) return;
    const snapped = snapFurniturePosition(x, z);

    if (id.startsWith('shop-')) {
      const placementId = id.slice('shop-'.length);
      if (!onUpdatePlacements) return;
      onUpdatePlacements(dragFurniturePlacement(placementsRef.current, placementId, snapped.x, snapped.z));
      return;
    }

    if (!onUpdateLayout) return;
    const prop = allPropsRef.current.find((p) => p.id === id);
    const existing = layoutRef.current.find((p) => p.propId === id);
    onUpdateLayout(
      upsertFurniturePose(
        layoutRef.current,
        id,
        snapped.x,
        snapped.z,
        existing?.rotation ?? prop?.rotation,
      ),
    );
  };

  useFrame((_, delta) => {
    if (decorMode && draggingId.current) {
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.ray.intersectPlane(floorPlane, hitPoint)) {
        moveSelectedTo(hitPoint.x, hitPoint.z);
      }
      return;
    }
    if (decorMode) {
      movingRef.current = false;
      return;
    }

    const dist = playerPos.current.distanceTo(targetPos.current);
    if (dist > 0.04) {
      movingRef.current = true;
      const step = Math.min(1, WALK_SPEED * delta / Math.max(dist, 0.0001));
      playerPos.current.lerp(targetPos.current, step);
      stepRef.current += delta;
      if (stepRef.current > 0.28) {
        stepRef.current = 0;
        const overRug = allPropsRef.current.some(
          (p) =>
            p.type === 'rug' &&
            Math.hypot(playerPos.current.x - p.x, playerPos.current.z - p.z) < 0.85 * (p.scale ?? 1),
        );
        playHouseSound('footstep', overRug ? 0.04 : 0.07);
      }
    } else if (pathIndexRef.current < pathRef.current.length - 1) {
      pathIndexRef.current += 1;
      const next = pathRef.current[pathIndexRef.current];
      targetPos.current.set(next.x, 0.02, next.z);
      movingRef.current = true;
    } else {
      movingRef.current = false;
      if (pendingActionRef.current) {
        const action = pendingActionRef.current;
        pendingActionRef.current = null;
        action();
      }
    }
  });

  useEffect(() => {
    const el = gl.domElement;
    const up = () => {
      if (draggingId.current) {
        playHouseSound('wood-knock', 0.08);
      }
      draggingId.current = null;
    };
    const move = (ev: PointerEvent) => {
      if (!draggingId.current) return;
      const rect = el.getBoundingClientRect();
      ndc.set(
        ((ev.clientX - rect.left) / rect.width) * 2 - 1,
        -((ev.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, camera);
      if (raycaster.ray.intersectPlane(floorPlane, hitPoint)) {
        moveSelectedTo(hitPoint.x, hitPoint.z);
      }
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointermove', move);
    return () => {
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('pointermove', move);
    };
  }, [gl, camera, floorPlane, hitPoint, raycaster]);

  const onFloorClick = (e: ThreeEvent<MouseEvent>) => {
    if (decorMode) {
      e.stopPropagation();
      if (!draggingId.current) onSelectProp?.(null);
      return;
    }
    if (!interactive) return;
    e.stopPropagation();
    beginWalkTo({ x: e.point.x, z: e.point.z });
  };

  const handlePropInteract = (propId: string, onArrive?: () => void) => {
    const prop = allPropsRef.current.find((p) => p.id === propId);
    if (!prop) {
      onArrive?.();
      return;
    }
    beginWalkTo(interactionPointFor(prop), onArrive);
  };

  const interactWithProp = (prop: InteriorProp, afterArrive: () => void) => {
    if (prop.type === 'bed') {
      handlePropInteract(prop.id, () => {
        afterArrive();
        setSittingOnBed(true);
        setBedHint(true);
        window.setTimeout(() => setSittingOnBed(false), 2200);
        window.setTimeout(() => setBedHint(false), 2800);
      });
      return;
    }
    if (prop.type === 'nightstand') {
      handlePropInteract(prop.id, () => {
        afterArrive();
        patchState({ nightstandOpen: !nightstandOpen });
      });
      return;
    }
    if (prop.type === 'cabinet') {
      handlePropInteract(prop.id, () => {
        afterArrive();
        patchState({ cabinetOpen: !cabinetOpen });
      });
      return;
    }
    if (prop.type === 'lamp') {
      handlePropInteract(prop.id, afterArrive);
      return;
    }
    if (prop.type === 'door') {
      handlePropInteract(prop.id, () => {
        setDoorAjar(true);
        afterArrive();
        window.setTimeout(() => onDoorExit(), 320);
      });
      return;
    }
    handlePropInteract(prop.id, afterArrive);
  };

  const beginDrag = (id: string, e: ThreeEvent<PointerEvent>) => {
    draggingId.current = id;
    onSelectProp?.(id);
    try {
      (e.target as unknown as { setPointerCapture?: (id: number) => void })?.setPointerCapture?.(
        e.pointerId,
      );
    } catch {
      /* ignore */
    }
    try {
      gl.domElement.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    if (e.point) {
      moveSelectedTo(e.point.x, e.point.z);
    }
  };

  return (
    <>
      <InteriorCameraRig />
      <RoomLighting themeTime={theme} lampOn={lampOn} curtainsOpen={curtainsOpen} />
      <CozyDioramaShell
        theme={scene.theme}
        themeTime={theme}
        lampOn={lampOn}
        curtainsOpen={curtainsOpen}
        windowOpen={windowOpen}
        interactive={interactive && !decorMode}
        onToggleCurtains={() => patchState({ curtainsOpen: !curtainsOpen })}
        onToggleWindow={() => patchState({ windowOpen: !windowOpen })}
      />

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, decorMode ? 0.08 : 0.005, 0]}
        onClick={onFloorClick}
        onPointerDown={(e) => {
          if (!decorMode || !selectedPropId) return;
          e.stopPropagation();
          beginDrag(selectedPropId, e);
        }}
        receiveShadow
      >
        <planeGeometry args={[DIORAMA_FLOOR_W + 0.4, DIORAMA_FLOOR_D + 0.4]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {decorMode && (
        <gridHelper args={[5.0, 25, '#a7f3d0', '#d1fae5']} position={[0, 0.03, 0]} />
      )}

      {SHOW_INTERIOR_NAV_DEBUG && (
        <InteriorNavDebug
          bounds={scene.walkBounds}
          collisions={liveCollisions}
          props={allProps}
          pathRef={pathRef}
        />
      )}

      {allProps
        .filter((p) => p.type !== 'curtain' && p.type !== 'window')
        .map((prop) => {
        const movable = decorMode && isMovableProp(prop);
        return (
          <group key={prop.id} renderOrder={Math.round(prop.z * 100)}>
            <CozyPropMesh
              prop={prop}
              theme={scene.theme}
              lampOn={lampOn}
              ownedItemIds={ownedItemIds}
              decorMode={decorMode}
              selected={selectedPropId === prop.id}
              movable={movable}
              onDecorSelect={(id) => onSelectProp?.(id)}
              onDecorPointerDown={(id, e) => {
                beginDrag(id, e);
              }}
              onLampToggle={() => patchState({ lampOn: !lampOn })}
              onDoorExit={undefined}
              breeze={breeze}
              nightstandOpen={nightstandOpen}
              cabinetOpen={cabinetOpen}
              doorAjar={doorAjar}
              sittingOnBed={sittingOnBed && prop.type === 'bed'}
              onInteract={
                !decorMode && interactive
                  ? (afterArrive) => interactWithProp(prop, afterArrive)
                  : undefined
              }
            />
          </group>
        );
      })}

      {bedHint && !decorMode && (
        <Html position={[-1.75, 1.15, -1.0]} center style={{ pointerEvents: 'none' }}>
          <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-stone-700 shadow">
            Sit · Rest
          </span>
        </Html>
      )}

      {!decorMode && (
        <>
          <PlayerCharacter
            color={sproutColor}
            name={sproutName}
            positionRef={playerPos}
            movingRef={movingRef}
            hatOverlay={hatOverlay}
            hatOffset={hatOffset}
          />
          <ResidentCharacter name={residentName} emoji={residentEmoji} positionRef={npcPos} />
        </>
      )}
    </>
  );
}

export function CozyHouseCanvas(props: CozyHouseSceneProps) {
  const dpr = useMemo(() => {
    if (typeof window === 'undefined') return INTERIOR_DPR_MIN;
    return Math.min(INTERIOR_DPR_MAX, Math.max(INTERIOR_DPR_MIN, window.devicePixelRatio));
  }, []);

  return (
    <Canvas
      orthographic
      shadows
      dpr={dpr}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ width: '100%', height: '100%', touchAction: 'none' }}
    >
      <color attach="background" args={['#e8f4f0']} />
      <fog attach="fog" args={['#e8f4f0', 16, 36]} />
      <SceneContent {...props} />
    </Canvas>
  );
}
