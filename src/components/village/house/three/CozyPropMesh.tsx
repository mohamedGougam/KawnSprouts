import { collisionHalfSize } from '../../../../services/interiorNavService';
import { Model } from '../../three/Model';
import { useRef, type ReactNode, type RefObject } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { InteriorProp, InteriorPropType, InteriorTheme } from '../../../../config/interiorSceneConfig';
import { hasHouseOwnedItem } from '../../../../services/houseDecorService';
import { playHouseSound, type HouseSoundType } from '../../../../services/houseAudioService';

const SOUND_COOLDOWN_MS = 420;
let lastSoundAt = 0;

const PROP_MODELS: Partial<Record<InteriorPropType, string>> = Object.fromEntries(
  ['bed','sofa','chair','nightstand','cabinet','shelf','rug','doormat','cushion','painting','clock','plant','vase','teacup','book','basket','chest','teddy','slippers'].map((t) => [t, t === 'book' ? 'books' : t]).concat([['table','tea_table'],['plant-floor','plant'],['storage-box','storage_box'],['heart-note','heart_note']]),
);

function solidSize(type: InteriorPropType): [number, number, number] {
  const hit = propHitSize(type);
  const solid = collisionHalfSize(type);
  if (!solid) return hit;
  // the bed model is turned a quarter, so its width and depth swap
  const [w, d] = [solid.halfW * 2, solid.halfD * 2];
  return type === 'bed' ? [d, hit[1], w] : [w, hit[1], d];
}

function playPropSound(sound: HouseSoundType) {
  const now = Date.now();
  if (now - lastSoundAt < SOUND_COOLDOWN_MS) return;
  lastSoundAt = now;
  playHouseSound(sound);
}

function propHitSize(type: InteriorPropType, decorMode = false): [number, number, number] {
  const boost = decorMode ? 1.35 : 1;
  let size: [number, number, number];
  switch (type) {
    case 'bed':
      size = [1.55, 0.7, 1.05];
      break;
    case 'sofa':
      size = [1.25, 0.65, 0.7];
      break;
    case 'table':
      size = [0.95, 0.55, 0.95];
      break;
    case 'chair':
      size = [0.68, 0.78, 0.68];
      break;
    case 'shelf':
      size = [1.45, 0.55, 0.4];
      break;
    case 'cabinet':
      size = [0.75, 1.05, 0.55];
      break;
    case 'rug':
      size = [1.85, 0.12, 1.85];
      break;
    case 'door':
      size = [0.75, 1.25, 0.45];
      break;
    case 'nightstand':
      size = [0.5, 0.55, 0.45];
      break;
    case 'plant-floor':
    case 'plant':
      size = [0.55, 0.7, 0.55];
      break;
    case 'chest':
    case 'storage-box':
    case 'basket':
      size = [0.55, 0.45, 0.5];
      break;
    case 'cushion':
      size = [0.55, 0.35, 0.55];
      break;
    case 'painting':
      size = [0.55, 0.45, 0.2];
      break;
    case 'clock':
      size = [0.4, 0.4, 0.2];
      break;
    case 'teddy':
      size = [0.45, 0.5, 0.45];
      break;
    case 'curtain':
      size = [0.2, 0.7, 0.15];
      break;
    default:
      size = [0.55, 0.5, 0.55];
  }
  return [size[0] * boost, size[1] * boost, size[2] * boost];
}

function propHitCenterY(type: InteriorPropType): number {
  if (type === 'rug' || type === 'doormat') return 0.05;
  if (type === 'painting' || type === 'clock' || type === 'shelf') return 0.2;
  if (type === 'door') return 0.6;
  if (type === 'curtain') return 0.2;
  if (type === 'cabinet') return 0.5;
  if (type === 'sofa') return 0.3;
  return 0.28;
}

function defaultPropClick(
  prop: InteriorProp,
  onClick: (e: ThreeEvent<MouseEvent>, sound?: HouseSoundType, fn?: () => void) => void,
  onDoorExit?: () => void,
) {
  switch (prop.type) {
    case 'door':
      return (e: ThreeEvent<MouseEvent>) => onClick(e, 'door-creak', onDoorExit);
    case 'bed':
    case 'sofa':
    case 'cushion':
      return (e: ThreeEvent<MouseEvent>) => onClick(e, 'cushion');
    case 'table':
    case 'nightstand':
    case 'chest':
    case 'cabinet':
    case 'storage-box':
    case 'basket':
      return (e: ThreeEvent<MouseEvent>) => onClick(e, 'wood-knock');
    case 'chair':
      return (e: ThreeEvent<MouseEvent>) => onClick(e, 'wood-bounce');
    case 'shelf':
    case 'book':
      return (e: ThreeEvent<MouseEvent>) => onClick(e, 'page-turn');
    case 'rug':
      return (e: ThreeEvent<MouseEvent>) => onClick(e, 'cushion');
    case 'teacup':
      return (e: ThreeEvent<MouseEvent>) => onClick(e, 'steam');
    case 'vase':
      return (e: ThreeEvent<MouseEvent>) => onClick(e, 'wood-knock');
    case 'plant-floor':
    case 'plant':
      return (e: ThreeEvent<MouseEvent>) => onClick(e, 'leaf-rustle');
    case 'clock':
      return (e: ThreeEvent<MouseEvent>) => onClick(e, 'clock-tick');
    case 'painting':
      return (e: ThreeEvent<MouseEvent>) => onClick(e, 'wood-knock');
    case 'teddy':
      return (e: ThreeEvent<MouseEvent>) => onClick(e, 'cushion');
    case 'heart-note':
    case 'curtain':
      return (e: ThreeEvent<MouseEvent>) => onClick(e, 'chime-soft');
    default:
      return (e: ThreeEvent<MouseEvent>) => onClick(e, 'wood-knock');
  }
}

