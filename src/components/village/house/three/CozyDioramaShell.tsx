import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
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

interface CozyDioramaShellProps {
  theme: InteriorTheme;
  themeTime: 'day' | 'evening' | 'night';
  lampOn: boolean;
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
    const planks = 14;
    for (let i = 0; i < planks; i++) {
      const shade = 0.9 + (i % 3) * 0.05;
      const r = parseInt(color.slice(1, 3), 16);
      const g = parseInt(color.slice(3, 5), 16);
      const b = parseInt(color.slice(5, 7), 16);
      ctx.fillStyle = `rgb(${Math.min(255, r * shade)},${Math.min(255, g * shade)},${Math.min(255, b * shade)})`;
      ctx.fillRect((i * s) / planks + 1, 0, s / planks - 2, s);
      ctx.strokeStyle = 'rgba(80,50,30,0.08)';
      ctx.beginPath();
      ctx.moveTo((i * s) / planks, 0);
      ctx.lineTo((i * s) / planks, s);
      ctx.stroke();
    }
    // Soft vignette for depth
    const grad = ctx.createRadialGradient(s / 2, s / 2, s * 0.2, s / 2, s / 2, s * 0.7);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(1, 'rgba(60,40,20,0.12)');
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
    // Soft polka / dots for toy-room feel
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (let y = 16; y < s; y += 32) {
      for (let x = 16; x < s; x += 32) {
        ctx.beginPath();
        ctx.arc(x + ((y / 32) % 2) * 16, y, 3.5, 0, Math.PI * 2);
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

function SwayCurtain({
  position,
  color,
  phase,
}: {
  position: [number, number, number];
  color: string;
  phase: number;
}) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.z = Math.sin(clock.elapsedTime * 0.7 + phase) * 0.04;
  });
  return (
    <mesh ref={ref} position={position} castShadow>
      <boxGeometry args={[0.1, 0.95, 0.04]} />
      <meshStandardMaterial color={color} roughness={0.95} />
    </mesh>
  );
}

/**
 * Cutaway miniature room shell — thick rounded walls, base platform, open front.
 * Reads as a self-contained toy diorama (original geometry).
 */
export function CozyDioramaShell({ theme, themeTime, lampOn }: CozyDioramaShellProps) {
  const shell = theme.shellColor ?? theme.roofColor;
  const inner = theme.shellInner ?? theme.wallColor;
  const sunIntensity =
    themeTime === 'night' ? 0.12 : themeTime === 'evening' ? 0.32 : lampOn ? 0.45 : 0.62;
  const fw = DIORAMA_FLOOR_W;
  const fd = DIORAMA_FLOOR_D;
  const wh = DIORAMA_WALL_H;
  const wt = DIORAMA_WALL_THICK;
  const halfW = fw / 2;
  const halfD = fd / 2;

  return (
    <group>
      {/* Outer base platform — toy-box footing */}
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

      {/* Inner floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <planeGeometry args={[fw - 0.08, fd - 0.08]} />
        <WoodFloor color={theme.floorColor} />
      </mesh>

      {/* Floor border lip */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]}>
        <ringGeometry args={[Math.min(halfW, halfD) - 0.15, Math.min(halfW, halfD) + 0.02, 48]} />
        <meshStandardMaterial color={theme.trimColor} roughness={0.8} transparent opacity={0.35} />
      </mesh>

      {/* Back wall — thick with rounded top rail */}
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
      <RoundedBox
        args={[fw + 0.35, 0.18, wt + 0.12]}
        radius={0.06}
        position={[0, wh + 0.02, -halfD]}
        castShadow
      >
        <meshStandardMaterial color={shell} roughness={0.7} />
      </RoundedBox>

      {/* Left wall — full depth */}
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
      <RoundedBox
        args={[wt + 0.12, 0.18, fd + 0.2]}
        radius={0.06}
        position={[-halfW, wh + 0.02, 0]}
        castShadow
      >
        <meshStandardMaterial color={shell} roughness={0.7} />
      </RoundedBox>

      {/* Right wall — shorter cutaway so the open front reads clearly */}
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
      <RoundedBox
        args={[wt + 0.12, 0.18, fd * 0.62 + 0.1]}
        radius={0.06}
        position={[halfW, wh + 0.02, -fd * 0.18]}
        castShadow
      >
        <meshStandardMaterial color={shell} roughness={0.7} />
      </RoundedBox>

      {/* Front-left corner post */}
      <RoundedBox
        args={[0.28, wh + 0.1, 0.28]}
        radius={0.08}
        position={[-halfW + 0.06, wh / 2, halfD - 0.1]}
        castShadow
      >
        <meshStandardMaterial color={shell} roughness={0.68} />
      </RoundedBox>

      {/* Front-right low sill (open entrance lip) */}
      <RoundedBox
        args={[0.55, 0.22, 0.28]}
        radius={0.08}
        position={[halfW - 0.15, 0.12, halfD - 0.15]}
        castShadow
      >
        <meshStandardMaterial color={theme.trimColor} roughness={0.75} />
      </RoundedBox>

      {/* Soft roof canopy strip (not a full dome — keeps room readable) */}
      <RoundedBox
        args={[fw * 0.92, 0.14, fd * 0.55]}
        radius={0.06}
        position={[0, wh + 0.22, -fd * 0.22]}
        castShadow
      >
        <meshStandardMaterial color={shell} roughness={0.75} transparent opacity={0.92} />
      </RoundedBox>

      {/* Built-in window on left wall */}
      <group position={[-halfW + wt * 0.55, 1.25, -0.15]} rotation={[0, Math.PI / 2, 0]}>
        <RoundedBox args={[0.95, 0.85, 0.06]} radius={0.1} castShadow>
          <meshStandardMaterial color={theme.trimColor} roughness={0.7} />
        </RoundedBox>
        <mesh position={[0, 0, 0.04]}>
          <planeGeometry args={[0.72, 0.62]} />
          <meshStandardMaterial
            color="#c8e8f8"
            emissive="#fde68a"
            emissiveIntensity={sunIntensity}
            transparent
            opacity={0.88}
            roughness={0.3}
          />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <boxGeometry args={[0.05, 0.62, 0.02]} />
          <meshStandardMaterial color={theme.trimColor} />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <boxGeometry args={[0.72, 0.05, 0.02]} />
          <meshStandardMaterial color={theme.trimColor} />
        </mesh>
        <SwayCurtain position={[-0.42, -0.05, 0.08]} color={theme.secondaryFabric ?? '#fef3c7'} phase={0} />
        <SwayCurtain position={[0.42, -0.05, 0.08]} color={theme.secondaryFabric ?? '#fef3c7'} phase={1.2} />
      </group>

      {/* Warm sun beam */}
      {themeTime !== 'night' && (
        <mesh position={[-0.85, 0.55, 0.15]} rotation={[0, 0.35, -0.4]}>
          <planeGeometry args={[1.6, 2.0]} />
          <meshBasicMaterial color="#fde68a" transparent opacity={0.14} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}
