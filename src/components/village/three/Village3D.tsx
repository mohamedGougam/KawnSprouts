import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { ZoomIn, ZoomOut } from 'lucide-react';
import { Model, hasModel, toonSteps } from './Model';
import { StyleSwitch, usePixelCanvas } from './pixelStyle';
import { Kawniee } from './Kawniee';
import { createRoamer, stepRoamer, type Ground as Terrain } from '../../../services/roamer';
import { getTerrainAt } from '../../../services/worldNavService';
import { BUILDING_SETBACK, PIXELS_PER_UNIT, PROPS } from '../../../services/obstacles';
import { VILLAGE_HOUSES, VILLAGE_SHOP, VILLAGE_GARDEN_CENTER, WORLD_OBJECTS, WORLD_SIZE } from '../../../config/villageConfig';
import { LANDSCAPE_RUINS, HERB_PATCHES } from '../../../config/landscapeConfig';
import { DEPTH_TREES, SECRET_DISCOVERIES } from '../../../config/worldPropsConfig';
import { getTerrainGrid } from '../../../services/worldNavService';
import type { WorldPosition } from '../../../models';

const SCALE = 1 / PIXELS_PER_UNIT;
const at = (p: WorldPosition, y = 0): [number, number, number] => [(p.x - WORLD_SIZE / 2) * SCALE, y, (p.y - WORLD_SIZE / 2) * SCALE];
const behind = (p: WorldPosition): [number, number, number] => { const [x, y, z] = at(p); return [x, y, z - BUILDING_SETBACK * SCALE]; };
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const TILE_COLORS: Record<string, string> = { water: '#5fb8e8', bridge: '#e2c595' };
const GRASS = '#86c56f';
const PATH = '#e2c595';
/** A colour used exactly as written, like the demo did. */
const raw = (hex: string, dim = 1) => new THREE.Color().setHex(parseInt(hex.slice(1), 16), THREE.LinearSRGBColorSpace).multiplyScalar(dim);

export interface Entity { key: string; model: string; position: WorldPosition; label?: string; scale?: number; onTap?: () => void; extra?: ReactNode; }
interface Props {
  player: WorldPosition; playerModel: string; playerScale: number; hat: string | null; bike: string | null; boat: boolean;
  night: boolean; entities: Entity[]; playerExtra?: ReactNode;
  onGround: (p: WorldPosition) => void; onHouse: (id: string) => void; onShop: () => void; onGarden: () => void;
  onSecret: (id: string) => void; onPlayer: () => void;
}

