/** Where solid things stand in the 3D village, so nobody can walk into them. Sizes come from the models. */
import data from '../assets/models3d.json';
import { PLAYER_DEFAULT_POSITION, VILLAGE_GARDEN_CENTER, VILLAGE_HOUSES, VILLAGE_SHOP, WORLD_OBJECTS } from '../config/villageConfig';
import { LANDSCAPE_RUINS } from '../config/landscapeConfig';
import { DEPTH_TREES, SCATTER_PROPS } from '../config/worldPropsConfig';

const MODELS = data as unknown as Record<string, Record<string, number[]>>;
export const PIXELS_PER_UNIT = 50;
/** Buildings are drawn this far behind their map point, leaving the point free as the doorstep. */
export const BUILDING_SETBACK = 4.6 * PIXELS_PER_UNIT;
const BODY = 20; // half the character's width, in map pixels
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

export interface Obstacle { x: number; y: number; halfW: number; halfD: number }

/** Footprint of a model. `part` keeps only the middle of it, e.g. a tree's trunk. */
function footprint(name: string, x: number, y: number, scale = 1, part = 1): Obstacle[] {
  const model = MODELS[name];
  if (!model) return [];
  let w = 0;
  let d = 0;
  for (const list of Object.values(model)) {
    for (let i = 0; i < list.length; i += 3) {
      w = Math.max(w, Math.abs(list[i]));
      d = Math.max(d, Math.abs(list[i + 2]));
    }
  }
  const k = (scale * part * PIXELS_PER_UNIT) / 1000;
  return [{ x, y, halfW: w * k + BODY, halfD: d * k + BODY }];
}

/** Small props, leaving out any that would sit on the spot where the player starts. */
export const PROPS = SCATTER_PROPS.filter((s) => Math.hypot(s.position.x - PLAYER_DEFAULT_POSITION.x, s.position.y - PLAYER_DEFAULT_POSITION.y) > 80);

let cache: Obstacle[] | null = null;

export function getObstacles(): Obstacle[] {
  if (cache) return cache;
  const ruins = ['ruined_house', 'old_windmill', 'broken_wall'];
  cache = [
    ...VILLAGE_HOUSES.flatMap((h) => footprint(`village/${slug(h.label)}`, h.position.x, h.position.y - BUILDING_SETBACK, 1.3)),
    ...footprint('village/sprout_sparkle', VILLAGE_SHOP.position.x, VILLAGE_SHOP.position.y - BUILDING_SETBACK, 1.4),
    ...footprint('village/garden_center', VILLAGE_GARDEN_CENTER.position.x, VILLAGE_GARDEN_CENTER.position.y - BUILDING_SETBACK, 1.4),
    ...DEPTH_TREES.flatMap((t) => footprint('village/pine_tree', t.position.x, t.position.y, t.scale ?? 1, 0.7)),
    ...LANDSCAPE_RUINS.flatMap((r, i) => footprint(`village/${ruins[i % 3]}`, r.position.x, r.position.y, 1.3)),
    // the bridge is for walking on; tree crowns are overhead
    ...WORLD_OBJECTS.filter((o) => !/bridge/i.test(o.name)).flatMap((o) =>
      footprint(`world_objects/${slug(o.name)}`, o.position.x, o.position.y, 1, /tree|oak|cherry|acacia/i.test(o.name) ? 0.45 : 1)),
    ...PROPS.filter((s) => !/flower|leaf/.test(s.type)).flatMap((s) => {
      const name = [s.type, slug(s.type)].map((t) => `secrets_and_scenery/${t}`).find((n) => n in MODELS) ?? 'secrets_and_scenery/bush';
      return footprint(name, s.position.x, s.position.y, 0.8);
    }),
  ];
  return cache;
}
