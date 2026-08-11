/**
 * Cottage playfulness — prompts, ambient events, secrets, cozy moments.
 * Actor-aware so a future visitor Kawniee can share the same actions.
 */

import type { InteriorProp, InteriorPropType } from '../config/interiorSceneConfig';
import type { SproutEmotion } from '../models';

export type InteriorActorId = 'player' | `visitor:${string}`;

export type InteriorPlayActionId =
  | 'rest'
  | 'nap'
  | 'bounce'
  | 'look-outside'
  | 'open-curtains'
  | 'close-curtains'
  | 'water-plant'
  | 'touch-plant'
  | 'drink-tea'
  | 'sit'
  | 'read'
  | 'draw'
  | 'play-toy'
  | 'hide-peek'
  | 'light-lamp'
  | 'turn-off-lamp';

export interface InteriorPlayPrompt {
  actionId: InteriorPlayActionId;
  label: string;
  propId: string;
  propType: InteriorPropType;
  actorId: InteriorActorId;
}

export interface WindowSight {
  id: string;
  label: string;
  bubble?: string;
  emoji: string;
}

export const WINDOW_SIGHTS: WindowSight[] = [
  { id: 'bird', label: 'bird', emoji: '🐦', bubble: 'Look! A bird.' },
  { id: 'butterfly', label: 'butterfly', emoji: '🦋', bubble: 'A butterfly!' },
  { id: 'cloud', label: 'cloud', emoji: '☁️', bubble: 'The clouds are fluffy today.' },
  { id: 'rain', label: 'rain', emoji: '🌧️', bubble: "It's raining." },
  { id: 'leaf', label: 'leaf', emoji: '🍃', bubble: 'A leaf danced by.' },
  { id: 'friend', label: 'friend', emoji: '👋', bubble: 'Someone waved outside!' },
  { id: 'rainbow', label: 'rainbow', emoji: '🌈', bubble: 'A tiny rainbow!' },
];

export const DOODLE_EMOJIS = ['🌸', '🏠', '🦋', '🚲', '💛', '🌱', '⭐'];

export type HouseAmbientEventId =
  | 'bird-on-window'
  | 'butterfly-visit'
  | 'curtain-breeze'
  | 'lamp-flicker'
  | 'clock-chime'
  | 'extra-steam'
  | 'tiny-mouse'
  | 'leaf-drift'
  | 'sunbeam-shift'
  | 'soft-rain';

export const AMBIENT_EVENT_POOL: { id: HouseAmbientEventId; label: string; minGapMs: number }[] = [
  { id: 'bird-on-window', label: 'A bird landed on the sill.', minGapMs: 28000 },
  { id: 'butterfly-visit', label: 'A butterfly drifted through.', minGapMs: 32000 },
  { id: 'curtain-breeze', label: 'A soft breeze stirred the curtains.', minGapMs: 22000 },
  { id: 'lamp-flicker', label: 'The lamp flickered warmly.', minGapMs: 40000 },
  { id: 'clock-chime', label: 'The little clock chimed.', minGapMs: 45000 },
  { id: 'extra-steam', label: 'Extra steam curled from the cup.', minGapMs: 26000 },
  { id: 'tiny-mouse', label: 'A tiny mouse scampered along the wall.', minGapMs: 50000 },
  { id: 'leaf-drift', label: 'A leaf blew past the window.', minGapMs: 30000 },
  { id: 'sunbeam-shift', label: 'The sunbeam shifted on the floor.', minGapMs: 35000 },
  { id: 'soft-rain', label: 'Soft rain tapped outside.', minGapMs: 48000 },
];

export type CozyMomentKind = 'tea' | 'read' | 'water' | 'look' | 'sit' | 'lamp';

export const COZY_MOMENT_ROTATION: { kind: CozyMomentKind; label: string; actionId: InteriorPlayActionId }[] = [
  { kind: 'tea', label: 'Have tea', actionId: 'drink-tea' },
  { kind: 'read', label: 'Read with Pip', actionId: 'read' },
  { kind: 'water', label: 'Water the plant', actionId: 'water-plant' },
  { kind: 'look', label: 'Look outside', actionId: 'look-outside' },
  { kind: 'sit', label: 'Sit quietly', actionId: 'sit' },
  { kind: 'lamp', label: 'Turn on the lamp', actionId: 'light-lamp' },
];

export function cozyMomentForDate(dateKey: string): (typeof COZY_MOMENT_ROTATION)[number] {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) hash = (hash * 31 + dateKey.charCodeAt(i)) | 0;
  const idx = Math.abs(hash) % COZY_MOMENT_ROTATION.length;
  return COZY_MOMENT_ROTATION[idx];
}

