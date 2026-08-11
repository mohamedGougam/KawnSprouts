import { playHouseSound } from '../../../../services/houseAudioService';
import { pickWindowSight, secretThreshold, type InteriorPlayActionId } from '../../../../services/interiorPlayService';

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
): { speech?: string; sound?: Parameters<typeof playHouseSound>[0] } {
  switch (actionId) {
    case 'rest':
      return { speech: 'mmm…', sound: 'cushion' };
    case 'nap':
      return { speech: 'zZz', sound: 'cushion' };
    case 'bounce':
      return { speech: 'Boing!', sound: 'wood-bounce' };
    case 'look-outside': {
      const sight = pickWindowSight();
      return { speech: sight.bubble ?? sight.emoji, sound: 'wind-window' };
    }
    case 'water-plant':
      return { speech: 'Happy plant!', sound: 'leaf-rustle' };
    case 'drink-tea':
      return { speech: Math.random() > 0.5 ? 'Warm.' : 'Nice.', sound: 'steam' };
    case 'sit':
      return { speech: 'Ahh.', sound: 'cushion' };
    case 'read':
      return { speech: extras?.sightEmoji ?? '⭐', sound: 'page-turn' };
    case 'draw':
      return { speech: extras?.doodle ?? '🌸', sound: 'page-turn' };
    case 'hide-peek':
      return { speech: 'Peek!', sound: 'cushion' };
    case 'open-curtains':
    case 'close-curtains':
      return { sound: 'cushion' };
    case 'light-lamp':
    case 'turn-off-lamp':
      return { sound: 'chime-soft' };
    case 'play-toy':
      return { speech: 'Yay!', sound: 'wood-bounce' };
    default:
      return {};
  }
}
