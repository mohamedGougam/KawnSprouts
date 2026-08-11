import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type { InteriorSceneConfig } from '../../../../config/interiorSceneConfig';
import type { HouseFurniturePose, SproutColor } from '../../../../models';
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
}

function RoomLighting({ themeTime, lampOn }: { themeTime: 'day' | 'evening' | 'night'; lampOn: boolean }) {
  const ambient = themeTime === 'night' ? 0.42 : themeTime === 'evening' ? 0.55 : 0.72;
  const key = themeTime === 'day' ? 1.05 : themeTime === 'evening' ? 0.55 : 0.28;
  return (
    <>
      <ambientLight intensity={ambient} color="#fff5eb" />
      <directionalLight
        position={[-2.8, 6.5, 2.2]}
        intensity={key}
        color="#ffe8b8"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.5}
        shadow-camera-far={18}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-bias={-0.0008}
      />
      <directionalLight position={[2.5, 3.5, 3.5]} intensity={0.28} color="#ffd6c8" />
      <hemisphereLight args={['#fff7ed', '#c4b5a0', 0.42]} />
      {/* Window-side fill */}
      <pointLight position={[-1.8, 1.4, -0.1]} intensity={themeTime === 'night' ? 0.08 : 0.35} color="#fde68a" distance={4} />
      {lampOn && (
        <pointLight position={[-0.55, 0.95, -1.1]} intensity={0.75} color="#fbbf24" distance={3.2} decay={2} />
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
  hatOverlay,
  hatOffset,
}: {
  color: SproutColor;
  name: string;
  positionRef: MutableRefObject<THREE.Vector3>;
  hatOverlay?: string | null;
  hatOffset?: { offsetX?: number; offsetY?: number; scale?: number } | null;
}) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.position.copy(positionRef.current);
      groupRef.current.renderOrder = Math.round(positionRef.current.z * 100);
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
        zIndexRange={[100, 0]}
        transform
        sprite
      >
        <VillageSproutMarker
          color={color}
          name={name}
          isPlayer
          position={{ x: 0, y: 0 }}
          onTap={() => {}}
          embedded
          animate={false}
          labelScale={0.48}
          interiorScale={INTERIOR_MARKER_SCALE}
          hatOverlay={hatOverlay}
          hatOffset={hatOffset}
        />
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
      groupRef.current.renderOrder = Math.round(positionRef.current.z * 100);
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
          style={{ transform: `scale(${INTERIOR_MARKER_SCALE})`, transformOrigin: 'center bottom' }}
        >
          <span className="text-xl drop-shadow-lg">{emoji}</span>
          <span className="mt-0.5 rounded-full bg-amber-100/95 px-2 py-0.5 text-[9px] font-semibold text-amber-900 shadow">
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
}: CozyHouseSceneProps) {
  const [lampOn, setLampOn] = useState(theme !== 'day');
  const playerPos = useRef(new THREE.Vector3(scene.playerStart.x, 0.02, scene.playerStart.z));
  const targetPos = useRef(new THREE.Vector3(scene.playerStart.x, 0.02, scene.playerStart.z));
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
    if (decorMode) return;
    playerPos.current.lerp(targetPos.current, 1 - Math.exp(-8 * delta));
    if (playerPos.current.distanceTo(targetPos.current) > 0.05) {
      stepRef.current += delta;
      if (stepRef.current > 0.28) {
        stepRef.current = 0;
        playHouseSound('footstep', 0.07);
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
    const next = clampWalkTarget(e.point.x, e.point.z, scene.walkBounds, scene.collisions);
    targetPos.current.set(next.x, 0.02, next.z);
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
      <RoomLighting themeTime={theme} lampOn={lampOn} />
      <CozyDioramaShell theme={scene.theme} themeTime={theme} lampOn={lampOn} />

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
        <gridHelper args={[3.6, 18, '#a7f3d0', '#d1fae5']} position={[0, 0.03, 0]} />
      )}

      {allProps.map((prop) => {
        const movable = decorMode && isMovableProp(prop);
        return (
          <CozyPropMesh
            key={prop.id}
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
            onLampToggle={() => setLampOn((v) => !v)}
            onDoorExit={prop.type === 'door' ? onDoorExit : undefined}
          />
        );
      })}

      {scene.props.some((p) => p.type === 'window') && (
        <mesh
          position={[-2.05, 1.25, -0.15]}
          onClick={(e) => {
            e.stopPropagation();
            if (!decorMode) playHouseSound('wind-window');
          }}
        >
          <sphereGeometry args={[0.35, 8, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}

      {!decorMode && (
        <>
          <PlayerCharacter
            color={sproutColor}
            name={sproutName}
            positionRef={playerPos}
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
