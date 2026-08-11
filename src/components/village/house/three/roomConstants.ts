/** Compact cutaway diorama — driven by active cottage room config */
import { getActiveCottageRoom } from '../../../../config/cottageRoomConfig';

const room = getActiveCottageRoom();

export const DIORAMA_FLOOR_W = room.floorW;
export const DIORAMA_FLOOR_D = room.floorD;
export const DIORAMA_WALL_H = room.wallH;
export const DIORAMA_WALL_THICK = room.wallThick;
export const DIORAMA_BASE_H = room.baseH;

export const CAMERA_POS = room.cameraPos;
export const CAMERA_LOOK = room.cameraLook;

export const INTERIOR_CHARACTER_HEIGHT = 0.72;
export const INTERIOR_MARKER_DISTANCE = 13.4;
export const INTERIOR_MARKER_SCALE = 0.62;
export const INTERIOR_FLOOR_CLICK_RADIUS = Math.max(room.floorW, room.floorD) * 0.55;
export const INTERIOR_SHADOW_RADIUS = 0.16;

export const INTERIOR_DPR_MIN = 1.5;
export const INTERIOR_DPR_MAX = 2.5;