/** A model that glides to its target and faces the way it is moving. */
function Actor({ position, onTap, rigged = false, children }: { position: WorldPosition; onTap?: () => void; rigged?: boolean; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const start = useRef(at(position));
  useFrame(({ clock }, dt) => {
    const g = ref.current;
    if (!g || !body.current) return;
    const [x, , z] = at(position);
    const dx = x - g.position.x;
    const dz = z - g.position.z;
    const moving = Math.hypot(dx, dz) > 0.03;
    const k = Math.min(1, dt * 6);
    g.position.x += dx * k;
    g.position.z += dz * k;
    if (rigged) return; // a Kawniee turns and hops by itself
    if (moving) body.current.rotation.y = Math.atan2(dx, dz);
    body.current.position.y = moving ? Math.abs(Math.sin(clock.elapsedTime * 9)) * 0.18 : 0;
  });
  return (
    <group ref={ref} position={start.current} onClick={onTap && ((e) => { if (e.delta < 8) { e.stopPropagation(); onTap(); } })}>
      <group ref={body}>{children}</group>
    </group>
  );
}

/** A friend or animal: walks to where the game puts it, then potters about. */
function Walker({ entity, children }: { entity: Entity; children: ReactNode }) {
  const kind = entity.model.slice(entity.model.indexOf('/') + 1);
  const animal = entity.model.startsWith('animals/');
  const flies = kind === 'sky_bird';
  const radius = !animal ? 22 : kind === 'elephant' ? 48 : kind === 'giraffe' || kind === 'gazelle' || kind === 'fox' ? 34 : 24;
  const swims = kind === 'fish' || ((kind === 'duck' || kind === 'frog') && getTerrainAt(entity.position) === 'water');
  const ground: Terrain = flies ? 'any' : swims ? 'water' : 'land';
  const speed = !animal ? 110 : kind === 'bunny' || kind === 'fox' ? 90 : kind === 'elephant' ? 45 : 65;
  const state = useRef<ReturnType<typeof createRoamer> | null>(null);
  state.current ??= createRoamer(entity.position, radius, ground);
  const start = useRef(at(state.current.pos));
  const ref = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  useFrame(({ clock }, delta) => {
    const r = state.current!;
    const before = r.pos;
    stepRoamer(r, entity.position, radius, ground, speed, Math.min(delta, 0.1));
    const dx = r.pos.x - before.x;
    const dz = r.pos.y - before.y;
    const moving = Math.hypot(dx, dz) > 0.01;
    ref.current?.position.set(...at(r.pos, flies ? 4.5 : 0));
    if (!body.current || !animal) return; // a Kawniee turns and hops by itself
    if (moving) {
      const turn = Math.atan2(dx, dz) - body.current.rotation.y;
      body.current.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.15;
    }
    const t = clock.elapsedTime;
    body.current.position.y = moving ? Math.abs(Math.sin(t * 9)) * 0.14 : Math.sin(t * 2.5 + radius) * 0.025;
  });
  return (
    <group ref={ref} position={start.current} onClick={entity.onTap && ((e) => { if (e.delta < 8) { e.stopPropagation(); entity.onTap!(); } })}>
      <group ref={body}>{children}</group>
    </group>
  );
}

const Label = ({ y, children }: { y: number; children: ReactNode }) => (
  <Html position={[0, y, 0]} center zIndexRange={[20, 0]}>
    <div className="whitespace-nowrap text-center text-[11px] font-semibold text-gray-800 [text-shadow:0_0_4px_white]">{children}</div>
  </Html>
);

function Ground({ onGround }: { onGround: (p: WorldPosition) => void }) {
  const texture = useMemo(() => {
    const grid = getTerrainGrid();
    const canvas = document.createElement('canvas');
    canvas.height = grid.length;
    canvas.width = grid[0].length;
    const ctx = canvas.getContext('2d')!;
    grid.forEach((row, y) => row.forEach((tile, x) => {
      ctx.fillStyle = TILE_COLORS[tile] ?? GRASS;
      ctx.fillRect(x, y, 1, 1);
    }));
    const t = new THREE.CanvasTexture(canvas);
    t.magFilter = THREE.NearestFilter;
    return t;
  }, []);
  const tap = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta >= 8) return;
    const limit = (v: number) => Math.round(Math.max(80, Math.min(WORLD_SIZE - 80, v / SCALE + WORLD_SIZE / 2)));
    onGround({ x: limit(e.point.x), y: limit(e.point.z) });
  };
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow onClick={tap}>
      <planeGeometry args={[WORLD_SIZE * SCALE, WORLD_SIZE * SCALE]} />
      <meshToonMaterial map={texture} gradientMap={toonSteps} />
    </mesh>
  );
}

/** Dirt paths to every door and little flower dots, as in the demo. */
function GroundDetails() {
  const dots = useMemo(() => {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const grid = getTerrainGrid();
    const centre = at(VILLAGE_SHOP.position);
    const tile = WORLD_SIZE / grid.length;
    return Array.from({ length: 500 }, (_, i) => {
      const x = centre[0] + (rnd() - 0.5) * 70;
      const z = centre[2] + (rnd() - 0.5) * 70;
      const land = grid[Math.floor((z / SCALE + WORLD_SIZE / 2) / tile)]?.[Math.floor((x / SCALE + WORLD_SIZE / 2) / tile)] === 'land';
      return land ? { x, z, color: ['#ff9fb8', '#ffe27a', '#ffffff'][i % 3] } : null;
    }).filter((d) => d !== null);
  }, []);
  const doors = [...VILLAGE_HOUSES, VILLAGE_SHOP, VILLAGE_GARDEN_CENTER].map((b) => b.position);
  return (
    <>
      {doors.map((p, i) => (
        <mesh key={i} position={[at(p)[0], 0.02, at(p)[2] - 0.8]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow raycast={() => null}>
          <planeGeometry args={[2.2, 5]} />
          <meshToonMaterial color={raw(PATH)} gradientMap={toonSteps} />
        </mesh>
      ))}
      {dots.map((d, i) => (
        <mesh key={i} position={[d.x, 0.12, d.z]} raycast={() => null}>
          <sphereGeometry args={[0.12, 8, 6]} />
          <meshToonMaterial color={raw(d.color)} gradientMap={toonSteps} />
        </mesh>
      ))}
    </>
  );
}

function FollowCamera({ target, view }: { target: WorldPosition; view: React.RefObject<{ angle: number; distance: number }> }) {
  const focus = useRef(new THREE.Vector3(...at(target)));
  useFrame(({ camera }, dt) => {
    focus.current.lerp(new THREE.Vector3(...at(target)), Math.min(1, dt * 5));
    const { angle, distance } = view.current;
    camera.position.set(focus.current.x + Math.sin(angle) * distance * 0.7, distance * 0.8, focus.current.z + Math.cos(angle) * distance * 0.7);
    camera.lookAt(focus.current.x, 0.8, focus.current.z);
  });
  useFrame(({ scene }) => {
    const extra = Math.max(0, view.current.distance - HOME_DISTANCE) * 1.06;
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.near = 35 + extra;
      scene.fog.far = 75 + extra;
    }
    scene.traverse((o) => {
      if (!(o instanceof THREE.DirectionalLight)) return;
      const half = Math.max(22, view.current.distance * 1.3);
      const box = o.shadow.camera;
      if (box.right === half) return;
      box.left = box.bottom = -half;
      box.right = box.top = half;
      box.updateProjectionMatrix();
    });
  });
  return null;
}