interface CozyPropMeshProps {
  prop: InteriorProp;
  theme: InteriorTheme;
  onDoorExit?: () => void;
  lampOn: boolean;
  onLampToggle: () => void;
  ownedItemIds?: string[];
  decorMode?: boolean;
  selected?: boolean;
  movable?: boolean;
  onDecorSelect?: (propId: string) => void;
  onDecorPointerDown?: (propId: string, e: ThreeEvent<PointerEvent>) => void;
  /** Walk to prop first, then run the arrived callback (sound/action). */
  onInteract?: (afterArrive: () => void) => void;
  breeze?: number;
  nightstandOpen?: boolean;
  cabinetOpen?: boolean;
  doorAjar?: boolean;
  sittingOnBed?: boolean;
}

export function CozyPropMesh({
  prop,
  theme,
  onDoorExit,
  lampOn,
  onLampToggle,
  ownedItemIds = [],
  decorMode = false,
  selected = false,
  movable = false,
  onDecorSelect,
  onDecorPointerDown,
  onInteract,
  breeze = 0,
  nightstandOpen = false,
  cabinetOpen = false,
  doorAjar = false,
  sittingOnBed = false,
}: CozyPropMeshProps) {
  const animRef = useRef(0);
  const ref = useRef<THREE.Group>(null);
  const s = prop.scale ?? 1;

  useFrame((_, delta) => {
    if (!ref.current || animRef.current <= 0) return;
    animRef.current = Math.max(0, animRef.current - delta * 3.5);
    if (prop.type === 'door') {
      ref.current.rotation.y = (prop.rotation ?? 0) + animRef.current * 0.45;
    } else {
      const t = animRef.current;
      ref.current.scale.y = s * (1 + Math.sin(t * 14) * 0.04 * t);
    }
  });

  const bump = () => {
    animRef.current = 1;
  };

  const click = (e: ThreeEvent<MouseEvent>, sound?: HouseSoundType, fn?: () => void) => {
    e.stopPropagation();
    if (decorMode) {
      if (movable) {
        onDecorSelect?.(prop.id);
        bump();
      }
      return;
    }
    const afterArrive = () => {
      if (sound) playPropSound(sound);
      bump();
      fn?.();
    };
    if (onInteract) {
      bump();
      onInteract(afterArrive);
      return;
    }
    afterArrive();
  };

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!decorMode || !movable) return;
    e.stopPropagation();
    onDecorSelect?.(prop.id);
    onDecorPointerDown?.(prop.id, e);
  };

  if (prop.type === 'lamp') {
    const starGlow = ownedItemIds.includes('star-lantern');
    return (
      <LampMesh
        groupRef={ref}
        prop={prop}
        theme={theme}
        lampOn={lampOn}
        starGlow={starGlow}
        scale={s}
        selected={selected}
        onPointerDown={handlePointerDown}
        onToggle={(e) => click(e, 'chime-soft', onLampToggle)}
      />
    );
  }

  const [hitW, hitH, hitD] = propHitSize(prop.type, decorMode);
  const hitY = propHitCenterY(prop.type);
  const handleHit = defaultPropClick(prop, click, onDoorExit);

  return (
    <group
      ref={ref}
      position={[prop.x, prop.y, prop.z]}
      rotation={[0, prop.rotation ?? 0, 0]}
      scale={s}
      onPointerDown={handlePointerDown}
    >
      {selected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[Math.max(hitW, hitD) * 0.35, Math.max(hitW, hitD) * 0.48, 28]} />
          <meshBasicMaterial color="#34d399" transparent opacity={0.85} depthWrite={false} />
        </mesh>
      )}
      <mesh
        visible={false}
        position={[0, hitY, 0]}
        onClick={handleHit}
        onPointerDown={handlePointerDown}
      >
        <boxGeometry args={[hitW, hitH, hitD]} />
      </mesh>
      {PROP_MODELS[prop.type] ? (
        // drawn no wider than the space the character is kept out of
        <group rotation-y={prop.type === 'bed' ? Math.PI / 2 : 0}>
          <Model name={`furniture/${PROP_MODELS[prop.type]}`} fit={solidSize(prop.type)} />
        </group>
      ) : (
      <PropShape
        prop={prop}
        theme={theme}
        lampOn={lampOn}
        ownedItemIds={ownedItemIds}
        onClick={click}
        onDoorExit={onDoorExit}
        breeze={breeze}
        nightstandOpen={nightstandOpen}
        cabinetOpen={cabinetOpen}
        doorAjar={doorAjar}
        sittingOnBed={sittingOnBed}
      />
      )}
    </group>
  );
}

