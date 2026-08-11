import { useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { InteriorProp, InteriorPropType, InteriorTheme } from '../../../../config/interiorSceneConfig';
import { hasHouseOwnedItem } from '../../../../services/houseDecorService';
import { playHouseSound, type HouseSoundType } from '../../../../services/houseAudioService';

const SOUND_COOLDOWN_MS = 420;
let lastSoundAt = 0;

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
      <group
        ref={ref}
        position={[prop.x, prop.y, prop.z]}
        scale={s}
        onPointerDown={handlePointerDown}
      >
        <mesh visible={false} onClick={(e) => click(e, 'chime-soft', onLampToggle)}>
          <sphereGeometry args={[0.42, 10, 10]} />
        </mesh>
        {selected && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <ringGeometry args={[0.22, 0.32, 24]} />
            <meshBasicMaterial color="#34d399" transparent opacity={0.85} depthWrite={false} />
          </mesh>
        )}
        <mesh position={[0, 0.08, 0]} castShadow onClick={(e) => click(e, 'chime-soft', onLampToggle)}>
          <cylinderGeometry args={[0.16, 0.2, 0.22, 16]} />
          <meshStandardMaterial
            color="#fef3c7"
            emissive="#fbbf24"
            emissiveIntensity={lampOn ? (starGlow ? 1.15 : 0.75) : starGlow ? 0.4 : 0.18}
            roughness={0.85}
          />
        </mesh>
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
      <PropShape
        prop={prop}
        theme={theme}
        lampOn={lampOn}
        ownedItemIds={ownedItemIds}
        onClick={click}
        onDoorExit={onDoorExit}
      />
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