const PROMPT_RADIUS: Partial<Record<InteriorPropType, number>> = {
  bed: 0.95,
  window: 1.1,
  curtain: 1.0,
  'plant-floor': 0.7,
  plant: 0.65,
  teacup: 0.7,
  chair: 0.7,
  book: 0.65,
  table: 0.85,
  lamp: 0.7,
  sofa: 0.9,
};

export function promptForProp(
  prop: InteriorProp,
  opts: {
    curtainsOpen: boolean;
    lampOn: boolean;
    actorId?: InteriorActorId;
  },
): InteriorPlayPrompt | null {
  const actorId = opts.actorId ?? 'player';
  switch (prop.type) {
    case 'bed':
      return { actionId: 'rest', label: 'Rest', propId: prop.id, propType: prop.type, actorId };
    case 'window':
      return { actionId: 'look-outside', label: 'Look outside', propId: prop.id, propType: prop.type, actorId };
    case 'curtain':
      return {
        actionId: opts.curtainsOpen ? 'close-curtains' : 'open-curtains',
        label: opts.curtainsOpen ? 'Close' : 'Open',
        propId: prop.id,
        propType: prop.type,
        actorId,
      };
    case 'plant-floor':
    case 'plant':
      return { actionId: 'water-plant', label: 'Water', propId: prop.id, propType: prop.type, actorId };
    case 'teacup':
      return { actionId: 'drink-tea', label: 'Drink', propId: prop.id, propType: prop.type, actorId };
    case 'chair':
    case 'sofa':
      return { actionId: 'sit', label: 'Sit', propId: prop.id, propType: prop.type, actorId };
    case 'book':
      return { actionId: 'read', label: 'Read', propId: prop.id, propType: prop.type, actorId };
    case 'table':
      return { actionId: 'draw', label: 'Draw', propId: prop.id, propType: prop.type, actorId };
    case 'lamp':
      return {
        actionId: opts.lampOn ? 'turn-off-lamp' : 'light-lamp',
        label: opts.lampOn ? 'Turn off' : 'Turn on',
        propId: prop.id,
        propType: prop.type,
        actorId,
      };
    default:
      return null;
  }
}

export function nearestPrompt(
  actorPos: { x: number; z: number },
  props: InteriorProp[],
  opts: { curtainsOpen: boolean; lampOn: boolean; actorId?: InteriorActorId },
): InteriorPlayPrompt | null {
  let best: InteriorPlayPrompt | null = null;
  let bestDist = Infinity;
  for (const prop of props) {
    const radius = PROMPT_RADIUS[prop.type];
    if (!radius) continue;
    // Skip wall-mounted plants that aren't floor plants for water prompt distance
    const dist = Math.hypot(actorPos.x - prop.x, actorPos.z - prop.z);
    if (dist > radius || dist >= bestDist) continue;
    const prompt = promptForProp(prop, opts);
    if (!prompt) continue;
    best = prompt;
    bestDist = dist;
  }
  return best;
}

export function emotionForAction(actionId: InteriorPlayActionId): SproutEmotion {
  switch (actionId) {
    case 'rest':
    case 'nap':
      return 'sleepy';
    case 'drink-tea':
    case 'sit':
      return 'calm';
    case 'look-outside':
    case 'water-plant':
      return 'happy';
    case 'bounce':
    case 'play-toy':
    case 'hide-peek':
      return 'excited';
    case 'read':
    case 'draw':
      return 'watchingButterfly';
    default:
      return 'happy';
  }
}

export function pickWindowSight(random = Math.random): WindowSight {
  return WINDOW_SIGHTS[Math.floor(random() * WINDOW_SIGHTS.length)]!;
}

export function pickAmbientEvent(
  lastById: Record<string, number>,
  now = Date.now(),
  random = Math.random,
): { id: HouseAmbientEventId; label: string } | null {
  const ready = AMBIENT_EVENT_POOL.filter((e) => now - (lastById[e.id] ?? 0) >= e.minGapMs);
  if (ready.length === 0) return null;
  const pick = ready[Math.floor(random() * ready.length)]!;
  return { id: pick.id, label: pick.label };
}

/** Secret counters — pure helpers for discoverable taps */
export function secretThreshold(kind: 'clock' | 'plant' | 'pillow' | 'window-rain' | 'lamp-moth' | 'book'): number {
  switch (kind) {
    case 'clock':
      return 3;
    case 'plant':
      return 4;
    case 'pillow':
      return 2;
    case 'window-rain':
      return 2;
    case 'lamp-moth':
      return 2;
    case 'book':
      return 3;
  }
}