function SoftShadowDisc({ radius = 0.35, opacity = 0.18 }: { radius?: number; opacity?: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
      <circleGeometry args={[radius, 20]} />
      <meshBasicMaterial color="#3b2210" transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
}

function LampMesh({
  groupRef,
  prop,
  theme,
  lampOn,
  starGlow,
  scale,
  selected,
  onPointerDown,
  onToggle,
}: {
  groupRef: RefObject<THREE.Group | null>;
  prop: InteriorProp;
  theme: InteriorTheme;
  lampOn: boolean;
  starGlow: boolean;
  scale: number;
  selected: boolean;
  onPointerDown: (e: ThreeEvent<PointerEvent>) => void;
  onToggle: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const shadeRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!shadeRef.current) return;
    const mat = shadeRef.current.material as THREE.MeshStandardMaterial;
    const base = lampOn ? (starGlow ? 1.05 : 0.7) : starGlow ? 0.35 : 0.15;
    mat.emissiveIntensity = lampOn ? base + Math.sin(clock.elapsedTime * 2.2) * 0.08 : base;
  });
  return (
    <group
      ref={groupRef}
      position={[prop.x, prop.y, prop.z]}
      scale={scale}
      onPointerDown={onPointerDown}
    >
      <mesh visible={false} onClick={onToggle}>
        <sphereGeometry args={[0.42, 10, 10]} />
      </mesh>
      {selected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[0.22, 0.32, 24]} />
          <meshBasicMaterial color="#34d399" transparent opacity={0.85} depthWrite={false} />
        </mesh>
      )}
      <mesh ref={shadeRef} position={[0, 0.08, 0]} castShadow onClick={onToggle}>
        <cylinderGeometry args={[0.16, 0.2, 0.22, 16]} />
        <meshStandardMaterial
          color="#fef3c7"
          emissive="#fbbf24"
          emissiveIntensity={lampOn ? (starGlow ? 1.15 : 0.75) : starGlow ? 0.4 : 0.18}
          roughness={0.85}
        />
      </mesh>
      {lampOn && (
        <mesh position={[0, 0.08, 0]} renderOrder={240} raycast={() => null}>
          <sphereGeometry args={[0.28, 12, 12]} />
          <meshBasicMaterial color="#fde68a" transparent opacity={0.12} depthWrite={false} depthTest={false} />
        </mesh>
      )}
      <mesh position={[0, -0.12, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.045, 0.28, 8]} />
        <meshStandardMaterial color={theme.trimColor} />
      </mesh>
      <mesh position={[0, -0.28, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.11, 0.06, 12]} />
        <meshStandardMaterial color={theme.trimColor} />
      </mesh>
    </group>
  );
}

