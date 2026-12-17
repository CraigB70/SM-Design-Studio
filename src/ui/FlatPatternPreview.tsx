import { useMemo } from 'react';
import { useAppStore } from '../store/useAppStore';
import { developFlat, totalFoldCount } from '../core/profile/geometry';
import { sectionClass, sectionTitleClass } from './ui';

export function FlatPatternPreview() {
  const profile = useAppStore((s) => s.profile);
  const flat = useMemo(() => developFlat(profile), [profile]);
  const totalFolds = totalFoldCount(profile);

  const girth = flat.girth || 1;
  const runDisplay = Math.min(profile.runLength, 600);
  const pad = Math.max(girth * 0.08, 20);
  const vbW = girth + pad * 2;
  const vbH = runDisplay + pad * 2 + 30;
  const stroke = Math.max(0.4, girth * 0.0035);

  return (
    <div className={sectionClass}>
      <h3 className={sectionTitleClass}>Flat pattern</h3>
      <svg
        viewBox={`${-pad} ${-pad - 10} ${vbW} ${vbH}`}
        className="w-full h-auto max-h-52 bg-zinc-950/60 rounded-lg border border-zinc-800/80"
      >
        <rect
          x={0}
          y={0}
          width={girth}
          height={runDisplay}
          fill="#0f172a"
          stroke="#94a3b8"
          strokeWidth={stroke}
        />
        {flat.folds.map((f, i) => {
          if (f.position <= 0.5 || f.position >= girth - 0.5) return null;
          return (
            <g key={i}>
              <line
                x1={f.position}
                y1={0}
                x2={f.position}
                y2={runDisplay}
                stroke="#f87171"
                strokeWidth={stroke}
                strokeDasharray={`${girth * 0.018} ${girth * 0.012}`}
              />
              <text
                x={f.position}
                y={-5}
                textAnchor="middle"
                fill="#fbbf24"
                fontSize={Math.max(6, girth * 0.032)}
              >
                {f.angle}°
              </text>
            </g>
          );
        })}
        <text
          x={girth / 2}
          y={runDisplay + pad * 0.65}
          textAnchor="middle"
          fill="#a1a1aa"
          fontSize={Math.max(7, girth * 0.036)}
        >
          {girth} mm girth
        </text>
      </svg>
      <p className="text-[10px] text-zinc-500 leading-snug">
        Red dashed = profile bend lines · {flat.folds.length} on blank
        {totalFolds !== flat.folds.length ? ` · ${totalFolds} total incl. hems` : ''}
      </p>
    </div>
  );
}
