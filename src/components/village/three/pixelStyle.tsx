import { create } from 'zustand';

export type PixelStyle = 'smooth' | 'p2' | 'p3';
const HEIGHTS = { p2: 230, p3: 360 }; // drawn height in pixels for each pixel level
const KEY = 'kawn-pixel-style';

const saved = (): PixelStyle => {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'smooth' || v === 'p2' || v === 'p3') return v;
  } catch { /* storage can be unavailable */ }
  return 'p3';
};

export const usePixelStyle = create<{ style: PixelStyle; setStyle: (s: PixelStyle) => void }>((set) => ({
  style: saved(),
  setStyle: (style) => {
    try { localStorage.setItem(KEY, style); } catch { /* not saved */ }
    set({ style });
  },
}));

/** Canvas settings for the current style. */
export function usePixelCanvas() {
  const style = usePixelStyle((s) => s.style);
  if (style === 'smooth') return { style, pixel: false, dpr: Math.min(2, window.devicePixelRatio || 1), css: {} };
  const size = Math.max(2, Math.round(window.innerHeight / HEIGHTS[style]));
  return {
    style,
    pixel: true,
    dpr: 1 / size,
    css: { imageRendering: 'pixelated' as const, filter: 'saturate(1.12) contrast(1.06) brightness(.92)' },
  };
}

export function StyleSwitch({ className = '' }: { className?: string }) {
  const { style, setStyle } = usePixelStyle();
  return (
    <div
      className={`pointer-events-auto flex whitespace-nowrap rounded-full bg-white/90 p-1 text-xs font-semibold shadow-md ${className}`}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {([['smooth', 'Smooth'], ['p2', 'Pixel: medium'], ['p3', 'Pixel: fine']] as const).map(([v, label]) => (
        <button
          key={v}
          type="button"
          aria-pressed={style === v}
          onClick={(e) => { e.stopPropagation(); setStyle(v); }}
          className={`rounded-full px-3 py-2 ${style === v ? 'bg-emerald-600 text-white' : 'text-emerald-900'}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