function PropShape({
  prop,
  theme,
  onClick,
  onDoorExit,
  ownedItemIds = [],
  breeze = 0,
  nightstandOpen = false,
  cabinetOpen = false,
  doorAjar = false,
  sittingOnBed = false,
}: {
  prop: InteriorProp;
  theme: InteriorTheme;
  lampOn: boolean;
  ownedItemIds?: string[];
  onClick: (e: ThreeEvent<MouseEvent>, sound?: HouseSoundType, fn?: () => void) => void;
  onDoorExit?: () => void;
  breeze?: number;
  nightstandOpen?: boolean;
  cabinetOpen?: boolean;
  doorAjar?: boolean;
  sittingOnBed?: boolean;
}) {
  const owned = (id: string) => hasHouseOwnedItem(ownedItemIds, id);
  const wood = <meshStandardMaterial color={theme.trimColor} roughness={0.78} />;
  const woodLight = <meshStandardMaterial color="#c4a484" roughness={0.82} />;
  const cushion = theme.cushionColor ?? '#fde68a';
  const fabric2 = theme.secondaryFabric ?? theme.fabricColor;

  switch (prop.type) {
    case 'bed': {
      const fabricColor = owned('bed-sheets') ? '#bfdbfe' : theme.fabricColor;
      return (
        <BedProp
          wood={wood}
          fabricColor={fabricColor}
          fabric2={fabric2}
          sitting={sittingOnBed}
          onClick={(e) => onClick(e, 'cushion')}
        />
      );
    }
    case 'sofa':
      return (
        <group onClick={(e) => onClick(e, 'cushion')}>
          <SoftShadowDisc radius={0.55} />
          <RoundedBox args={[1.15, 0.28, 0.55]} radius={0.12} position={[0, 0.22, 0]} castShadow>
            <meshStandardMaterial color={theme.fabricColor} roughness={0.9} />
          </RoundedBox>
          <RoundedBox args={[1.15, 0.42, 0.16]} radius={0.08} position={[0, 0.42, -0.22]} castShadow>
            <meshStandardMaterial color={theme.fabricColor} roughness={0.9} />
          </RoundedBox>
          <RoundedBox args={[0.22, 0.32, 0.5]} radius={0.08} position={[-0.5, 0.38, 0]} castShadow>
            <meshStandardMaterial color={theme.fabricColor} roughness={0.88} />
          </RoundedBox>
          <RoundedBox args={[0.22, 0.32, 0.5]} radius={0.08} position={[0.5, 0.38, 0]} castShadow>
            <meshStandardMaterial color={theme.fabricColor} roughness={0.88} />
          </RoundedBox>
          <RoundedBox args={[0.28, 0.12, 0.22]} radius={0.05} position={[-0.22, 0.4, 0.05]} castShadow>
            <meshStandardMaterial color={cushion} roughness={0.95} />
          </RoundedBox>
          <RoundedBox args={[0.28, 0.12, 0.22]} radius={0.05} position={[0.22, 0.4, 0.05]} castShadow>
            <meshStandardMaterial color="#fff8f0" roughness={0.95} />
          </RoundedBox>
        </group>
      );
    case 'nightstand':
      return (
        <group onClick={(e) => onClick(e, 'wood-knock')}>
          <SoftShadowDisc radius={0.28} opacity={0.15} />
          <RoundedBox args={[0.42, 0.42, 0.38]} radius={0.08} position={[0, 0.24, 0]} castShadow>
            {woodLight}
          </RoundedBox>
          <group position={[0, 0.2, nightstandOpen ? 0.16 : 0.02]}>
            <RoundedBox args={[0.34, 0.12, 0.28]} radius={0.03} castShadow>
              <meshStandardMaterial color="#c4a484" roughness={0.82} />
            </RoundedBox>
            <RoundedBox args={[0.22, 0.04, 0.06]} radius={0.015} position={[0, 0, 0.16]} castShadow>
              <meshStandardMaterial color={theme.accentColor} />
            </RoundedBox>
            {nightstandOpen && (
              <mesh position={[0, 0.02, 0.02]}>
                <boxGeometry args={[0.1, 0.03, 0.08]} />
                <meshStandardMaterial color="#f9a8d4" />
              </mesh>
            )}
          </group>
        </group>
      );
    case 'rug':
      return (
        <group onClick={(e) => onClick(e, 'cushion')}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
            <circleGeometry args={[0.95, 40]} />
            <meshStandardMaterial color={theme.rugColor} roughness={0.98} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
            <ringGeometry args={[0.72, 0.88, 40]} />
            <meshStandardMaterial color="#fff8f0" roughness={0.98} transparent opacity={0.55} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.028, 0]}>
            <circleGeometry args={[0.28, 24]} />
            <meshStandardMaterial color={theme.accentColor} roughness={0.98} transparent opacity={0.45} />
          </mesh>
        </group>
      );
    case 'table':
      return (
        <group onClick={(e) => onClick(e, 'wood-knock')}>
          <SoftShadowDisc radius={0.42} />
          <mesh position={[0, 0.28, 0]} castShadow>
            <cylinderGeometry args={[0.4, 0.42, 0.08, 28]} />
            {woodLight}
          </mesh>
          {owned('table-cloth') && (
            <mesh position={[0, 0.33, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.36, 24]} />
              <meshStandardMaterial color="#fca5a5" transparent opacity={0.88} roughness={0.95} />
            </mesh>
          )}
          <mesh position={[0, 0.14, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.09, 0.26, 12]} />
            {wood}
          </mesh>
          <mesh position={[0, 0.02, 0]} castShadow>
            <cylinderGeometry args={[0.18, 0.2, 0.05, 16]} />
            {wood}
          </mesh>
        </group>
      );
    case 'chair': {
      const isPurchased = prop.id.startsWith('owned-');
      const fabricColor = isPurchased ? '#fbbf24' : theme.fabricColor;
      return (
        <group onClick={(e) => onClick(e, 'wood-bounce')}>
          <SoftShadowDisc radius={0.32} opacity={0.16} />
          <RoundedBox args={[0.48, 0.22, 0.46]} radius={0.1} position={[0, 0.28, 0]} castShadow>
            <meshStandardMaterial color={fabricColor} roughness={0.88} />
          </RoundedBox>
          <RoundedBox args={[0.46, 0.42, 0.12]} radius={0.08} position={[0, 0.52, -0.16]} castShadow>
            <meshStandardMaterial color={fabricColor} roughness={0.88} />
          </RoundedBox>
          {[0, 1, 2, 3].map((i) => (
            <mesh
              key={i}
              position={[(i < 2 ? -1 : 1) * 0.16, 0.12, (i % 2 === 0 ? -1 : 1) * 0.14]}
              castShadow
            >
              <cylinderGeometry args={[0.04, 0.04, 0.22, 8]} />
              {wood}
            </mesh>
          ))}
        </group>
      );
    }
    case 'cabinet':
      return (
        <group onClick={(e) => onClick(e, 'wood-knock')}>
          <SoftShadowDisc radius={0.35} />
          <RoundedBox args={[0.62, 0.95, 0.42]} radius={0.1} position={[0, 0.48, 0]} castShadow>
            {woodLight}
          </RoundedBox>
          <group position={[0, 0.32, cabinetOpen ? 0.18 : 0.02]}>
            <RoundedBox args={[0.5, 0.26, 0.28]} radius={0.04} castShadow>
              <meshStandardMaterial color={fabric2} roughness={0.85} />
            </RoundedBox>
            <mesh position={[0, 0, 0.16]}>
              <sphereGeometry args={[0.035, 10, 10]} />
              <meshStandardMaterial color="#fbbf24" metalness={0.35} roughness={0.4} />
            </mesh>
            {cabinetOpen && (
              <mesh position={[0.08, 0.02, 0]}>
                <boxGeometry args={[0.08, 0.1, 0.06]} />
                <meshStandardMaterial color="#86efac" />
              </mesh>
            )}
          </group>
          <RoundedBox args={[0.5, 0.28, 0.08]} radius={0.04} position={[0, 0.68, 0.2]} castShadow>
            <meshStandardMaterial color={theme.accentColor} roughness={0.85} />
          </RoundedBox>
          <mesh position={[0, 0.68, 0.26]}>
            <sphereGeometry args={[0.035, 10, 10]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.35} roughness={0.4} />
          </mesh>
        </group>
      );
    case 'teacup':
      return <TeacupProp onClick={(e) => onClick(e, 'steam')} />;
    case 'book':
      return <BookProp onClick={(e) => onClick(e, 'page-turn')} />;
    case 'vase':
      return <VaseProp accentColor={theme.accentColor} onClick={(e) => onClick(e, 'wood-knock')} />;
    case 'door':
      return (
        <group rotation={[0, doorAjar ? 0.55 : 0, 0]} onClick={(e) => onClick(e, 'door-creak', onDoorExit)}>
          <SoftShadowDisc radius={0.35} opacity={0.12} />
          <RoundedBox args={[0.58, 1.15, 0.12]} radius={0.1} position={[0, 0.58, 0]} castShadow>
            {wood}
          </RoundedBox>
          <RoundedBox args={[0.38, 0.55, 0.04]} radius={0.05} position={[0, 0.65, 0.08]}>
            <meshStandardMaterial color={theme.accentColor} roughness={0.85} />
          </RoundedBox>
          <mesh position={[0.18, 0.55, 0.1]}>
            <sphereGeometry args={[0.045, 12, 12]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.35} roughness={0.4} />
          </mesh>
        </group>
      );
    case 'doormat':
      return (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} receiveShadow>
          <boxGeometry args={[0.55, 0.38, 0.04]} />
          <meshStandardMaterial color="#a78b6d" roughness={0.98} />
        </mesh>
      );
    case 'shelf':
      return (
        <group onClick={(e) => onClick(e, 'page-turn')}>
          <RoundedBox args={[1.35, 0.1, 0.28]} radius={0.04} position={[0, 0, 0]} castShadow>
            {wood}
          </RoundedBox>
          <RoundedBox args={[1.35, 0.08, 0.26]} radius={0.03} position={[0, -0.35, 0]} castShadow>
            {wood}
          </RoundedBox>
          {[
            { x: -0.45, c: '#f9a8d4', h: 0.18 },
            { x: -0.28, c: '#86efac', h: 0.15 },
            { x: -0.12, c: '#93c5fd', h: 0.2 },
            { x: 0.05, c: '#fde68a', h: 0.14 },
            { x: 0.22, c: '#c4b5fd', h: 0.17 },
            { x: 0.4, c: '#fdba74', h: 0.16 },
          ].map((b) => (
            <mesh key={b.x} position={[b.x, 0.12, 0]} castShadow>
              <boxGeometry args={[0.1, b.h, 0.08]} />
              <meshStandardMaterial color={b.c} />
            </mesh>
          ))}
          <mesh position={[0.55, 0.12, 0.04]} castShadow>
            <sphereGeometry args={[0.08, 10, 10]} />
            <meshStandardMaterial color="#4ade80" />
          </mesh>
          {owned('wooden-toy') && (
            <mesh position={[-0.58, 0.14, 0.02]} onClick={(e) => onClick(e, 'cushion')} castShadow>
              <sphereGeometry args={[0.09, 10, 10]} />
              <meshStandardMaterial color="#a16207" roughness={0.9} />
            </mesh>
          )}
        </group>
      );
    case 'clock':
      return (
        <ClockProp
          trimColor={theme.trimColor}
          accentColor={theme.accentColor}
          onClick={(e) => onClick(e, 'clock-tick')}
        />
      );
    case 'painting':
      return (
        <group onClick={(e) => onClick(e, 'wood-knock')}>
          <RoundedBox args={[0.48, 0.38, 0.06]} radius={0.04} castShadow>
            {wood}
          </RoundedBox>
          <mesh position={[0, 0, 0.04]}>
            <planeGeometry args={[0.38, 0.28]} />
            <meshStandardMaterial
              color={owned('sun-painting') ? '#fde047' : theme.accentColor}
              roughness={0.85}
            />
          </mesh>
        </group>
      );
    case 'plant-floor':
    case 'plant':
      return (
        <PlantProp
          breeze={breeze}
          scale={prop.type === 'plant' ? 0.85 : 1}
          onClick={(e) => onClick(e, 'leaf-rustle')}
        />
      );
    case 'chest':
      return (
        <group onClick={(e) => onClick(e, 'wood-knock')}>
          <SoftShadowDisc radius={0.3} opacity={0.14} />
          <RoundedBox args={[0.52, 0.32, 0.4]} radius={0.08} position={[0, 0.2, 0]} castShadow>
            {wood}
          </RoundedBox>
          <mesh position={[0, 0.28, 0.22]}>
            <sphereGeometry args={[0.03, 8, 8]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.3} roughness={0.4} />
          </mesh>
        </group>
      );
    case 'storage-box':
      return (
        <group onClick={(e) => onClick(e, 'wood-knock')}>
          <SoftShadowDisc radius={0.25} opacity={0.12} />
          <RoundedBox args={[0.42, 0.28, 0.36]} radius={0.08} position={[0, 0.16, 0]} castShadow>
            <meshStandardMaterial color={theme.accentColor} roughness={0.88} />
          </RoundedBox>
        </group>
      );
    case 'basket':
      return (
        <group onClick={(e) => onClick(e, 'wood-knock')}>
          <SoftShadowDisc radius={0.22} opacity={0.12} />
          <mesh position={[0, 0.12, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.14, 0.2, 12]} />
            <meshStandardMaterial color="#d4a574" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.22, 0]}>
            <torusGeometry args={[0.14, 0.02, 6, 16]} />
            <meshStandardMaterial color="#b8956a" />
          </mesh>
        </group>
      );
    case 'cushion':
      return (
        <group onClick={(e) => onClick(e, 'cushion')}>
          <SoftShadowDisc radius={0.28} opacity={0.12} />
          <RoundedBox args={[0.42, 0.18, 0.42]} radius={0.1} position={[0, 0.12, 0]} castShadow>
            <meshStandardMaterial color={cushion} roughness={0.95} />
          </RoundedBox>
        </group>
      );
    case 'slippers':
      return (
        <group>
          <mesh position={[-0.1, 0.04, 0]} castShadow>
            <boxGeometry args={[0.14, 0.06, 0.22]} />
            <meshStandardMaterial color={theme.fabricColor} />
          </mesh>
          <mesh position={[0.12, 0.04, 0.02]} castShadow>
            <boxGeometry args={[0.14, 0.06, 0.22]} />
            <meshStandardMaterial color={theme.fabricColor} />
          </mesh>
        </group>
      );
    case 'heart-note':
      return (
        <mesh onClick={(e) => onClick(e, 'chime-soft')} castShadow>
          <boxGeometry args={[0.12, 0.12, 0.03]} />
          <meshStandardMaterial
            color={prop.id.includes('wind-chime') ? '#bae6fd' : '#fecdd3'}
            roughness={0.85}
          />
        </mesh>
      );
    case 'curtain':
      return null;
    case 'teddy': {
      const isPurchased = prop.id.startsWith('owned-');
      const radius = isPurchased ? 0.13 : 0.11;
      return (
        <group onClick={(e) => onClick(e, 'cushion')}>
          <mesh castShadow>
            <sphereGeometry args={[radius, 12, 12]} />
            <meshStandardMaterial color="#a16207" roughness={0.9} />
          </mesh>
          <mesh position={[0, radius * 0.85, radius * 0.15]} castShadow>
            <sphereGeometry args={[radius * 0.7, 10, 10]} />
            <meshStandardMaterial color="#a16207" roughness={0.9} />
          </mesh>
          <mesh position={[-radius * 0.55, radius * 1.15, 0]} castShadow>
            <sphereGeometry args={[radius * 0.28, 8, 8]} />
            <meshStandardMaterial color="#a16207" roughness={0.9} />
          </mesh>
          <mesh position={[radius * 0.55, radius * 1.15, 0]} castShadow>
            <sphereGeometry args={[radius * 0.28, 8, 8]} />
            <meshStandardMaterial color="#a16207" roughness={0.9} />
          </mesh>
        </group>
      );
    }
    case 'window':
      return null;
    default:
      return (
        <RoundedBox args={[0.35, 0.35, 0.35]} radius={0.08} castShadow onClick={(e) => onClick(e, 'wood-knock')}>
          {woodLight}
        </RoundedBox>
      );
  }
}

