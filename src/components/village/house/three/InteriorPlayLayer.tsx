import { useEffect, useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import type { InteriorProp } from '../../../../config/interiorSceneConfig';
import type { SproutEmotion } from '../../../../models';
import { playHouseSound } from '../../../../services/houseAudioService';
import {
  cozyMomentForDate,
  emotionForAction,
  nearestPrompt,
  pickAmbientEvent,
  pickWindowSight,
  secretThreshold,
  type InteriorPlayActionId,
  type InteriorPlayPrompt,
} from '../../../../services/interiorPlayService';

export interface InteriorPlayLayerProps {
  props: InteriorProp[];
  playerPos: { x: number; z: number };
  moving: boolean;
  curtainsOpen: boolean;
  windowOpen: boolean;
  lampOn: boolean;
  theme: 'day' | 'evening' | 'night';
  decorMode: boolean;
  cozyMomentDoneToday: boolean;
  cozyMomentDateKey: string;
  onCozyMomentComplete?: () => void;
  onRequestAction: (actionId: InteriorPlayActionId, propId: string, onDone?: () => void) => void;
  onEmotion: (emotion: SproutEmotion) => void;
  onBubble: (text: string) => void;
  forcedPrompt?: InteriorPlayPrompt | null;
}

/**
 * Contextual prompts, ambient house life, and secret tap counters.
 * Actor-agnostic: prompts carry actorId for future visitors.
 */
export function InteriorPlayLayer({
  props,
  playerPos,
  moving,
  curtainsOpen,
  lampOn,
  decorMode,
  cozyMomentDoneToday,
  cozyMomentDateKey,
  onCozyMomentComplete,
  onRequestAction,
  onEmotion,
  onBubble,
  forcedPrompt = null,
}: InteriorPlayLayerProps) {
  const nearby = useMemo(
    () =>
      decorMode || moving
        ? null
        : nearestPrompt(playerPos, props, { curtainsOpen, lampOn, actorId: 'player' }),
    [playerPos, props, curtainsOpen, lampOn, decorMode, moving],
  );
  const prompt = forcedPrompt ?? nearby;
  const lastAmbient = useRef<Record<string, number>>({});
  const [ambientLabel, setAmbientLabel] = useState<string | null>(null);
  const moment = useMemo(() => cozyMomentForDate(cozyMomentDateKey), [cozyMomentDateKey]);

  useEffect(() => {
    if (decorMode) return;
    const id = window.setInterval(() => {
      const ev = pickAmbientEvent(lastAmbient.current);
      if (!ev) return;
      lastAmbient.current[ev.id] = Date.now();
      setAmbientLabel(ev.label);
      if (ev.id === 'bird-on-window' || ev.id === 'butterfly-visit') playHouseSound('bird-outside', 0.06);
      if (ev.id === 'curtain-breeze' || ev.id === 'soft-rain' || ev.id === 'leaf-drift') {
        playHouseSound('wind-window', 0.05);
      }
      if (ev.id === 'clock-chime') playHouseSound('clock-tick', 0.08);
      if (ev.id === 'extra-steam') playHouseSound('steam', 0.06);
      if (ev.id === 'tiny-mouse') playHouseSound('mouse-scurry', 0.05);
      if (ev.id === 'lamp-flicker') playHouseSound('chime-soft', 0.04);
      window.setTimeout(() => setAmbientLabel(null), 2800);
    }, 12000);
    return () => window.clearInterval(id);
  }, [decorMode]);

  const runPrompt = () => {
    if (!prompt) return;
    const action = prompt.actionId;
    onEmotion(emotionForAction(action));
    onRequestAction(action, prompt.propId, () => {
      if (!cozyMomentDoneToday && moment.actionId === action) {
        onCozyMomentComplete?.();
        onBubble('Cozy moment ✨');
      }
    });
  };

  /** Call from parent when a prop is tapped — returns true if secret fired */
  // secrets handled via exported helper used in parent

  if (decorMode) return null;

  return (
    <group>
      {prompt && (
        <Html
          position={[
            props.find((p) => p.id === prompt.propId)?.x ?? playerPos.x,
            1.05,
            props.find((p) => p.id === prompt.propId)?.z ?? playerPos.z,
          ]}
          center
          style={{ pointerEvents: 'auto' }}
          zIndexRange={[80, 70]}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              runPrompt();
            }}
            className="rounded-full border-0 bg-white/95 px-2.5 py-1 text-[10px] font-bold text-stone-700 shadow-md ring-1 ring-stone-200"
          >
            {prompt.label}
          </button>
        </Html>
      )}

      {ambientLabel && (
        <Html position={[0, 2.1, 0]} center style={{ pointerEvents: 'none' }} zIndexRange={[90, 80]}>
          <span className="rounded-full bg-amber-50/95 px-3 py-1 text-[10px] font-medium text-amber-900 shadow">
            {ambientLabel}
          </span>
        </Html>
      )}

      {!cozyMomentDoneToday && (
        <Html position={[0, 2.35, 0]} center style={{ pointerEvents: 'none' }} zIndexRange={[90, 80]}>
          <span className="rounded-full bg-mint-50/90 px-2 py-0.5 text-[9px] font-semibold text-mint-700 shadow-sm">
            Today: {moment.label}
          </span>
        </Html>
      )}

      {/* Tiny toy ball — not furniture, no nav block */}
      <ToyBall
        onPlay={() => {
          onEmotion('excited');
          onRequestAction('play-toy', 'toy-ball');
          onBubble('Boing!');
        }}
      />
    </group>
  );
}

