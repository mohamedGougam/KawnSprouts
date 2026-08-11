/**
 * World ambient / toy only — NO floating instruction Html.
 * Action menus and Cozy Moment live in InteriorHudOverlay (DOM).
 */

import { useEffect, useRef, useState } from 'react';
import { playHouseSound } from '../../../../services/houseAudioService';
import { pickAmbientEvent } from '../../../../services/interiorPlayService';
import type { SproutEmotion } from '../../../../models';

export interface InteriorPlayLayerProps {
  decorMode: boolean;
  onAmbientToast: (label: string | null) => void;
  onEmotion: (emotion: SproutEmotion) => void;
  onShowToyAction: (world: { x: number; y: number; z: number }) => void;
}

export function InteriorPlayLayer({
  decorMode,
  onAmbientToast,
  onEmotion,
  onShowToyAction,
}: InteriorPlayLayerProps) {
  const lastAmbient = useRef<Record<string, number>>({});

  useEffect(() => {
    if (decorMode) return;
    const id = window.setInterval(() => {
      const ev = pickAmbientEvent(lastAmbient.current);
      if (!ev) return;
      lastAmbient.current[ev.id] = Date.now();
      onAmbientToast(ev.label);
      if (ev.id === 'bird-on-window' || ev.id === 'butterfly-visit') playHouseSound('bird-outside', 0.06);
      if (ev.id === 'curtain-breeze' || ev.id === 'soft-rain' || ev.id === 'leaf-drift') {
        playHouseSound('wind-window', 0.05);
      }
      if (ev.id === 'clock-chime') playHouseSound('clock-tick', 0.08);
      if (ev.id === 'extra-steam') playHouseSound('steam', 0.06);
      if (ev.id === 'tiny-mouse') playHouseSound('mouse-scurry', 0.05);
      if (ev.id === 'lamp-flicker') playHouseSound('chime-soft', 0.04);
      window.setTimeout(() => onAmbientToast(null), 2800);
    }, 14000);
    return () => window.clearInterval(id);
  }, [decorMode, onAmbientToast]);

  if (decorMode) return null;

  return (
    <ToyBall
      onTap={(world) => {
        onEmotion('excited');
        onShowToyAction(world);
      }}
    />
  );
}

function ToyBall({ onTap }: { onTap: (world: { x: number; y: number; z: number }) => void }) {
  const [offset, setOffset] = useState({ x: -0.35, z: 1.05 });
  return (
    <mesh
      position={[offset.x, 0.1, offset.z]}
      castShadow
      renderOrder={80}
      onClick={(e) => {
        e.stopPropagation();
        playHouseSound('wood-bounce', 0.08);
        setOffset((o) => ({
          x: Math.max(-1.8, Math.min(1.6, o.x + (Math.random() - 0.5) * 0.12)),
          z: Math.max(-1.4, Math.min(1.5, o.z + (Math.random() - 0.5) * 0.12)),
        }));
        onTap({ x: offset.x, y: 0.4, z: offset.z });
      }}
    >
      <sphereGeometry args={[0.11, 14, 14]} />
      <meshStandardMaterial color="#f9a8d4" roughness={0.55} />
    </mesh>
  );
}

export { registerSecretTap, describePlayOutcome } from './interiorPlayHelpers';
