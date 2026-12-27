import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Model, toonSteps } from './Model';

/* The character and its animation, copied from the HTML demo's `sprout` and `step`. */
const COLORS: Record<string, number> = { mint: 0x7fd8b0, peach: 0xfdba74, lavender: 0xc4b5fd, sky: 0x7dd3fc, sunny: 0xfde047 };
export const GROWTH: Record<string, number> = { tinySeedling: 0.8, littleSprout: 0.9, bloomingSprout: 1, gardenFriend: 1.1, treehouseGuardian: 1.2 };

export function Kawniee({ color, hat, riding = false, raw = false }: { color: string; hat?: string | null; riding?: boolean; raw?: boolean }) {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const leaves = useRef<THREE.Group>(null);
  const limbs = useRef<(THREE.Group | null)[]>([]);
  const motion = useRef({ last: null as THREE.Vector3 | null, now: new THREE.Vector3(), moving: 0, angle: 0, phase: Math.random() * 6 });

  useFrame(({ clock }, dt) => {
    const m = motion.current;
    if (!root.current || !body.current) return;
    root.current.getWorldPosition(m.now);
    if (!m.last) m.last = m.now.clone();
    const dx = m.now.x - m.last.x;
    const dz = m.now.z - m.last.z;
    m.last.copy(m.now);
    if (Math.hypot(dx, dz) > 0.2 * dt) {
      m.moving = 0.12; // short hold, so a skipped step does not flicker
      m.angle = Math.atan2(dx, dz);
    } else m.moving -= dt;
    const walking = m.moving > 0 && !riding;
    const turn = m.angle - root.current.rotation.y;
    root.current.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.pow(0.8, dt * 60));
    const t = clock.elapsedTime;
    body.current.position.y = walking ? Math.abs(Math.sin(t * 10)) * 0.14 : Math.sin(t * 3 + m.phase) * 0.025;
    if (leaves.current) leaves.current.rotation.z = Math.sin(t * 2 + m.phase) * 0.14;
    const swing = walking ? Math.sin(t * 10) * 0.6 : 0;
    [-swing, swing, swing, -swing].forEach((angle, i) => { const limb = limbs.current[i]; if (limb) limb.rotation.x = angle; });
  });

  const main = COLORS[color] ?? COLORS.mint;
  const dark = new THREE.Color(main).multiplyScalar(0.72).getHex();
  const paint = (hex: number) => new THREE.Color().setHex(hex, raw ? THREE.LinearSRGBColorSpace : THREE.SRGBColorSpace);
  const mat = (hex: number) => <meshToonMaterial color={paint(hex)} gradientMap={toonSteps} />;
  const box = (size: [number, number, number], hex: number, position: [number, number, number]) => (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      {mat(hex)}
    </mesh>
  );

  return (
    <group ref={root} scale={0.85}>
      <group ref={body}>
        {box([0.74, 0.62, 0.44], main, [0, 0.81, 0])}
        {box([0.3, 0.3, 0.04], 0xfff3d6, [0, 0.8, 0.23])}
        {box([0.8, 0.72, 0.72], main, [0, 1.48, 0])}
        <mesh position={[0, 1.88, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.14, 0.12, 10]} />
          {mat(main)}
        </mesh>
        {[-1, 1].map((k) => <group key={k}>{box([0.1, 0.15, 0.04], 0x2b2b2b, [k * 0.19, 1.52, 0.37])}</group>)}
        <mesh position={[0, 1.4, 0.37]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.1, 0.025, 6, 12, Math.PI]} />
          {mat(0x2b2b2b)}
        </mesh>
        {[-1, 1].map((k, i) => (
          <group key={k} ref={(g) => { limbs.current[i] = g; }} position={[k * 0.49, 1.08, 0]}>
            {box([0.2, 0.52, 0.24], main, [0, -0.26, 0])}
            {box([0.17, 0.17, 0.2], 0xffd75e, [0, -0.58, 0])}
          </group>
        ))}
        {hat ? (
          <group scale={1 / 0.85}><Model raw={raw} name={`hatonly/${hat}`} /></group>
        ) : (
          <group ref={leaves} position={[0, 1.94, 0]}>
            {[-0.6, 0, 0.6].map((a) => (
              <mesh key={a} position={[Math.sin(a) * 0.1, 0.14, 0]} rotation={[0, 0, -a]} scale={[0.55, 1.4, 0.4]} castShadow>
                <sphereGeometry args={[0.17, 10, 8]} />
                {mat(0x58b86a)}
              </mesh>
            ))}
          </group>
        )}
      </group>
      {[-1, 1].map((k, i) => (
        <group key={k} ref={(g) => { limbs.current[i + 2] = g; }} position={[k * 0.18, 0.5, 0]}>
          {box([0.3, 0.5, 0.32], dark, [0, -0.25, 0])}
          {box([0.32, 0.12, 0.4], 0x4a3a30, [0, -0.44, 0.04])}
        </group>
      ))}
    </group>
  );
}
