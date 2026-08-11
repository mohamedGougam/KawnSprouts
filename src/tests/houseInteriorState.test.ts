import { describe, expect, it } from 'vitest';
import {
  DEFAULT_INTERIOR_ROOM_STATE,
  normalizeInteriorRoomState,
  patchInteriorRoomState,
} from '../services/houseInteriorStateService';

describe('houseInteriorStateService', () => {
  it('defaults to open curtains and lamp off in daytime', () => {
    const state = normalizeInteriorRoomState(undefined, 'day');
    expect(state.curtainsOpen).toBe(true);
    expect(state.windowOpen).toBe(false);
    expect(state.lampOn).toBe(false);
  });

  it('defaults lamp on for evening when unset', () => {
    const state = normalizeInteriorRoomState(undefined, 'evening');
    expect(state.lampOn).toBe(true);
  });

  it('preserves saved curtain and lamp toggles', () => {
    const saved = {
      ...DEFAULT_INTERIOR_ROOM_STATE,
      curtainsOpen: false,
      lampOn: true,
      windowOpen: true,
    };
    expect(normalizeInteriorRoomState(saved, 'day')).toMatchObject(saved);
  });

  it('patches without dropping other fields', () => {
    const next = patchInteriorRoomState(
      { curtainsOpen: true, windowOpen: false, lampOn: false, nightstandOpen: true, cabinetOpen: false },
      { curtainsOpen: false },
      'day',
    );
    expect(next.curtainsOpen).toBe(false);
    expect(next.nightstandOpen).toBe(true);
  });
});