function BedProp({
  wood,
  fabricColor,
  fabric2,
  sitting,
  onClick,
}: {
  wood: ReactNode;
  fabricColor: string;
  fabric2: string;
  sitting: boolean;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const pillowRef = useRef<THREE.Group>(null);
  const blanketRef = useRef<THREE.Group>(null);
  const pulse = useRef(0);

  useFrame((_, delta) => {
    if (pulse.current > 0) pulse.current = Math.max(0, pulse.current - delta * 2.2);
    if (pillowRef.current) {
      const squish = pulse.current * 0.12;
      pillowRef.current.scale.set(1 + squish * 0.4, 1 - squish, 1 + squish * 0.2);
    }
    if (blanketRef.current) {
      blanketRef.current.rotation.z = Math.sin(pulse.current * 8) * 0.04 * pulse.current;
      blanketRef.current.position.y = 0.48 + (sitting ? -0.04 : 0);
    }
  });

  return (
    <group
      onClick={(e) => {
        pulse.current = 1;
        onClick(e);
      }}
    >
      <SoftShadowDisc radius={0.72} opacity={0.2} />
      <RoundedBox args={[1.45, 0.22, 0.95]} radius={0.1} position={[0, 0.14, 0]} castShadow>
        {wood}
      </RoundedBox>
      <RoundedBox args={[1.35, 0.28, 0.88]} radius={0.12} position={[0, 0.32, 0]} castShadow>
        <meshStandardMaterial color={fabricColor} roughness={0.92} />
      </RoundedBox>
      <group ref={pillowRef} position={[-0.48, 0.48, 0]}>
        <RoundedBox args={[0.38, 0.28, 0.78]} radius={0.1} castShadow>
          <meshStandardMaterial color="#fff8f0" roughness={0.95} />
        </RoundedBox>
      </group>
      <group ref={blanketRef} position={[0.15, 0.48, 0.05]}>
        <RoundedBox args={[0.95, 0.1, 0.72]} radius={0.06} castShadow>
          <meshStandardMaterial color={fabric2} roughness={0.95} />
        </RoundedBox>
      </group>
    </group>
  );
}

function PlantProp({
  breeze,
  scale,
  onClick,
}: {
  breeze: number;
  scale: number;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const leavesRef = useRef<THREE.Group>(null);
  const sparkle = useRef(0);
  useFrame(({ clock }) => {
    if (!leavesRef.current) return;
    const amp = 0.03 + breeze * 0.06 + sparkle.current * 0.08;
    leavesRef.current.rotation.z = Math.sin(clock.elapsedTime * (0.9 + breeze)) * amp;
    leavesRef.current.rotation.x = Math.cos(clock.elapsedTime * 0.7) * amp * 0.5;
    sparkle.current = Math.max(0, sparkle.current - 0.04);
  });
  return (
    <group
      scale={scale}
      onClick={(e) => {
        sparkle.current = 1;
        onClick(e);
      }}
    >
      <SoftShadowDisc radius={0.26} opacity={0.16} />
      <mesh position={[0, 0.11, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.13, 0.22, 14]} />
        <meshStandardMaterial color="#c4a484" roughness={0.88} />
      </mesh>
      <group ref={leavesRef} position={[0, 0.28, 0]}>
        <mesh position={[0, 0.16, 0]} castShadow>
          <sphereGeometry args={[0.2, 14, 14]} />
          <meshStandardMaterial color="#4ade80" roughness={0.82} />
        </mesh>
        <mesh position={[0.12, 0.24, 0.06]} castShadow>
          <sphereGeometry args={[0.12, 12, 12]} />
          <meshStandardMaterial color="#86efac" roughness={0.82} />
        </mesh>
        <mesh position={[-0.1, 0.22, -0.04]} castShadow>
          <sphereGeometry args={[0.11, 12, 12]} />
          <meshStandardMaterial color="#22c55e" roughness={0.82} />
        </mesh>
        <mesh position={[0.02, 0.32, -0.08]} castShadow>
          <sphereGeometry args={[0.09, 10, 10]} />
          <meshStandardMaterial color="#bbf7d0" roughness={0.85} />
        </mesh>
      </group>
        <mesh position={[0.15, 0.55, 0.1]}>
          <sphereGeometry args={[0.025, 6, 6]} />
          <meshBasicMaterial color="#fef9c3" transparent opacity={0.55} depthWrite={false} />
        </mesh>
    </group>
  );
}

function TeacupProp({ onClick }: { onClick: (e: ThreeEvent<MouseEvent>) => void }) {
  const steamRef = useRef<THREE.Mesh>(null);
  const burst = useRef(0);
  useFrame(({ clock }) => {
    if (!steamRef.current) return;
    const boost = 0.22 + burst.current * 0.45;
    steamRef.current.position.y = 0.14 + Math.sin(clock.elapsedTime * 2.2) * 0.02 + burst.current * 0.06;
    steamRef.current.scale.setScalar(0.9 + boost);
    const mat = steamRef.current.material as THREE.MeshBasicMaterial;
    mat.opacity = 0.2 + burst.current * 0.35;
    burst.current = Math.max(0, burst.current - 0.03);
  });
  return (
    <group
      onClick={(e) => {
        burst.current = 1;
        onClick(e);
      }}
    >
      <mesh castShadow>
        <cylinderGeometry args={[0.07, 0.055, 0.09, 12]} />
        <meshStandardMaterial color="#fff8f0" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.055, 0.055, 0.02, 12]} />
        <meshStandardMaterial color="#c4a484" roughness={0.7} />
      </mesh>
      <mesh ref={steamRef} position={[0, 0.14, 0]}>
        <sphereGeometry args={[0.04, 8, 8]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.25} depthWrite={false} />
      </mesh>
    </group>
  );
}