/** Sunlight with shadows that stays with the player. */
function Sun({ target, intensity }: { target: WorldPosition; intensity: number }) {
  const ref = useRef<THREE.DirectionalLight>(null);
  useFrame(() => {
    const l = ref.current;
    if (!l) return;
    const [x, , z] = at(target);
    l.position.set(x + 14, 22, z + 10);
    l.target.position.set(x, 0, z);
    l.target.updateMatrixWorld();
  });
  return (
    <directionalLight ref={ref} color={raw('#fff1d6')} intensity={intensity} castShadow shadow-mapSize={[1024, 1024]}>
      <orthographicCamera attach="shadow-camera" args={[-22, 22, 22, -22, 1, 80]} />
    </directionalLight>
  );
}

function Butterfly({ index, home }: { index: number; home: WorldPosition }) {
  const ref = useRef<THREE.Group>(null);
  const names = ['sunny_wing', 'berry_flutter', 'cloud_dancer', 'moon_spark', 'heart_wing', 'tiny_rainbow'];
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 0.5 + index * 2;
    const [x, , z] = at(home);
    ref.current?.position.set(x + Math.sin(t) * 3, 1.6 + Math.sin(t * 3) * 0.3, z + Math.cos(t * 0.8) * 3);
    if (ref.current) ref.current.scale.x = 0.65 + Math.abs(Math.sin(clock.elapsedTime * 8 + index)) * 0.35;
  });
  return <group ref={ref}><Model raw name={`butterflies/${names[index]}`} /></group>;
}

