interface VillageGardenCenterBuildingProps {
  lanternsLit?: boolean;
}

/** Compact village building for the Garden Center */
export function VillageGardenCenterBuilding({ lanternsLit }: VillageGardenCenterBuildingProps) {
  return (
    <div className="relative w-[88px] select-none">
      <div
        className="absolute -top-5 left-1/2 h-0 w-0 -translate-x-1/2"
        style={{
          borderLeft: '46px solid transparent',
          borderRight: '46px solid transparent',
          borderBottom: '28px solid #16a34a',
        }}
        aria-hidden="true"
      />
      <div
        className="relative flex h-[70px] flex-col items-center justify-end rounded-t-md rounded-b-lg px-1 pb-1.5 pt-3"
        style={{ background: 'linear-gradient(180deg,#bbf7d0,#86efac)' }}
      >
        <div className="mb-1 flex gap-1">
          <span
            className={`h-3 w-3 rounded-sm ${lanternsLit ? 'bg-amber-200' : 'bg-sky-100/80'}`}
            aria-hidden="true"
          />
          <span
            className={`h-3 w-3 rounded-sm ${lanternsLit ? 'bg-amber-200' : 'bg-sky-100/80'}`}
            aria-hidden="true"
          />
        </div>
        <div className="mb-1 h-5 w-6 rounded-t-md bg-amber-800/80" aria-hidden="true" />
        <span className="text-[10px] font-bold leading-tight text-emerald-900">🌱 Center</span>
      </div>
    </div>
  );
}
