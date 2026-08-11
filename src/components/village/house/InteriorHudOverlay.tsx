import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { InteriorPlayActionId } from '../../../services/interiorPlayService';

export interface InteriorHudAction {
  actionId: InteriorPlayActionId;
  label: string;
  icon: string;
  propId: string;
  /** Screen coords relative to the game viewport container */
  screenX: number;
  screenY: number;
}

export interface InteriorHudSpeech {
  text: string;
  screenX: number;
  screenY: number;
}

export interface InteriorHudState {
  action: InteriorHudAction | null;
  speech: InteriorHudSpeech | null;
  ambientToast: string | null;
}

export const EMPTY_INTERIOR_HUD: InteriorHudState = {
  action: null,
  speech: null,
  ambientToast: null,
};

const SAFE = 12;

function clampBubble(
  x: number,
  y: number,
  width: number,
  height: number,
  viewportW: number,
  viewportH: number,
  preferAbove: boolean,
): { left: number; top: number } {
  let left = x - width / 2;
  let top = preferAbove ? y - height - 10 : y + 14;
  left = Math.max(SAFE, Math.min(viewportW - width - SAFE, left));
  if (top < SAFE) top = y + 14;
  if (top + height > viewportH - SAFE) top = Math.max(SAFE, y - height - 10);
  top = Math.max(SAFE, Math.min(viewportH - height - SAFE, top));
  return { left, top };
}

interface InteriorHudOverlayProps {
  hud: InteriorHudState;
  viewportRef: RefObject<HTMLElement | null>;
  onConfirmAction: (actionId: InteriorPlayActionId, propId: string) => void;
  onDismissAction: () => void;
}

/** DOM overlay above the 3D scene — action pills, speech, ambient toast. */
export function InteriorHudOverlay({
  hud,
  viewportRef,
  onConfirmAction,
  onDismissAction,
}: InteriorHudOverlayProps) {
  const actionRef = useRef<HTMLButtonElement>(null);
  const speechRef = useRef<HTMLDivElement>(null);
  const [actionPos, setActionPos] = useState<{ left: number; top: number } | null>(null);
  const [speechPos, setSpeechPos] = useState<{ left: number; top: number } | null>(null);

  useLayoutEffect(() => {
    const vp = viewportRef.current;
    if (!vp || !hud.action) {
      setActionPos(null);
      return;
    }
    const rect = vp.getBoundingClientRect();
    const el = actionRef.current;
    const w = el?.offsetWidth ?? 110;
    const h = el?.offsetHeight ?? 36;
    setActionPos(
      clampBubble(hud.action.screenX, hud.action.screenY, w, h, rect.width, rect.height, true),
    );
  }, [hud.action, viewportRef]);

  useLayoutEffect(() => {
    const vp = viewportRef.current;
    if (!vp || !hud.speech) {
      setSpeechPos(null);
      return;
    }
    const rect = vp.getBoundingClientRect();
    const el = speechRef.current;
    const w = el?.offsetWidth ?? 140;
    const h = el?.offsetHeight ?? 36;
    setSpeechPos(
      clampBubble(hud.speech.screenX, hud.speech.screenY, w, h, rect.width, rect.height, true),
    );
  }, [hud.speech, viewportRef]);

  // Auto-dismiss stale action after idle
  useEffect(() => {
    if (!hud.action) return;
    const t = window.setTimeout(() => onDismissAction(), 5000);
    return () => window.clearTimeout(t);
  }, [hud.action, onDismissAction]);

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {/* Ambient toast — top, not world-anchored */}
      <AnimatePresence>
        {hud.ambientToast && (
          <motion.div
            key={hud.ambientToast}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="absolute left-1/2 top-2 z-20 -translate-x-1/2"
          >
            <span className="inline-block max-w-[min(260px,86vw)] whitespace-normal rounded-full bg-amber-50/95 px-3 py-1 text-center text-[10px] font-medium leading-snug text-amber-900 shadow">
              {hud.ambientToast}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* One action pill */}
      <AnimatePresence>
        {hud.action && (
          <motion.button
            key={`${hud.action.propId}-${hud.action.actionId}`}
            ref={actionRef}
            type="button"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-auto absolute z-40 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border-0 bg-[#fffaf3] px-3 py-1.5 text-[12px] font-bold text-stone-800 shadow-lg ring-1 ring-stone-200/80"
            style={{
              left: actionPos?.left ?? hud.action.screenX,
              top: actionPos?.top ?? hud.action.screenY - 40,
              minWidth: 72,
              maxWidth: 'min(220px, 78vw)',
              transform: actionPos ? undefined : 'translateX(-50%)',
            }}
            onClick={(e) => {
              e.stopPropagation();
              onConfirmAction(hud.action!.actionId, hud.action!.propId);
            }}
          >
            <span aria-hidden className="text-sm leading-none">
              {hud.action.icon}
            </span>
            {hud.action.label}
          </motion.button>
        )}
      </AnimatePresence>

      {/* Character speech — separate from action UI; hides while action priority if both somehow set */}
      <AnimatePresence>
        {hud.speech && !hud.action && (
          <motion.div
            key={hud.speech.text}
            ref={speechRef}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-none absolute z-30 max-w-[min(200px,70vw)] rounded-2xl bg-white/95 px-2.5 py-1.5 text-center text-[11px] font-medium leading-snug text-stone-700 shadow-md ring-1 ring-stone-100 line-clamp-2"
            style={{
              left: speechPos?.left ?? hud.speech.screenX,
              top: speechPos?.top ?? hud.speech.screenY - 48,
              whiteSpace: 'normal',
              transform: speechPos ? undefined : 'translateX(-50%)',
            }}
          >
            {hud.speech.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function actionIconFor(actionId: InteriorPlayActionId): string {
  switch (actionId) {
    case 'rest':
    case 'nap':
      return '🛏️';
    case 'bounce':
      return '✨';
    case 'look-outside':
      return '🪟';
    case 'open-curtains':
      return '🌤️';
    case 'close-curtains':
      return '🌙';
    case 'water-plant':
    case 'touch-plant':
      return '💧';
    case 'drink-tea':
      return '🍵';
    case 'sit':
      return '🪑';
    case 'read':
      return '📖';
    case 'draw':
      return '✏️';
    case 'play-toy':
      return '🎀';
    case 'hide-peek':
      return '🙈';
    case 'light-lamp':
    case 'turn-off-lamp':
      return '💡';
    default:
      return '✨';
  }
}
