import { useAppStore } from '../store/useAppStore';
import { girth, totalFoldCount } from '../core/profile/geometry';
import { tileBlankSize, tileExposure } from '../core/tile/geometry';

export function StatusBar() {
  const productKind = useAppStore((s) => s.productKind);
  const profile = useAppStore((s) => s.profile);
  const tile = useAppStore((s) => s.tile);
  const step = useAppStore((s) => s.step);

  if (productKind === 'tile') {
    const blank = tileBlankSize(tile);
    const exp = tileExposure(tile);
    return (
      <footer className="h-7 safe-bottom bg-zinc-950 border-t border-zinc-800 flex items-center px-2 sm:px-3 text-[10px] sm:text-[11px] text-zinc-500 gap-2 sm:gap-3 shrink-0 overflow-hidden">
        <span className="text-amber-400 font-medium">Tile</span>
        <span className="text-zinc-700">|</span>
        <span className="capitalize text-sky-400">{step}</span>
        <span className="text-zinc-700">|</span>
        <span className="tabular-nums">
          {tile.width}×{tile.height}
        </span>
        <span className="hidden sm:inline text-zinc-600">
          cover {exp.width}×{exp.height}
        </span>
        <span className="hidden md:inline">
          Blank <span className="text-zinc-300 tabular-nums">{blank.width}×{blank.height}</span>
        </span>
        <div className="flex-1" />
        <span className="text-zinc-600 tabular-nums">v1.4</span>
      </footer>
    );
  }

  const g = girth(profile);
  const folds = totalFoldCount(profile);
  return (
    <footer className="h-7 safe-bottom bg-zinc-950 border-t border-zinc-800 flex items-center px-2 sm:px-3 text-[10px] sm:text-[11px] text-zinc-500 gap-2 sm:gap-3 shrink-0 overflow-hidden">
      <span className="text-sky-400 font-medium">Flashing</span>
      <span className="text-zinc-700">|</span>
      <span className="capitalize text-sky-400">{step}</span>
      <span className="text-zinc-700">|</span>
      <span>
        Girth <span className="text-zinc-200 tabular-nums">{g}</span>
      </span>
      <span>
        Folds <span className="text-zinc-200 tabular-nums">{folds}</span>
      </span>
      <span className="hidden sm:inline">
        Run <span className="text-zinc-300 tabular-nums">{profile.runLength}</span>
      </span>
      <span className="hidden md:inline text-zinc-600 truncate max-w-[10rem]">
        {profile.name}
      </span>
      <div className="flex-1" />
      <span className="text-zinc-600 tabular-nums">v1.4</span>
    </footer>
  );
}
