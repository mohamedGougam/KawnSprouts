import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { InteriorTheme } from '../../../../config/interiorSceneConfig';
import {
  DIORAMA_BASE_H,
  DIORAMA_FLOOR_D,
  DIORAMA_FLOOR_W,
  DIORAMA_WALL_H,
  DIORAMA_WALL_THICK,
} from './roomConstants';
import { playHouseSound } from '../../../../services/houseAudioService';

interface CozyDioramaShellProps {
  theme: InteriorTheme;
  themeTime: 'day' | 'evening' | 'night';
  lampOn: boolean;
  curtainsOpen: boolean;
  windowOpen: boolean;
  interactive?: boolean;
  onToggleCurtains?: () => void;
  onToggleWindow?: () => void;
}

function WoodFloor({ color }: { color: string }) {
  const map = useMemo(() => {
    const s = 512;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, s, s);
    const planks = 16;
    for (let i = 0; i < planks; i++) {
      const shade = 0.88 + (i % 4) * 0.04 + ((i * 7) % 3) * 0.015;
      const r = parseInt(color.slice(1, 3), 16);
      const g = parseInt(color.slice(3, 5), 16);
      const b = parseInt(color.slice(5, 7), 16);
      ctx.fillStyle = `rgb(${Math.min(255, r * shade)},${Math.min(255, g * shade)},${Math.min(255, b * shade)})`;
      ctx.fillRect((i * s) / planks + 1, 0, s / planks - 2, s);
      ctx.strokeStyle = 'rgba(80,50,30,0.1)';
      ctx.beginPath();
      ctx.moveTo((i * s) / planks, 0);
      ctx.lineTo((i * s) / planks, s);
      ctx.stroke();
      // Knots / grain flecks
      if (i % 3 === 0) {
        ctx.fillStyle = 'rgba(90,60,35,0.06)';
        ctx.beginPath();
        ctx.ellipse((i + 0.45) * (s / planks), 80 + (i % 5) * 70, 6, 14, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const grad = ctx.createRadialGradient(s / 2, s / 2, s * 0.2, s / 2, s / 2, s * 0.72);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(1, 'rgba(60,40,20,0.1)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1.8, 1.5);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [color]);

  return <meshStandardMaterial map={map} roughness={0.9} metalness={0.02} />;
}

function Wallpaper({ color }: { color: string }) {
  const map = useMemo(() => {
    const s = 256;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let y = 16; y < s; y += 32) {
      for (let x = 16; x < s; x += 32) {
        ctx.beginPath();
        ctx.arc(x + ((y / 32) % 2) * 16, y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [color]);

  return <meshStandardMaterial map={map} roughness={0.95} metalness={0} />;
}

function InteractiveCurtain({
  side,
  color,
  open,
  breeze,
  onToggle,
}: {
  side: 'left' | 'right';
  color: string;
  open: boolean;
  breeze: number;
  onToggle?: () => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const targetX = side === 'left' ? (open ? -0.48 : -0.16) : open ? 0.48 : 0.16;
  const currentX = useRef(targetX);

  useFrame(({ clock }, delta) => {
    if (!ref.current) return;
    currentX.current += (targetX - currentX.current) * Math.min(1, delta * 4.2);
    ref.current.position.x = currentX.current;
    const swayAmp = 0.018 + breeze * 0.05;
    ref.current.rotation.z =
      Math.sin(clock.elapsedTime * (0.55 + breeze * 0.9) + (side === 'left' ? 0 : 1.3)) * swayAmp;
  });

  return (
    <group
      ref={ref}
      position={[targetX, -0.05, 0.1]}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onToggle?.();
      }}
    >
      <mesh castShadow>
        <boxGeometry args={[0.22, 0.98, 0.045]} />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
      <mesh position={[side === 'left' ? 0.06 : -0.06, 0, 0.02]} castShadow>
        <boxGeometry args={[0.12, 0.96, 0.035]} />
        <meshStandardMaterial color={color} roughness={0.97} transparent opacity={0.92} />
      </mesh>
    </group>
  );
}

function SunDust({ active }: { active: boolean }) {
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!group.current || !active) return;
    group.current.children.forEach((child, i) => {
      const m = child as THREE.Mesh;
      m.position.y = 0.4 + ((Math.sin(clock.elapsedTime * 0.7 + i) + 1) * 0.35);
      m.position.x = -1.15 + (i % 4) * 0.22 + Math.sin(clock.elapsedTime * 0.4 + i) * 0.05;
    });
  });
  if (!active) return null;
  return (
    <group ref={group} raycast={() => null}>
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh
          key={i}
          position={[-1.1 + (i % 4) * 0.25, 0.5, -0.2 + Math.floor(i / 4) * 0.35]}
          renderOrder={260}
          raycast={() => null}
        >
          <sphereGeometry args={[0.018, 6, 6]} />
          <meshBasicMaterial
            color="#fde68a"
            transparent
            opacity={0.28}
            depthWrite={false}
            depthTest={false}
          />
        </mesh>
      ))}
    </group>
  );
}

function LeafDrifter({ active }: { active: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current || !active) return;
    const t = clock.elapsedTime * 0.35;
    ref.current.position.set(-1.4 + Math.sin(t) * 0.55, 0.7 + Math.sin(t * 1.7) * 0.12, -0.1 + Math.cos(t * 0.8) * 0.35);
    ref.current.rotation.z = t * 0.6;
    ref.current.visible = Math.sin(t * 0.5) > -0.2;
  });
  if (!active) return null;
  return (
    <mesh ref={ref} position={[-1.2, 0.7, 0]}>
      <sphereGeometry args={[0.04, 6, 6]} />
      <meshStandardMaterial color="#86efac" roughness={0.9} transparent opacity={0.75} />
    </mesh>
  );
}

