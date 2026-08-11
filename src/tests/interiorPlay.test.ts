import { describe, expect, it } from 'vitest';
import {
  cozyMomentForDate,
  nearestPrompt,
  pickAmbientEvent,
  promptForProp,
  secretThreshold,
} from '../services/interiorPlayService';
import type { InteriorProp } from '../config/interiorSceneConfig';

describe('interiorPlayService', () => {
  const bed: InteriorProp = { id: 'bed', type: 'bed', x: -1.7, y: 0, z: -1.3 };
  const plant: InteriorProp = { id: 'plant-l', type: 'plant-floor', x: -1.9, y: 0, z: 1.3 };

  it('builds contextual prompts for nearby props', () => {
    const prompt = nearestPrompt({ x: -1.7, z: -1.0 }, [bed, plant], {
      curtainsOpen: true,
      lampOn: false,
    });
    expect(prompt?.actionId).toBe('rest');
    expect(prompt?.label).toBe('Rest');
  });

  it('toggles lamp prompt label', () => {
    const lamp: InteriorProp = { id: 'lamp', type: 'lamp', x: 0, y: 0.5, z: 0 };
    expect(promptForProp(lamp, { curtainsOpen: true, lampOn: false })?.label).toBe('Turn on');
    expect(promptForProp(lamp, { curtainsOpen: true, lampOn: true })?.label).toBe('Turn off');
  });

  it('rotates cozy moments by date', () => {
    const a = cozyMomentForDate('2026-08-11');
    const b = cozyMomentForDate('2026-08-11');
    const c = cozyMomentForDate('2026-08-12');
    expect(a.kind).toBe(b.kind);
    expect(a.label).toBeTruthy();
    expect(c.kind).toBeTruthy();
  });

  it('respects ambient event cooldowns', () => {
    const now = 1_000_000;
    const last = { 'bird-on-window': now };
    const none = pickAmbientEvent(last, now, () => 0);
    // Other events may still be ready
    expect(none === null || none.id !== 'bird-on-window').toBe(true);
  });

  it('defines secret tap thresholds', () => {
    expect(secretThreshold('clock')).toBe(3);
    expect(secretThreshold('plant')).toBe(4);
  });
});
