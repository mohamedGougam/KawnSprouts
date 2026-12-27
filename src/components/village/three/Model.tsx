import { useMemo } from 'react';
import * as THREE from 'three';
import data from '../../../assets/models3d.json';

const MODELS = data as unknown as Record<string, Record<string, number[]>>;
const cache = new Map<string, THREE.BufferGeometry>();
export const hasModel = (name: string) => name in MODELS;

/* The same four-step shading as the HTML demo. */
export const toonSteps = new THREE.DataTexture(new Uint8Array([55, 100, 145, 190]), 4, 1, THREE.RedFormat);
toonSteps.needsUpdate = true;

/** `raw` keeps hex values untouched, as the demo's renderer did (the village canvas). */
function geometry(name: string, raw: boolean) {
  let g = cache.get(`${name}:${raw}`);
  if (g) return g;
  const pos: number[] = [];
  const col: number[] = [];
  for (const [hex, list] of Object.entries(MODELS[name] ?? {})) {
    const c = new THREE.Color().setHex(parseInt(hex, 16), raw ? THREE.LinearSRGBColorSpace : THREE.SRGBColorSpace);
    for (let i = 0; i < list.length; i += 3) {
      pos.push(list[i] / 1000, list[i + 1] / 1000, list[i + 2] / 1000);
      col.push(c.r, c.g, c.b);
    }
  }
  g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  g.computeBoundingBox();
  cache.set(`${name}:${raw}`, g);
  return g;
}

/** One game asset. `fit` shrinks or grows it to sit inside a [width, height, depth] box. */
export function Model({ name, fit, raw = false }: { name: string; fit?: [number, number, number]; raw?: boolean }) {
  const g = useMemo(() => geometry(name, raw), [name, raw]);
  let scale = 1;
  if (fit && g.boundingBox) {
    const size = g.boundingBox.getSize(new THREE.Vector3());
    scale = Math.min(fit[0] / size.x, fit[1] / size.y, fit[2] / size.z);
  }
  return (
    <mesh geometry={g} scale={scale} castShadow receiveShadow>
      <meshToonMaterial vertexColors gradientMap={toonSteps} />
    </mesh>
  );
}