function BookProp({ onClick }: { onClick: (e: ThreeEvent<MouseEvent>) => void }) {
  const topRef = useRef<THREE.Mesh>(null);
  const open = useRef(0);
  useFrame((_, delta) => {
    if (!topRef.current) return;
    open.current = Math.max(0, open.current - delta * 1.4);
    topRef.current.rotation.z = open.current * 0.35;
    topRef.current.position.y = 0.11 + open.current * 0.04;
  });
  return (
    <group
      onClick={(e) => {
        open.current = 1;
        onClick(e);
      }}
    >
      <mesh castShadow position={[0, 0.03, 0]}>
        <boxGeometry args={[0.16, 0.05, 0.12]} />
        <meshStandardMaterial color="#f9a8d4" />
      </mesh>
      <mesh castShadow position={[0.02, 0.07, 0.01]}>
        <boxGeometry args={[0.14, 0.04, 0.1]} />
        <meshStandardMaterial color="#86efac" />
      </mesh>
      <mesh ref={topRef} castShadow position={[-0.01, 0.11, -0.01]}>
        <boxGeometry args={[0.15, 0.04, 0.11]} />
        <meshStandardMaterial color="#93c5fd" />
      </mesh>
    </group>
  );
}

function VaseProp({
  accentColor,
  onClick,
}: {
  accentColor: string;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const petalRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!petalRef.current) return;
    petalRef.current.rotation.y = Math.sin(clock.elapsedTime * 1.1) * 0.12;
  });
  return (
    <group onClick={onClick}>
      <mesh castShadow>
        <cylinderGeometry args={[0.055, 0.075, 0.14, 10]} />
        <meshStandardMaterial color={accentColor} roughness={0.65} />
      </mesh>
      <group ref={petalRef} position={[0, 0.12, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshStandardMaterial color="#f472b6" roughness={0.8} />
        </mesh>
        <mesh position={[0.04, 0.02, 0.02]} castShadow>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshStandardMaterial color="#fde68a" roughness={0.8} />
        </mesh>
        <mesh position={[-0.03, 0.03, -0.02]} castShadow>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshStandardMaterial color="#fda4af" roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
}

function ClockProp({
  trimColor,
  accentColor,
  onClick,
}: {
  trimColor: string;
  accentColor: string;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const handRef = useRef<THREE.Mesh>(null);
  const pendulumRef = useRef<THREE.Mesh>(null);
  const bounce = useRef(0);
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (handRef.current) {
      handRef.current.rotation.z = -clock.elapsedTime * 0.08;
    }
    if (pendulumRef.current) {
      pendulumRef.current.rotation.z = Math.sin(clock.elapsedTime * 1.6) * 0.22;
    }
    if (groupRef.current) {
      bounce.current = Math.max(0, bounce.current - 0.05);
      groupRef.current.scale.setScalar(1 + bounce.current * 0.08);
    }
  });

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        bounce.current = 1;
        onClick(e);
      }}
    >
      <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.17, 0.17, 0.06, 28]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0, 0.01]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.14, 0.14, 0.02, 28]} />
        <meshStandardMaterial color="#fffbeb" />
      </mesh>
      <mesh ref={handRef} position={[0, 0, 0.04]}>
        <boxGeometry args={[0.02, 0.1, 0.02]} />
        <meshStandardMaterial color={trimColor} />
      </mesh>
      <mesh position={[0, 0, 0.035]}>
        <sphereGeometry args={[0.025, 8, 8]} />
        <meshStandardMaterial color={accentColor} />
      </mesh>
      <mesh ref={pendulumRef} position={[0, -0.22, 0.02]}>
        <boxGeometry args={[0.025, 0.16, 0.02]} />
        <meshStandardMaterial color={trimColor} />
      </mesh>
      <mesh position={[0, -0.3, 0.02]}>
        <sphereGeometry args={[0.04, 10, 10]} />
        <meshStandardMaterial color={accentColor} metalness={0.2} roughness={0.5} />
      </mesh>
    </group>
  );
}