/**
 * Cutaway dollhouse shell — walls + floor + suggested roof framing (no opaque ceiling slab).
 */
export function CozyDioramaShell({
  theme,
  themeTime,
  lampOn,
  curtainsOpen,
  windowOpen,
  interactive = true,
  onToggleCurtains,
  onToggleWindow,
}: CozyDioramaShellProps) {
  const shell = theme.shellColor ?? theme.roofColor;
  const inner = theme.shellInner ?? theme.wallColor;
  const curtainColor = theme.secondaryFabric ?? '#fef3c7';
  const breeze = (windowOpen ? 1 : 0) + (curtainsOpen ? 0.35 : 0);

  const glassEmissive =
    themeTime === 'night'
      ? curtainsOpen
        ? 0.08
        : 0.03
      : themeTime === 'evening'
        ? curtainsOpen
          ? 0.28
          : 0.12
        : curtainsOpen
          ? windowOpen
            ? 0.72
            : 0.55
          : 0.18;

  const glassColor = themeTime === 'night' ? '#1e3a5f' : '#c8e8f8';
  const beamOpacity =
    themeTime === 'night' || !curtainsOpen
      ? 0
      : themeTime === 'evening'
        ? windowOpen
          ? 0.12
          : 0.07
        : windowOpen
          ? 0.2
          : 0.12;

  const fw = DIORAMA_FLOOR_W;
  const fd = DIORAMA_FLOOR_D;
  const wh = DIORAMA_WALL_H * 0.94;
  const wt = DIORAMA_WALL_THICK;
  const halfW = fw / 2;
  const halfD = fd / 2;

  const toggleCurtains = () => {
    if (!interactive) return;
    playHouseSound(curtainsOpen ? 'cushion' : 'wind-window', 0.1);
    if (!curtainsOpen) playHouseSound('bird-outside', 0.05);
    onToggleCurtains?.();
  };

  const toggleWindow = () => {
    if (!interactive) return;
    playHouseSound('wind-window', 0.1);
    if (!windowOpen) playHouseSound('bird-outside', 0.06);
    onToggleWindow?.();
  };

  return (
    <group>
      <RoundedBox
        args={[fw + 0.55, DIORAMA_BASE_H, fd + 0.55]}
        radius={0.16}
        smoothness={4}
        position={[0, -DIORAMA_BASE_H / 2, 0.05]}
        receiveShadow
        castShadow
      >
        <meshStandardMaterial color={shell} roughness={0.72} metalness={0.05} />
      </RoundedBox>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <planeGeometry args={[fw - 0.08, fd - 0.08]} />
        <WoodFloor color={theme.floorColor} />
      </mesh>

      {/* Back wall */}
      <RoundedBox
        args={[fw + wt, wh, wt]}
        radius={0.08}
        smoothness={3}
        position={[0, wh / 2, -halfD]}
        receiveShadow
        castShadow
      >
        <Wallpaper color={inner} />
      </RoundedBox>

      {/* Left wall */}
      <RoundedBox
        args={[wt, wh, fd]}
        radius={0.08}
        smoothness={3}
        position={[-halfW, wh / 2, 0]}
        receiveShadow
        castShadow
      >
        <Wallpaper color={inner} />
      </RoundedBox>

      {/* Right cutaway wall */}
      <RoundedBox
        args={[wt, wh, fd * 0.62]}
        radius={0.08}
        smoothness={3}
        position={[halfW, wh / 2, -fd * 0.18]}
        receiveShadow
        castShadow
      >
        <Wallpaper color={inner} />
      </RoundedBox>

      {/* Thin upper trim — suggests roof edge without covering the room */}
      <RoundedBox args={[fw + 0.28, 0.1, 0.12]} radius={0.04} position={[0, wh + 0.02, -halfD]} castShadow>
        <meshStandardMaterial color={shell} roughness={0.7} />
      </RoundedBox>
      <RoundedBox args={[0.12, 0.1, fd + 0.1]} radius={0.04} position={[-halfW, wh + 0.02, 0]} castShadow>
        <meshStandardMaterial color={shell} roughness={0.7} />
      </RoundedBox>
      <RoundedBox
        args={[0.12, 0.1, fd * 0.62]}
        radius={0.04}
        position={[halfW, wh + 0.02, -fd * 0.18]}
        castShadow
      >
        <meshStandardMaterial color={shell} roughness={0.7} />
      </RoundedBox>

      {/* Single roof beam + narrow overhang (dollhouse framing) */}
      <RoundedBox
        args={[fw * 0.72, 0.08, 0.1]}
        radius={0.03}
        position={[0, wh + 0.14, -halfD + 0.35]}
        castShadow
      >
        <meshStandardMaterial color={theme.trimColor} roughness={0.78} />
      </RoundedBox>
      <RoundedBox
        args={[fw * 0.55, 0.06, 0.28]}
        radius={0.03}
        position={[0, wh + 0.18, -halfD + 0.12]}
        castShadow
      >
        <meshStandardMaterial color={shell} roughness={0.72} transparent opacity={0.88} />
      </RoundedBox>

      {/* Corner posts */}
      <RoundedBox
        args={[0.26, wh + 0.08, 0.26]}
        radius={0.07}
        position={[-halfW + 0.06, wh / 2, halfD - 0.1]}
        castShadow
      >
        <meshStandardMaterial color={shell} roughness={0.68} />
      </RoundedBox>
      <RoundedBox
        args={[0.5, 0.2, 0.26]}
        radius={0.07}
        position={[halfW - 0.15, 0.11, halfD - 0.15]}
        castShadow
      >
        <meshStandardMaterial color={theme.trimColor} roughness={0.75} />
      </RoundedBox>

      {/* Window + curtains (interactive) */}
      <group position={[-halfW + wt * 0.55, 1.2, -0.2]} rotation={[0, Math.PI / 2, 0]}>
        <RoundedBox args={[1.0, 0.9, 0.07]} radius={0.1} castShadow>
          <meshStandardMaterial color={theme.trimColor} roughness={0.7} />
        </RoundedBox>
        {/* Glass — tap to open/close window sash */}
        <mesh
          position={[0, 0, 0.04]}
          onClick={(e) => {
            e.stopPropagation();
            toggleWindow();
          }}
        >
          <planeGeometry args={[0.74, 0.64]} />
          <meshStandardMaterial
            color={glassColor}
            emissive={themeTime === 'night' ? '#93c5fd' : '#fde68a'}
            emissiveIntensity={glassEmissive}
            transparent
            opacity={themeTime === 'night' ? 0.82 : 0.9}
            roughness={0.25}
          />
        </mesh>
        {/* Open sash tilt */}
        <mesh position={[0, windowOpen ? 0.22 : 0.32, windowOpen ? 0.08 : 0.05]} rotation={[windowOpen ? -0.35 : 0, 0, 0]}>
          <boxGeometry args={[0.7, 0.06, 0.03]} />
          <meshStandardMaterial color={theme.trimColor} />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <boxGeometry args={[0.05, 0.64, 0.02]} />
          <meshStandardMaterial color={theme.trimColor} />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <boxGeometry args={[0.74, 0.05, 0.02]} />
          <meshStandardMaterial color={theme.trimColor} />
        </mesh>
        {/* Curtain rail */}
        <mesh position={[0, 0.48, 0.08]}>
          <cylinderGeometry args={[0.018, 0.018, 1.05, 8]} />
          <meshStandardMaterial color={theme.trimColor} metalness={0.2} roughness={0.5} />
        </mesh>
        <InteractiveCurtain
          side="left"
          color={curtainColor}
          open={curtainsOpen}
          breeze={breeze}
          onToggle={toggleCurtains}
        />
        <InteractiveCurtain
          side="right"
          color={curtainColor}
          open={curtainsOpen}
          breeze={breeze}
          onToggle={toggleCurtains}
        />
        {themeTime === 'night' && curtainsOpen && (
          <>
            <mesh position={[-0.18, 0.18, -0.02]}>
              <sphereGeometry args={[0.015, 6, 6]} />
              <meshBasicMaterial color="#fef9c3" />
            </mesh>
            <mesh position={[0.22, 0.08, -0.02]}>
              <sphereGeometry args={[0.012, 6, 6]} />
              <meshBasicMaterial color="#fef9c3" />
            </mesh>
          </>
        )}
      </group>

      {/* Sun beam — transparent overlay ABOVE characters; never raycasts / never depth-writes */}
      {beamOpacity > 0.01 && (
        <mesh
          position={[-0.95, 0.55, 0.1]}
          rotation={[0, 0.35, -0.42]}
          renderOrder={250}
          raycast={() => null}
        >
          <planeGeometry args={[1.5, 2.1]} />
          <meshBasicMaterial
            color="#fde68a"
            transparent
            opacity={Math.min(0.18, beamOpacity * (lampOn && !curtainsOpen ? 0.55 : 0.85))}
            side={THREE.DoubleSide}
            depthWrite={false}
            depthTest={false}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* Cozy warm fill when curtains closed + lamp on */}
      {!curtainsOpen && lampOn && (
        <pointLight position={[-0.5, 1.0, -0.8]} intensity={0.35} color="#fbbf24" distance={3.2} decay={2} />
      )}

      <group renderOrder={260} raycast={() => null}>
        <SunDust active={curtainsOpen && themeTime === 'day'} />
        <LeafDrifter active={windowOpen && curtainsOpen} />
      </group>
    </group>
  );
}
