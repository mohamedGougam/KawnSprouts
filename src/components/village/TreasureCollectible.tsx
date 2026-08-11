import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { WorldTreasure } from '../../config/treasureConfig';

interface TreasureCollectibleProps {
  treasure: WorldTreasure;
  available: boolean;
  onCollect: () => void;
}

export function TreasureCollectible({ treasure, available, onCollect }: TreasureCollectibleProps) {
  const [splashing, setSplashing] = useState(false);
  if (!available && !splashing) return null;

  const kind = treasure.type;
  const isJar = kind === 'jar';
  const isRock = kind === 'gem-rock';
  const isDiamond = kind === 'diamond' || isRock;

  const handleCollect = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSplashing(true);
    onCollect();
    window.setTimeout(() => setSplashing(false), 900);
  };

  const splashGlyphs = isJar
    ? ['🪙', '🪙', '✨', '🪙', '💛', '🪙', '✨', '🪙']
    : isRock
      ? ['💎', '✨', '💎', '💙', '💎', '✨', '💎']
      : isDiamond
        ? ['💎', '✨', '💎', '✨']
        : ['🪙', '✨', '🪙', '✨'];

  return (
    <div className="relative -translate-x-1/2 -translate-y-1/2">
      {available && (
        <button
          type="button"
          data-world-entity="true"
          onClick={handleCollect}
          className="focus-ring"
          aria-label={`Collect ${treasure.type}`}
        >
          {isJar ? (
            <motion.div
              className="relative flex h-12 w-11 flex-col items-center justify-end rounded-xl bg-gradient-to-b from-amber-100 to-amber-400 shadow-lg ring-2 ring-amber-300/80"
              animate={{ y: [0, -3, 0], rotate: [-2, 2, -2] }}
              transition={{ repeat: Infinity, duration: 2.4 }}
              whileTap={{ scale: 0.88, rotate: 8 }}
            >
              <span className="mb-0.5 text-lg" aria-hidden="true">
                🏺
              </span>
              <span className="absolute -right-1 -top-1 rounded-full bg-amber-500 px-1.5 text-[9px] font-bold text-white shadow">
                50
              </span>
            </motion.div>
          ) : isRock ? (
            <motion.div
              className="relative flex h-11 w-11 items-center justify-center rounded-2xl shadow-lg"
              style={{
                background: 'radial-gradient(circle at 30% 25%, #93c5fd, #2563eb 55%, #1e3a8a)',
                boxShadow: '0 0 14px rgba(59,130,246,0.65)',
              }}
              animate={{ y: [0, -3, 0], scale: [1, 1.04, 1] }}
              transition={{ repeat: Infinity, duration: 2.6 }}
              whileTap={{ scale: 0.86 }}
            >
              <span className="text-base" aria-hidden="true">
                🪨
              </span>
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-sky-300 px-1 text-[9px] font-bold text-sky-950 shadow">
                {treasure.amount}
              </span>
              <motion.span
                className="pointer-events-none absolute inset-0 rounded-2xl ring-2 ring-sky-300/80"
                animate={{ opacity: [0.4, 1, 0.4] }}
                transition={{ repeat: Infinity, duration: 1.6 }}
              />
            </motion.div>
          ) : (
            <motion.div
              className="relative flex h-9 w-9 items-center justify-center rounded-full shadow-md"
              style={{
                background: isDiamond
                  ? 'radial-gradient(circle at 30% 30%, #e0f2fe, #38bdf8)'
                  : 'radial-gradient(circle at 30% 30%, #fef08a, #eab308)',
              }}
              animate={{ y: [0, -4, 0], scale: [1, 1.05, 1] }}
              transition={{ repeat: Infinity, duration: 2.2 }}
              whileTap={{ scale: 0.88 }}
            >
              <span className="text-sm" aria-hidden="true">
                {isDiamond ? '💎' : '🪙'}
              </span>
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-white text-[9px] font-bold text-gray-700 shadow">
                {treasure.amount}
              </span>
            </motion.div>
          )}
        </button>
      )}

      <AnimatePresence>
        {splashing && (
          <div className="pointer-events-none absolute left-1/2 top-1/2 z-30">
            {splashGlyphs.map((g, i) => (
              <motion.span
                key={`${g}-${i}`}
                className="absolute text-base"
                initial={{ opacity: 1, x: 0, y: 0, scale: 0.5 }}
                animate={{
                  opacity: [1, 1, 0],
                  x: Math.cos((i / splashGlyphs.length) * Math.PI * 2) * (28 + (i % 3) * 10),
                  y: Math.sin((i / splashGlyphs.length) * Math.PI * 2) * (22 + (i % 2) * 12) - 10,
                  scale: [0.6, 1.2, 0.8],
                  rotate: [-20, 15, 0],
                }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.85, delay: i * 0.03, ease: 'easeOut' }}
              >
                {g}
              </motion.span>
            ))}
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
