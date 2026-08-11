import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Paintbrush, Shirt } from 'lucide-react';
import type { VillageHouse } from '../../../models';
import type { HouseInteriorDefinition, HouseRandomEvent } from '../../../config/houseInteriorConfig';
import { RANDOM_EVENT_LABELS, RANDOM_EVENT_POOL } from '../../../config/houseInteriorConfig';
import { getInteriorSceneConfig } from '../../../config/interiorSceneConfig';
import { getHouseTheme } from '../../../config/houseThemes';
import { HouseShopSheet } from '../HouseShopSheet';
import { HOUSE_SHOP_ITEMS } from '../../../config/houseConfig';
import type { CurrencyBalance, HouseFurniturePose, HouseInteriorRoomState, HouseProgress, SproutColor } from '../../../models';
import { normalizeInteriorRoomState } from '../../../services/houseInteriorStateService';
import type { FurniturePlacement, OwnedShopItem } from '../../../features/shop/models/shopTypes';
import { playHouseSound } from '../../../services/houseAudioService';
import { applyFurnitureLayout, validateDecorWalkPaths } from '../../../services/houseLayoutService';
import { addFurniturePlacement, placementsToInteriorProps } from '../../../features/shop/services/furnitureService';
import { getShopItem } from '../../../features/shop/data/shopCatalog';
import { DecorModePanel } from './DecorModePanel';
import {
  EMPTY_INTERIOR_HUD,
  InteriorHudOverlay,
  type InteriorHudState,
} from './InteriorHudOverlay';
import { cozyMomentForDate } from '../../../services/interiorPlayService';
import type { InteriorPlayActionId } from '../../../services/interiorPlayService';

const CozyHouseCanvas = lazy(() =>
  import('./three/CozyHouseScene').then((m) => ({ default: m.CozyHouseCanvas })),
);

interface HouseInteriorSceneProps {
  house: VillageHouse;
  definition: HouseInteriorDefinition;
  theme: 'day' | 'evening' | 'night';
  sproutColor: SproutColor;
  sproutName: string;
  isPlayerHouse: boolean;
  ownedItemIds: string[];
  shopUnlocked: boolean;
  currency: CurrencyBalance;
  houseProgress: HouseProgress;
  onBuyItem: (id: string) => { success: boolean; message?: string };
  onRequestExit: () => void;
  furniturePlacements?: FurniturePlacement[];
  shopInventory?: OwnedShopItem[];
  onPlaceFurniture?: (itemId: string, slotIndex?: number) => { success: boolean; message?: string };
  onUpdatePlacements?: (placements: FurniturePlacement[]) => void;
  onUpdateLayout?: (layout: HouseFurniturePose[]) => void;
  onSellItem?: (itemId: string) => { success: boolean; message?: string };
  hatOverlay?: string | null;
  hatOffset?: { offsetX?: number; offsetY?: number; scale?: number } | null;
  onUnequipHat?: () => void;
  onPatchInteriorState?: (patch: Partial<HouseInteriorRoomState>) => void;
  onCozyMomentComplete?: () => void;
}

