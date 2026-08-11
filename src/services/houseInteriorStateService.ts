import type { HouseInteriorRoomState } from '../models';

export const DEFAULT_INTERIOR_ROOM_STATE: HouseInteriorRoomState = {
  curtainsOpen: true,
  windowOpen: false,
  lampOn: false,
  nightstandOpen: false,
  cabinetOpen: false,
};

export function normalizeInteriorRoomState(
  state: Partial<HouseInteriorRoomState> | undefined,
  theme: 'day' | 'evening' | 'night' = 'day',
): HouseInteriorRoomState {
  const base = { ...DEFAULT_INTERIOR_ROOM_STATE };
  if (theme !== 'day') base.lampOn = true;
  if (!state) return base;
  return {
    curtainsOpen: state.curtainsOpen ?? base.curtainsOpen,
    windowOpen: state.windowOpen ?? base.windowOpen,
    lampOn: state.lampOn ?? base.lampOn,
    nightstandOpen: state.nightstandOpen ?? base.nightstandOpen,
    cabinetOpen: state.cabinetOpen ?? base.cabinetOpen,
  };
}

export function patchInteriorRoomState(
  current: Partial<HouseInteriorRoomState> | undefined,
  patch: Partial<HouseInteriorRoomState>,
  theme: 'day' | 'evening' | 'night' = 'day',
): HouseInteriorRoomState {
  return { ...normalizeInteriorRoomState(current, theme), ...patch };
}