function Scenery({ onHouse, onShop, onGarden, onSecret }: Pick<Props, 'onHouse' | 'onShop' | 'onGarden' | 'onSecret'>) {
  const tap = (fn: () => void) => (e: ThreeEvent<MouseEvent>) => { if (e.delta < 8) { e.stopPropagation(); fn(); } };
  const herb = (type: string) => (hasModel(`village/${type}`) ? `village/${type}` : 'village/clover');
  const scatter = (type: string) => [type, slug(type)].map((t) => `secrets_and_scenery/${t}`).find(hasModel) ?? 'secrets_and_scenery/bush';
  const ruin = ['ruined_house', 'old_windmill', 'broken_wall'];
  return (
    <>
      {VILLAGE_HOUSES.map((h) => (
        <group key={h.id} position={behind(h.position)} scale={1.3} onClick={tap(() => onHouse(h.id))}>
          <Model raw name={`village/${slug(h.label)}`} />
          <Label y={3}>{h.label}</Label>
        </group>
      ))}
      <group position={behind(VILLAGE_SHOP.position)} scale={1.4} onClick={tap(onShop)}>
        <Model raw name="village/sprout_sparkle" /><Label y={3.2}>{VILLAGE_SHOP.label}</Label>
      </group>
      <group position={behind(VILLAGE_GARDEN_CENTER.position)} scale={1.4} onClick={tap(onGarden)}>
        <Model raw name="village/garden_center" /><Label y={3}>{VILLAGE_GARDEN_CENTER.label}</Label>
      </group>
      {DEPTH_TREES.map((t, i) => <group key={i} position={at(t.position)} scale={t.scale ?? 1}><Model raw name="village/pine_tree" /></group>)}
      {LANDSCAPE_RUINS.map((r, i) => <group key={r.id} position={at(r.position)} scale={1.3}><Model raw name={`village/${ruin[i % 3]}`} /></group>)}
      {HERB_PATCHES.map((h) => <group key={h.id} position={at(h.position)}><Model raw name={herb(h.type)} /></group>)}
      {PROPS.map((s, i) => <group key={i} position={at(s.position)} rotation={[0, i * 1.3, 0]} scale={0.8}><Model raw name={scatter(s.type)} /></group>)}
      {SECRET_DISCOVERIES.map((s) => (
        <mesh key={s.id} position={at(s.position, 0.4)} onClick={tap(() => onSecret(s.id))}>
          <sphereGeometry args={[0.6, 8, 6]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
    </>
  );
}

const HOME_DISTANCE = 17;
const MAX_DISTANCE = 45;

export function Village3D(props: Props) {
  const view = useRef({ angle: 0.4, distance: HOME_DISTANCE });
  const [farthest, setFarthest] = useState(false);
  const drag = useRef<number | null>(null);
  const [ready, setReady] = useState(false);
  const look = usePixelCanvas();
  // The demo dims its lights and sky a little in pixel mode.
  const light = Math.PI * (look.pixel ? 0.55 : 0.68) * (props.night ? 0.8 : 1);
  const sky = raw(props.night ? '#4a5f8f' : '#bfe6f5', look.pixel ? 0.7 : 1);
  const zoom = (f: number) => {
    view.current.distance = Math.min(MAX_DISTANCE, Math.max(8, view.current.distance * f));
    setFarthest(view.current.distance === MAX_DISTANCE);
  };
  // each tap steps further out; from the farthest view, one tap comes back
  const zoomButton = () => zoom(farthest ? HOME_DISTANCE / MAX_DISTANCE : 1.4);
  return (
    <div
      className="absolute inset-0 touch-none"
      data-ready={ready}
      onPointerDown={(e) => { drag.current = e.clientX; }}
      onPointerMove={(e) => { if (drag.current !== null) { view.current.angle -= (e.clientX - drag.current) * 0.006; drag.current = e.clientX; } }}
      onPointerUp={() => { drag.current = null; }}
      onPointerLeave={() => { drag.current = null; }}
      onWheel={(e) => zoom(1 + e.deltaY * 0.001)}
    >
      <Canvas
        key={look.style}
        linear
        flat
        dpr={look.dpr}
        gl={{ antialias: false }}
        shadows="soft"
        camera={{ fov: 35, far: 400 }}
        style={look.css}
        onCreated={() => setReady(true)}
      >
        <color attach="background" args={[sky]} />
        <fog attach="fog" args={[sky, 35, 75]} />
        <hemisphereLight args={[raw('#dff4ff'), raw('#7fb36a'), 0.75 * light]} />
        <Sun target={props.player} intensity={0.9 * light} />
        <FollowCamera target={props.player} view={view} />
        <Ground onGround={props.onGround} />
        <GroundDetails />
        <Scenery onHouse={props.onHouse} onShop={props.onShop} onGarden={props.onGarden} onSecret={props.onSecret} />
        {WORLD_OBJECTS.slice(0, 6).map((o, i) => <Butterfly key={o.id} index={i} home={o.position} />)}
        {props.entities.map((en) => {
          const sprout = en.model.startsWith('kawniees/');
          const inner = (
            <>
              <group scale={en.scale ?? 1}>{sprout ? <Kawniee raw color={en.model.slice(9)} /> : <Model raw name={en.model} />}</group>
              {en.label && <Label y={2.5}>{en.label}</Label>}
              {en.extra && <Html position={[0, 3, 0]} center zIndexRange={[30, 0]}><div className="relative">{en.extra}</div></Html>}
            </>
          );
          return sprout || en.model.startsWith('animals/')
            ? <Walker key={en.key} entity={en}>{inner}</Walker>
            : <Actor key={en.key} position={en.position} onTap={en.onTap}>{inner}</Actor>;
        })}
        <Actor position={props.player} onTap={props.onPlayer} rigged>
          {props.boat && <Model raw name="village/boat" />}
          <group position-y={props.boat ? 0.45 : props.bike ? 0.35 : 0} scale={props.playerScale}>
            <Kawniee raw color={props.playerModel.slice(9)} hat={props.hat} riding={props.boat || Boolean(props.bike)} />
          </group>
          {props.bike && <group rotation-y={Math.PI / 2}><Model raw name={`bikes/${props.bike}`} /></group>}
          {props.playerExtra && <Html position={[0, 3, 0]} center zIndexRange={[30, 0]}><div className="relative">{props.playerExtra}</div></Html>}
        </Actor>
      </Canvas>
      <div className="pointer-events-none absolute inset-x-0 top-2 z-30 flex justify-center">
        <StyleSwitch />
      </div>
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={zoomButton}
        className="focus-ring absolute bottom-24 right-3 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-emerald-500/55 text-white shadow-sm backdrop-blur-md transition-colors hover:bg-emerald-500/75"
        aria-label={farthest ? 'Zoom back in' : 'Zoom out'}
      >
        {farthest ? <ZoomIn size={18} strokeWidth={2.25} /> : <ZoomOut size={18} strokeWidth={2.25} />}
      </button>
    </div>
  );
}
