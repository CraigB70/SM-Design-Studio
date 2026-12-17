import { useMemo } from 'react';
import { useAppStore } from '../store/useAppStore';
import { tileSideProfile, tileBlankSize } from '../core/tile/geometry';

export function TileCanvas() {
  const tile = useAppStore((s) => s.tile);
  const side = useMemo(() => tileSideProfile(tile), [tile]);
  const blank = useMemo(() => tileBlankSize(tile), [tile]);

  const xs = side.map((p) => p.x);
  const ys = side.map((p) => p.y);
  const minX = Math.min(...xs, 0);
  const maxX = Math.max(...xs, 1);
  const minY = Math.min(...ys, 0);
  const maxY = Math.max(...ys, 1);
  const pad = 20;
  const vbW = maxX - minX + pad * 2;
  const vbH = maxY - minY + pad * 2;
  const path = side
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${-p.y}`)
    .join(' ');

  return (
    <div className="w-full h-full bg-zinc-950 flex flex-col">
      <div className="flex-1 min-h-0 p-4">
        <svg
          viewBox={`${minX - pad} ${-(maxY + pad)} ${vbW} ${vbH}`}
          className="w-full h-full"
        >
          <path
            d={path}
            fill="none"
            stroke="#38bdf8"
            strokeWidth={Math.max(vbW, vbH) * 0.008}
            strokeLinejoin="round"
          />
          {side.map((p, i) => (
            <circle
              key={i}
              cx={p.x}
              cy={-p.y}
              r={Math.max(vbW, vbH) * 0.012}
              fill="#e2e8f0"
            />
          ))}
        </svg>
      </div>
      <div className="px-3 py-2 border-t border-zinc-800 text-[11px] text-zinc-400 flex gap-4">
        <span>
          Side profile · blank ~{' '}
          <span className="text-zinc-200 tabular-nums">
            {blank.width}×{blank.height} mm
          </span>
        </span>
        <span>
          {tile.stepCount} steps · interlock {tile.interlock.underlap}/{tile.interlock.overlap}
        </span>
      </div>
    </div>
  );
}