function ToyBall({ onPlay }: { onPlay: () => void }) {
  const [offset, setOffset] = useState({ x: -0.35, z: 1.05 });
  return (
    <mesh
      position={[offset.x, 0.1, offset.z]}
      castShadow
      renderOrder={80}
      onClick={(e) => {
        e.stopPropagation();
        playHouseSound('wood-bounce', 0.1);
        setOffset((o) => ({
          x: Math.max(-1.8, Math.min(1.6, o.x + (Math.random() - 0.5) * 0.35)),
          z: Math.max(-1.4, Math.min(1.5, o.z + (Math.random() - 0.5) * 0.35)),
        }));
        onPlay();
      }}
    >
      <sphereGeometry args={[0.11, 14, 14]} />
      <meshStandardMaterial color="#f9a8d4" roughness={0.55} />
    </mesh>
  );
}

export function registerSecretTap(
  key: string,
  kind: 'clock' | 'plant' | 'pillow' | 'window-rain' | 'lamp-moth' | 'book',
  counts: Record<string, number>,
): { fired: boolean; message?: string } {
  counts[key] = (counts[key] ?? 0) + 1;
  if (counts[key] < secretThreshold(kind)) return { fired: false };
  counts[key] = 0;
  switch (kind) {
    case 'clock':
      playHouseSound('chime-soft', 0.12);
      return { fired: true, message: 'Tick-tock… surprise chime!' };
    case 'plant':
      playHouseSound('leaf-rustle', 0.1);
      return { fired: true, message: 'A tiny bug peeked out 🐛' };
    case 'pillow':
      playHouseSound('cushion', 0.1);
      return { fired: true, message: 'A soft feather floated up 🪶' };
    case 'window-rain':
      playHouseSound('wind-window', 0.08);
      return { fired: true, message: 'Pip drew a tiny heart on the glass ❤️' };
    case 'lamp-moth':
      playHouseSound('chime-soft', 0.06);
      return { fired: true, message: 'A moth circled the lamp ✨' };
    case 'book':
      playHouseSound('page-turn', 0.1);
      return { fired: true, message: 'A bookmark slipped out 📑' };
  }
}

export function describePlayOutcome(
  actionId: InteriorPlayActionId,
  extras?: { sightEmoji?: string; doodle?: string },
): { bubble?: string; sound?: Parameters<typeof playHouseSound>[0] } {
  switch (actionId) {
    case 'rest':
      return { bubble: 'mmm…', sound: 'cushion' };
    case 'nap':
      return { bubble: 'zZz', sound: 'cushion' };
    case 'bounce':
      return { bubble: 'Boing!', sound: 'wood-bounce' };
    case 'look-outside': {
      const sight = pickWindowSight();
      return { bubble: sight.bubble ?? sight.emoji, sound: 'wind-window' };
    }
    case 'water-plant':
      return { bubble: 'Fresh!', sound: 'leaf-rustle' };
    case 'drink-tea':
      return { bubble: Math.random() > 0.5 ? 'Warm.' : 'Nice.', sound: 'steam' };
    case 'sit':
      return { bubble: 'Ahh.', sound: 'cushion' };
    case 'read':
      return { bubble: extras?.sightEmoji ?? '⭐', sound: 'page-turn' };
    case 'draw':
      return { bubble: extras?.doodle ?? '🌸', sound: 'page-turn' };
    case 'hide-peek':
      return { bubble: 'Peek!', sound: 'cushion' };
    case 'open-curtains':
    case 'close-curtains':
      return { sound: 'cushion' };
    case 'light-lamp':
    case 'turn-off-lamp':
      return { sound: 'chime-soft' };
    case 'play-toy':
      return { bubble: 'Yay!', sound: 'wood-bounce' };
    default:
      return {};
  }
}