function PropShape({
  prop,
  theme,
  onClick,
  onDoorExit,
  ownedItemIds = [],
}: {
  prop: InteriorProp;
  theme: InteriorTheme;
  lampOn: boolean;
  ownedItemIds?: string[];
  onClick: (e: ThreeEvent<MouseEvent>, sound?: HouseSoundType, fn?: () => void) => void;
  onDoorExit?: () => void;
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
        <group onClick={(e) => onClick(e, 'cushion')}>
          <SoftShadowDisc radius={0.72} opacity={0.2} />
          <RoundedBox args={[1.45, 0.22, 0.95]} radius={0.1} position={[0, 0.14, 0]} castShadow>
            {wood}
          </RoundedBox>
          <RoundedBox args={[1.35, 0.28, 0.88]} radius={0.12} position={[0, 0.32, 0]} castShadow>
            <meshStandardMaterial color={fabricColor} roughness={0.92} />
          </RoundedBox>
          <RoundedBox args={[0.38, 0.28, 0.78]} radius={0.1} position={[-0.48, 0.48, 0]} castShadow>
            <meshStandardMaterial color="#fff8f0" roughness={0.95} />
          </RoundedBox>
          <RoundedBox args={[0.95, 0.1, 0.72]} radius={0.06} position={[0.15, 0.48, 0.05]} castShadow>
            <meshStandardMaterial color={fabric2} roughness={0.95} />
          </RoundedBox>
        </group>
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
          <RoundedBox args={[0.28, 0.06, 0.08]} radius={0.02} position={[0, 0.22, 0.2]} castShadow>
            <meshStandardMaterial color={theme.accentColor} />
          </RoundedBox>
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
          <RoundedBox args={[0.5, 0.28, 0.08]} radius={0.04} position={[0, 0.68, 0.2]} castShadow>
            <meshStandardMaterial color={theme.accentColor} roughness={0.85} />
          </RoundedBox>
          <RoundedBox args={[0.5, 0.28, 0.08]} radius={0.04} position={[0, 0.32, 0.2]} castShadow>
            <meshStandardMaterial color={fabric2} roughness={0.85} />
          </RoundedBox>
          <mesh position={[0, 0.68, 0.26]}>
            <sphereGeometry args={[0.035, 10, 10]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.35} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.32, 0.26]}>
            <sphereGeometry args={[0.035, 10, 10]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.35} roughness={0.4} />
          </mesh>
        </group>
      );
    case 'teacup':
      return (
        <group onClick={(e) => onClick(e, 'steam')}>
          <mesh castShadow>
            <cylinderGeometry args={[0.07, 0.055, 0.09, 12]} />
            <meshStandardMaterial color="#fff8f0" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.02, 12]} />
            <meshStandardMaterial color="#c4a484" roughness={0.7} />
          </mesh>
          {/* Soft steam hint */}
          <mesh position={[0, 0.14, 0]}>
            <sphereGeometry args={[0.04, 8, 8]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.25} depthWrite={false} />
          </mesh>
        </group>
      );
    case 'book':
      return (
        <group onClick={(e) => onClick(e, 'page-turn')}>
          <mesh castShadow position={[0, 0.03, 0]}>
            <boxGeometry args={[0.16, 0.05, 0.12]} />
            <meshStandardMaterial color="#f9a8d4" />
          </mesh>
          <mesh castShadow position={[0.02, 0.07, 0.01]}>
            <boxGeometry args={[0.14, 0.04, 0.1]} />
            <meshStandardMaterial color="#86efac" />
          </mesh>
          <mesh castShadow position={[-0.01, 0.11, -0.01]}>
            <boxGeometry args={[0.15, 0.04, 0.11]} />
            <meshStandardMaterial color="#93c5fd" />
          </mesh>
        </group>
      );
    case 'vase':
      return (
        <group onClick={(e) => onClick(e, 'wood-knock')}>
          <mesh castShadow>
            <cylinderGeometry args={[0.055, 0.075, 0.14, 10]} />
            <meshStandardMaterial color={theme.accentColor} roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.12, 0]} castShadow>
            <sphereGeometry args={[0.055, 8, 8]} />
            <meshStandardMaterial color="#f472b6" roughness={0.8} />
          </mesh>
          <mesh position={[0.04, 0.14, 0.02]} castShadow>
            <sphereGeometry args={[0.04, 8, 8]} />
            <meshStandardMaterial color="#fde68a" roughness={0.8} />
          </mesh>
        </group>
      );
    case 'door':
      return (
        <group onClick={(e) => onClick(e, 'door-creak', onDoorExit)}>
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
        <group onClick={(e) => onClick(e, 'leaf-rustle')}>
          <SoftShadowDisc radius={0.22} opacity={0.12} />
          <mesh position={[0, 0.12, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.12, 0.2, 12]} />
            <meshStandardMaterial color="#c4a484" />
          </mesh>
          <mesh position={[0, 0.35, 0]} castShadow>
            <sphereGeometry args={[0.18, 12, 12]} />
            <meshStandardMaterial color="#4ade80" roughness={0.85} />
          </mesh>
          <mesh position={[0.1, 0.42, 0.05]} castShadow>
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshStandardMaterial color="#86efac" roughness={0.85} />
          </mesh>
        </group>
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
      return (
        <mesh castShadow>
          <boxGeometry args={[0.09, 0.55, 0.04]} />
          <meshStandardMaterial color="#fff8f0" transparent opacity={0.88} roughness={0.95} />
        </mesh>
      );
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
  useFrame(({ clock }) => {
    if (handRef.current) {
      handRef.current.rotation.z = Math.sin(clock.elapsedTime * 2.2) * 0.35;
    }
  });
  return (
    <group onClick={onClick}>
      <mesh castShadow>
        <cylinderGeometry args={[0.16, 0.16, 0.06, 24]} />
        <meshStandardMaterial color="#fef3c7" />
      </mesh>
      <mesh ref={handRef} position={[0, 0, 0.04]}>
        <boxGeometry args={[0.02, 0.1, 0.02]} />
        <meshStandardMaterial color={trimColor} />
      </mesh>
      <mesh position={[0, 0, 0.035]}>
        <sphereGeometry args={[0.025, 8, 8]} />
        <meshStandardMaterial color={accentColor} />
      </mesh>
    </group>
  );
}