export function HouseInteriorScene({
  house,
  definition,
  theme,
  sproutColor,
  sproutName,
  isPlayerHouse,
  shopUnlocked,
  currency,
  houseProgress,
  onBuyItem,
  onRequestExit,
  furniturePlacements = [],
  shopInventory = [],
  onUpdatePlacements,
  onUpdateLayout,
  onSellItem,
  hatOverlay,
  hatOffset,
  onUnequipHat,
  onPatchInteriorState,
  onCozyMomentComplete,
}: HouseInteriorSceneProps) {
  const [showShop, setShowShop] = useState(false);
  const [decorMode, setDecorMode] = useState(false);
  const [selectedPropId, setSelectedPropId] = useState<string | null>(null);
  const [randomEvent, setRandomEvent] = useState<HouseRandomEvent | null>(null);
  /** Local drafts so drag does not persist every frame */
  const [draftLayout, setDraftLayout] = useState<HouseFurniturePose[]>([]);
  const [draftPlacements, setDraftPlacements] = useState<FurniturePlacement[]>([]);
  const [hud, setHud] = useState<InteriorHudState>(EMPTY_INTERIOR_HUD);
  const [cozyOpen, setCozyOpen] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const actionConfirmRef = useRef<((actionId: InteriorPlayActionId, propId: string) => void) | null>(null);
  const dismissActionRef = useRef<(() => void) | null>(null);

  const sceneConfig = useMemo(
    () => getInteriorSceneConfig(house.id, house.ownerId, house.ownerName),
    [house.id, house.ownerId, house.ownerName],
  );
  const themeName = getHouseTheme(house.id).name;
  const savedLayout = houseProgress.furnitureLayout ?? [];
  const playerPlacements = isPlayerHouse ? furniturePlacements : [];

  const activeLayout = decorMode ? draftLayout : savedLayout;
  const activePlacements = decorMode ? draftPlacements : playerPlacements;

  const openDecor = () => {
    if (!isPlayerHouse) return;
    setDraftLayout([...(houseProgress.furnitureLayout ?? [])]);
    setDraftPlacements([...furniturePlacements]);
    setShowShop(false);
    setDecorMode(true);
    setSelectedPropId(null);
    setHud(EMPTY_INTERIOR_HUD);
    setCozyOpen(false);
  };

  const [decorWarning, setDecorWarning] = useState<string | null>(null);

  const interiorState = useMemo(
    () => normalizeInteriorRoomState(houseProgress.interiorState, theme),
    [houseProgress.interiorState, theme],
  );
  const cozyMomentDateKey = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const cozyMomentDoneToday = houseProgress.cozyMomentCompletedDate === cozyMomentDateKey;
  const cozyMoment = useMemo(() => cozyMomentForDate(cozyMomentDateKey), [cozyMomentDateKey]);

  const handleCozyMomentComplete = useCallback(
    (actionId: InteriorPlayActionId) => {
      if (cozyMomentDoneToday) return;
      if (actionId !== cozyMoment.actionId) return;
      onCozyMomentComplete?.();
    },
    [cozyMoment.actionId, cozyMomentDoneToday, onCozyMomentComplete],
  );

  const handleConfirmAction = useCallback((actionId: InteriorPlayActionId, propId: string) => {
    actionConfirmRef.current?.(actionId, propId);
  }, []);

  const handleDismissAction = useCallback(() => {
    dismissActionRef.current?.();
  }, []);

  const closeDecor = (save: boolean) => {
    if (save) {
      const shopProps = placementsToInteriorProps(draftPlacements);
      const check = validateDecorWalkPaths(sceneConfig.props, draftLayout, shopProps);
      if (!check.ok) {
        setDecorWarning(check.message ?? 'This layout blocks walking paths.');
        return;
      }
      setDecorWarning(null);
      onUpdateLayout?.(draftLayout);
      onUpdatePlacements?.(draftPlacements);
    } else {
      setDecorWarning(null);
    }
    setDecorMode(false);
    setSelectedPropId(null);
  };

  const selectedPose = useMemo(() => {
    if (!selectedPropId || selectedPropId.startsWith('shop-')) return null;
    const laid = applyFurnitureLayout(sceneConfig.props, activeLayout);
    const prop = laid.find((p) => p.id === selectedPropId);
    if (!prop) return null;
    return { x: prop.x, z: prop.z, rotation: prop.rotation };
  }, [selectedPropId, sceneConfig.props, activeLayout]);

  const residentNpc = definition.rooms['living-room'].npcs[0];
  const residentEmoji = residentNpc?.emoji ?? '🏠';
  const residentName = residentNpc?.name ?? sceneConfig.ownerName;

  const triggerRandomEvent = useCallback(() => {
    const pick = RANDOM_EVENT_POOL[Math.floor(Math.random() * RANDOM_EVENT_POOL.length)];
    setRandomEvent(pick);
    if (pick === 'fireplace-crackle') playHouseSound('fire-crackle');
    if (pick === 'kettle-whistle') playHouseSound('kettle');
    if (pick === 'bird-on-window') playHouseSound('bird-outside');
    if (pick === 'tiny-mouse') playHouseSound('mouse-scurry');
    window.setTimeout(() => setRandomEvent(null), 3200);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (Math.random() < 0.3) triggerRandomEvent();
    }, 24000);
    return () => clearInterval(id);
  }, [triggerRandomEvent]);

  return (
    <div className="pointer-events-auto flex h-full min-h-0 flex-col touch-none overscroll-none">
      <div className="flex shrink-0 items-center justify-between gap-2 px-4 pb-2 pt-3">
        <button
          type="button"
          onClick={onRequestExit}
          className="focus-ring flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-2 text-sm font-semibold text-stone-700 shadow-sm backdrop-blur-sm"
        >
          <ArrowLeft size={16} />
          Leave
        </button>
        <div className="min-w-0 text-center">
          <p className="truncate text-sm font-semibold text-stone-800">{house.label}</p>
          <p className="truncate text-[10px] font-medium text-stone-500">{themeName}</p>
          {!decorMode && !cozyMomentDoneToday && (
            <button
              type="button"
              onClick={() => setCozyOpen((v) => !v)}
              className="mx-auto mt-1 max-w-[min(220px,70vw)] rounded-2xl border-0 bg-white/90 px-2.5 py-1 text-left shadow-sm ring-1 ring-emerald-100"
            >
              <span className="flex items-center justify-center gap-1 whitespace-nowrap text-[10px] font-bold text-emerald-800">
                <span aria-hidden>🌿</span>
                Cozy Moment
              </span>
              {cozyOpen && (
                <span className="mt-0.5 block whitespace-normal text-center text-[10px] font-medium leading-snug text-stone-600">
                  {cozyMoment.label}
                </span>
              )}
            </button>
          )}
        </div>
        {isPlayerHouse ? (
          <div className="flex gap-1.5">
            {hatOverlay && onUnequipHat && (
              <button
                type="button"
                onClick={onUnequipHat}
                className="focus-ring flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-2 text-xs font-semibold text-stone-700 shadow-sm"
                aria-label="Return hat"
              >
                <Shirt size={14} />
                <span className="hidden min-[360px]:inline">Return</span>
              </button>
            )}
            <button
              type="button"
              onClick={openDecor}
              className="focus-ring flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-2 text-xs font-semibold text-stone-700 shadow-sm"
              aria-label="Decorate"
            >
              <Paintbrush size={14} />
            </button>
            {shopUnlocked && (
              <button
                type="button"
                onClick={() => {
                  setShowShop(true);
                  setDecorMode(false);
                }}
                className="focus-ring rounded-full bg-amber-400/90 px-3 py-2 text-xs font-semibold text-amber-950 shadow-sm"
              >
                Shop
              </button>
            )}
          </div>
        ) : (
          <div className="w-[72px]" aria-hidden="true" />
        )}
      </div>

      {randomEvent && !decorMode && (
        <motion.p
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="shrink-0 px-4 pb-1 text-center text-xs text-stone-600"
        >
          ✨ {RANDOM_EVENT_LABELS[randomEvent]}
        </motion.p>
      )}

      <div
        ref={viewportRef}
        className="relative min-h-0 w-full flex-1 touch-none overscroll-none"
        style={{ touchAction: 'none' }}
      >
        <Suspense
          fallback={
            <div className="flex h-full items-center justify-center text-sm text-stone-500">
              Opening your cottage…
            </div>
          }
        >
          <CozyHouseCanvas
            scene={sceneConfig}
            theme={theme}
            sproutColor={sproutColor}
            sproutName={sproutName}
            residentName={residentName}
            residentEmoji={residentEmoji}
            interactive={!decorMode}
            onDoorExit={onRequestExit}
            furniturePlacements={activePlacements}
            ownedItemIds={isPlayerHouse ? houseProgress.ownedItemIds : []}
            furnitureLayout={isPlayerHouse ? activeLayout : []}
            decorMode={decorMode && isPlayerHouse}
            selectedPropId={selectedPropId}
            onSelectProp={setSelectedPropId}
            onUpdateLayout={setDraftLayout}
            onUpdatePlacements={setDraftPlacements}
            hatOverlay={hatOverlay}
            hatOffset={hatOffset}
            interiorState={interiorState}
            onPatchInteriorState={onPatchInteriorState}
            cozyMomentDoneToday={cozyMomentDoneToday}
            cozyMomentDateKey={cozyMomentDateKey}
            onCozyMomentComplete={handleCozyMomentComplete}
            hideResident={isPlayerHouse}
            onHudChange={setHud}
            actionConfirmRef={actionConfirmRef}
            dismissActionRef={dismissActionRef}
          />
        </Suspense>
        {!decorMode && (
          <InteriorHudOverlay
            hud={hud}
            viewportRef={viewportRef}
            onConfirmAction={handleConfirmAction}
            onDismissAction={handleDismissAction}
          />
        )}
        {!decorMode && (
          <p className="pointer-events-none absolute bottom-2 left-0 right-0 z-10 text-center text-[10px] text-stone-500/80">
            Tap the floor to walk · Tap objects to interact · Tap the door to leave
          </p>
        )}
        {decorMode && isPlayerHouse && (
          <DecorModePanel
            inventory={shopInventory}
            placements={draftPlacements}
            furnitureLayout={draftLayout}
            selectedPropId={selectedPropId}
            onSelectProp={setSelectedPropId}
            onPlace={(id) => {
              const item = getShopItem(id);
              if (!item?.placeable) return { success: false, message: 'This item cannot be placed.' };
              if (!shopInventory.some((o) => o.itemId === id)) {
                return { success: false, message: 'You do not own this item.' };
              }
              setDraftPlacements((prev) => addFurniturePlacement(prev, id));
              return { success: true, message: `${item.name} placed — drag it to move.` };
            }}
            onUpdatePlacements={setDraftPlacements}
            onUpdateLayout={setDraftLayout}
            onSellItem={(itemId) => {
              const result = onSellItem?.(itemId) ?? { success: false, message: 'Sell unavailable.' };
              if (result.success) {
                setDraftPlacements((prev) => {
                  const idx = prev.findIndex((p) => p.itemId === itemId);
                  if (idx < 0) return prev;
                  return prev.filter((_, i) => i !== idx);
                });
                if (selectedPropId?.startsWith('shop-')) {
                  const still = draftPlacements.find((p) => `shop-${p.id}` === selectedPropId && p.itemId !== itemId);
                  if (!still) setSelectedPropId(null);
                }
              }
              return result;
            }}
            selectedPose={selectedPose}
            onClose={() => closeDecor(true)}
            onCancel={() => closeDecor(false)}
          />
        )}
        {decorMode && decorWarning && (
          <div className="pointer-events-none absolute inset-x-3 bottom-28 z-30 rounded-2xl bg-amber-50/95 px-3 py-2 text-center text-xs font-medium text-amber-900 shadow-lg ring-1 ring-amber-200">
            {decorWarning}
          </div>
        )}
      </div>

      <AnimatePresence>
        {showShop && isPlayerHouse && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-20 flex items-end bg-black/35 p-4 pb-24"
            onClick={() => setShowShop(false)}
          >
            <motion.div
              initial={{ y: 40 }}
              animate={{ y: 0 }}
              exit={{ y: 40 }}
              className="max-h-[50vh] w-full overflow-y-auto rounded-3xl bg-white p-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-bold text-gray-900">Cottage shop</h3>
                <button
                  type="button"
                  className="focus-ring rounded-full px-3 py-1 text-sm text-gray-500"
                  onClick={() => setShowShop(false)}
                >
                  Close
                </button>
              </div>
              <HouseShopSheet
                items={HOUSE_SHOP_ITEMS}
                balance={currency}
                progress={houseProgress}
                onBuy={(id) => onBuyItem(id)}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
