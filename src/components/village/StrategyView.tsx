import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber';
import { MapControls, useAnimations, useGLTF } from '@react-three/drei';
import { Group, OrthographicCamera } from 'three';
import { VILLAGE_GARDEN_CENTER, VILLAGE_HOUSES, VILLAGE_SHOP } from '../../config/villageConfig';
import type { VillageHouse, WorldPosition } from '../../models';

const PX = 40; // world pixels per 3D unit
const MIN_ZOOM = 10;
const MAX_ZOOM = 70;
const OFFSET = [30, 34, 30] as const; // isometric-style camera angle

const HOUSE_MODELS: Record<string, string> = {
  'house-player': 'your_cottage', 'house-lina': 'lina_s_home', 'house-sami': 'sami_s_home',
  'house-noor': 'noor_s_home', 'house-adam': 'adam_s_home', 'house-community': 'gathering_hall',
};

const at = (p: WorldPosition): [number, number, number] => [p.x / PX, 0, p.y / PX];

function Model({ path, position, scale = 1, onTap }: {
  path: string; position: WorldPosition; scale?: number; onTap?: () => void;
}) {
  const ref = useRef<Group>(null);
  const { scene, animations } = useGLTF(`/models/${path}.glb`);
  const copy = useMemo(() => scene.clone(true), [scene]);
  const { actions } = useAnimations(animations, ref);

  useEffect(() => {
    // buildings only animate when tapped, so they stay still here
    if (path.startsWith('kawniees')) Object.values(actions).forEach((a) => a?.play());
  }, [actions, path]);

  return (
    <group
      ref={ref}
      position={at(position)}
      scale={scale}
      onClick={onTap && ((e) => { e.stopPropagation(); if (e.delta < 6) onTap(); })}
    >
      <primitive object={copy} />
    </group>
  );
}

function PathStrip({ from, to }: { from: WorldPosition; to: WorldPosition }) {
  const [ax, , az] = at(from);
  const [bx, , bz] = at(to);
  return (
    <mesh
      position={[(ax + bx) / 2, 0.01, (az + bz) / 2]}
      rotation={[0, Math.atan2(bx - ax, bz - az), 0]}
    >
      <boxGeometry args={[0.9, 0.02, Math.hypot(bx - ax, bz - az)]} />
      <meshStandardMaterial color="#c2a878" />
    </mesh>
  );
}

function Rig({ focus, zoomRef }: { focus: WorldPosition; zoomRef: React.RefObject<(f: number) => void> }) {
  const camera = useThree((s) => s.camera) as OrthographicCamera;
  const controls = useRef<React.ComponentRef<typeof MapControls>>(null);
  const start = useRef(focus);

  useEffect(() => {
    const [x, , z] = at(start.current);
    camera.position.set(x + OFFSET[0], OFFSET[1], z + OFFSET[2]);
    controls.current?.target.set(x, 0, z);
    controls.current?.update();
    zoomRef.current = (factor) => {
      camera.zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, camera.zoom * factor));
      camera.updateProjectionMatrix();
    };
  }, [camera, zoomRef]);

  return <MapControls ref={controls} enableRotate={false} screenSpacePanning minZoom={MIN_ZOOM} maxZoom={MAX_ZOOM} />;
}

interface Props {
  player: { position: WorldPosition; color: string };
  friends: { id: string; position: WorldPosition; color: string }[];
  night: boolean;
  onHouseTap: (house: VillageHouse) => void;
  onShopTap: () => void;
  onGroundTap: (position: WorldPosition) => void;
}

export function StrategyView({ player, friends, night, onHouseTap, onShopTap, onGroundTap }: Props) {
  const zoomRef = useRef<(f: number) => void>(() => {});
  const center = VILLAGE_SHOP.doorPosition;

  // fixed, repeatable ring of trees around the village
  const trees = useMemo(
    () => Array.from({ length: 70 }, (_, i) => {
      const angle = i * 2.4;
      const radius = 520 + ((i * 97) % 600);
      return {
        path: i % 4 === 0 ? 'world_objects/acacia_tree' : 'village/pine_tree',
        position: { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius },
      };
    }),
    [center],
  );

  const tapGround = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta < 6) onGroundTap({ x: e.point.x * PX, y: e.point.z * PX });
  };

  const button = 'focus-ring flex h-11 w-11 items-center justify-center rounded-full bg-white/85 text-xl font-bold text-gray-800 shadow';

  return (
    <div className="absolute inset-0 z-20 touch-none">
      <Canvas flat orthographic camera={{ zoom: 26, near: 0.1, far: 400 }} dpr={[1, 1.5]}>
        <color attach="background" args={[night ? '#1c2b3a' : '#7a9a52']} />
        <hemisphereLight args={['#ffffff', '#6b7a55', night ? 0.8 : 1.8]} />
        <directionalLight position={[10, 20, 5]} intensity={night ? 0.4 : 1.2} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[45, -0.02, 45]} onClick={tapGround}>
          <planeGeometry args={[140, 140]} />
          <meshStandardMaterial color="#7a9a52" />
        </mesh>
        {[...VILLAGE_HOUSES.map((h) => h.position), VILLAGE_GARDEN_CENTER.position].map((p, i) => (
          <PathStrip key={i} from={center} to={p} />
        ))}
        <Suspense fallback={null}>
          {VILLAGE_HOUSES.map((h) => (
            <Model key={h.id} path={`village/${HOUSE_MODELS[h.id] ?? 'your_cottage'}`} position={h.position} scale={1.5} onTap={() => onHouseTap(h)} />
          ))}
          <Model path="village/sprout_sparkle" position={VILLAGE_SHOP.position} scale={1.6} onTap={onShopTap} />
          <Model path="village/garden_center" position={VILLAGE_GARDEN_CENTER.position} scale={1.5} />
          {trees.map((t, i) => <Model key={i} path={t.path} position={t.position} />)}
          <Model path={`kawniees/${player.color}`} position={player.position} scale={1.1} />
          {friends.map((f) => <Model key={f.id} path={`kawniees/${f.color}`} position={f.position} />)}
        </Suspense>
        <Rig focus={player.position} zoomRef={zoomRef} />
      </Canvas>
      <div className="absolute bottom-24 right-3 flex flex-col gap-2">
        <button type="button" className={button} onClick={() => zoomRef.current(1.3)} aria-label="Zoom in">+</button>
        <button type="button" className={button} onClick={() => zoomRef.current(1 / 1.3)} aria-label="Zoom out">−</button>
      </div>
    </div>
  );
}
