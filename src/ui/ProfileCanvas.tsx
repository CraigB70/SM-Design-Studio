import { useRef, useState, useCallback, useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';
import {
  profilePoints,
  segmentsFromPoints,
  snap,
  removeVertex,
  insertVertex,
  snapAllAngles,
  type Point2,
} from '../core/profile/geometry';
import { Trash2, Magnet, RotateCcw } from 'lucide-react';

const GRID = 5;

function dist(a: Point2, b: Point2) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function normalizeToOrigin(pts: Point2[]): Point2[] {
  if (!pts.length) return pts;
  const { x: x0, y: y0 } = pts[0];
  return pts.map((p) => ({ x: p.x - x0, y: p.y - y0 }));
}

/**
 * Build profile segments from absolute polyline, keep leg labels/ids where possible.
 * Model geometry always starts at origin.
 */
function profileFromPolyline(
  profile: ReturnType<typeof useAppStore.getState>['profile'],
  worldPts: Point2[]
) {
  if (worldPts.length < 2) {
    return { ...profile, segments: [] as typeof profile.segments };
  }
  const cleaned: Point2[] = [worldPts[0]];
  for (let i = 1; i < worldPts.length; i++) {
    if (dist(cleaned[cleaned.length - 1], worldPts[i]) >= 0.5) {
      cleaned.push(worldPts[i]);
    }
  }
  if (cleaned.length < 2) {
    return { ...profile, segments: [] as typeof profile.segments };
  }
  const norm = normalizeToOrigin(cleaned).map((p) => ({
    x: snap(p.x, GRID),
    y: snap(p.y, GRID),
  }));
  const built = segmentsFromPoints(norm);
  const segments = built.map((s, i) => ({
    id: profile.segments[i]?.id ?? crypto.randomUUID(),
    length: s.length,
    bendAngle: s.bendAngle,
    label: profile.segments[i]?.label ?? s.label,
  }));
  return { ...profile, segments };
}

export function ProfileCanvas() {
  const profile = useAppStore((s) => s.profile);
  const pushProfile = useAppStore((s) => s.pushProfile);
  const svgRef = useRef<SVGSVGElement>(null);

  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [view, setView] = useState({ scale: 2, ox: 0, oy: 0 });

  /** Only while placing the very first point (before any leg exists) */
  const [startPt, setStartPt] = useState<Point2 | null>(null);
  /** Rubber-band cursor (preview only) */
  const [cursor, setCursor] = useState<Point2 | null>(null);
  /** True after first click until second click completes first leg */
  const placingFirstLeg = startPt !== null && profile.segments.length === 0;

  // Always derived from store — panel length/angle edits show immediately
  const pts = profilePoints(profile);
  const displayPts = placingFirstLeg && startPt ? [startPt] : pts;

  // Frame camera when loading a different part (not on every leg edit)
  useEffect(() => {
    setStartPt(null);
    setCursor(null);
    setSelectedIdx(null);
    setDragIdx(null);

    const el = svgRef.current;
    const cw = el?.clientWidth || 480;
    const ch = el?.clientHeight || 360;
    const mpts = profilePoints(profile);

    if (mpts.length < 2) {
      setView({ scale: 2, ox: cw / 2, oy: ch / 2 });
      return;
    }
    const xs = mpts.map((p) => p.x);
    const ys = mpts.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const w = Math.max(maxX - minX, 80);
    const h = Math.max(maxY - minY, 80);
    const pad = 56;
    const scale = Math.min((cw - pad * 2) / w, (ch - pad * 2) / h, 4);
    setView({
      scale,
      ox: cw / 2 - ((minX + maxX) / 2) * scale,
      oy: ch / 2 + ((minY + maxY) / 2) * scale,
    });
  }, [profile.id]);

  // When profile becomes empty (New / Clear), reset placement
  useEffect(() => {
    if (profile.segments.length === 0 && !startPt) {
      const el = svgRef.current;
      if (!el) return;
      setView((v) => ({
        ...v,
        ox: el.clientWidth / 2,
        oy: el.clientHeight / 2,
      }));
    }
  }, [profile.segments.length, startPt]);

  const toScreen = useCallback(
    (p: Point2) => ({
      x: view.ox + p.x * view.scale,
      y: view.oy - p.y * view.scale,
    }),
    [view]
  );

  const toWorld = useCallback(
    (sx: number, sy: number): Point2 => ({
      x: (sx - view.ox) / view.scale,
      y: (view.oy - sy) / view.scale,
    }),
    [view]
  );

  const eventWorld = (e: { clientX: number; clientY: number }) => {
    const el = svgRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return toWorld(e.clientX - rect.left, e.clientY - rect.top);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedIdx(null);
        setStartPt(null);
        setCursor(null);
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIdx !== null) {
        e.preventDefault();
        if (pts.length <= 2) {
          pushProfile({ ...profile, segments: [] });
        } else {
          pushProfile(removeVertex(profile, selectedIdx));
        }
        setSelectedIdx(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedIdx, profile, pts.length, pushProfile]);

  const onPointerMove = (e: React.PointerEvent) => {
    const w = eventWorld(e);
    const snapped = { x: snap(w.x, GRID), y: snap(w.y, GRID) };

    if (dragIdx === null) {
      setCursor(snapped);
      return;
    }

    // Drag vertex — update profile (panel numbers will match)
    if (pts.length < 1) return;
    let next: Point2[];
    if (dragIdx === 0) {
      const dx = snapped.x - pts[0].x;
      const dy = snapped.y - pts[0].y;
      next = pts.map((p) => ({ x: p.x + dx, y: p.y + dy }));
    } else {
      next = pts.map((p, i) => (i === dragIdx ? snapped : { ...p }));
    }
    // Keep start on screen when normalizing
    const first = next[0];
    const sx = view.ox + first.x * view.scale;
    const sy = view.oy - first.y * view.scale;
    const nextProfile = profileFromPolyline(profile, next);
    setView((v) => ({ ...v, ox: sx, oy: sy }));
    pushProfile(nextProfile);
  };

  const onPointerUp = () => setDragIdx(null);

  const onCanvasClick = (e: React.MouseEvent) => {
    if (dragIdx !== null) return;
    const tag = (e.target as Element).tagName?.toLowerCase();
    if (tag === 'circle') return;

    const w = eventWorld(e);
    const pt = { x: snap(w.x, GRID), y: snap(w.y, GRID) };

    // ——— Blank: first click = start (fixed) ———
    if (profile.segments.length === 0 && !startPt) {
      setStartPt(pt);
      setSelectedIdx(0);
      return;
    }

    // ——— Second click: first leg ———
    if (profile.segments.length === 0 && startPt) {
      if (dist(startPt, pt) < 1) return;
      const first = startPt;
      const sx = view.ox + first.x * view.scale;
      const sy = view.oy - first.y * view.scale;
      const nextProfile = profileFromPolyline(profile, [startPt, pt]);
      setView((v) => ({ ...v, ox: sx, oy: sy }));
      setStartPt(null);
      pushProfile(nextProfile);
      setSelectedIdx(1);
      return;
    }

    // ——— Existing profile: click adds next point (simple) ———
    // Also allow shift/double for power users; single click always adds when in draw step
    if (pts.length < 1) return;
    if (dist(pts[pts.length - 1], pt) < 1) return;

    const world = [...pts, pt];
    const first = world[0];
    const sx = view.ox + first.x * view.scale;
    const sy = view.oy - first.y * view.scale;
    const nextProfile = profileFromPolyline(profile, world);
    setView((v) => ({ ...v, ox: sx, oy: sy }));
    pushProfile(nextProfile);
    setSelectedIdx(world.length - 1);
  };

  const onVertexDown = (e: React.PointerEvent, idx: number) => {
    e.preventDefault();
    e.stopPropagation();
    (e.target as Element).setPointerCapture?.(e.pointerId);
    setDragIdx(idx);
    setSelectedIdx(idx);
  };

  // Rubber-band from last solid point to cursor
  const last =
    placingFirstLeg && startPt
      ? startPt
      : pts.length
        ? pts[pts.length - 1]
        : null;
  const showBand = Boolean(cursor && last && dragIdx === null);

  const pathD =
    displayPts.length > 0
      ? displayPts
          .map((p, i) => {
            const s = toScreen(p);
            return `${i === 0 ? 'M' : 'L'} ${s.x} ${s.y}`;
          })
          .join(' ')
      : '';

  const bandD =
    showBand && last && cursor
      ? `M ${toScreen(last).x} ${toScreen(last).y} L ${toScreen(cursor).x} ${toScreen(cursor).y}`
      : '';

  const bandLen =
    showBand && last && cursor ? Math.round(dist(last, cursor) * 10) / 10 : null;

  const isEmpty = profile.segments.length === 0 && !startPt;

  return (
    <div className="w-full h-full relative bg-zinc-950">
      <svg
        ref={svgRef}
        className="w-full h-full touch-none cursor-crosshair"
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={() => {
          onPointerUp();
          setCursor(null);
        }}
        onClick={onCanvasClick}
        onWheel={(e) => {
          e.preventDefault();
          const el = svgRef.current;
          if (!el) return;
          const rect = el.getBoundingClientRect();
          const sx = e.clientX - rect.left;
          const sy = e.clientY - rect.top;
          const before = toWorld(sx, sy);
          const newScale = Math.min(
            12,
            Math.max(0.3, view.scale * (e.deltaY > 0 ? 0.9 : 1.1))
          );
          setView({
            scale: newScale,
            ox: sx - before.x * newScale,
            oy: sy + before.y * newScale,
          });
        }}
      >
        <defs>
          <pattern
            id="smgrid"
            width={GRID * view.scale}
            height={GRID * view.scale}
            patternUnits="userSpaceOnUse"
            x={view.ox % (GRID * view.scale)}
            y={view.oy % (GRID * view.scale)}
          >
            <path
              d={`M ${GRID * view.scale} 0 L 0 0 0 ${GRID * view.scale}`}
              fill="none"
              stroke="#27272a"
              strokeWidth="0.6"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="#09090b" />
        <rect width="100%" height="100%" fill="url(#smgrid)" />

        <path
          d={pathD}
          fill="none"
          stroke="#38bdf8"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {bandD && (
          <path
            d={bandD}
            fill="none"
            stroke="#7dd3fc"
            strokeWidth={1.75}
            strokeDasharray="6 5"
            opacity={0.9}
          />
        )}
        {showBand && cursor && (
          <circle
            cx={toScreen(cursor).x}
            cy={toScreen(cursor).y}
            r={4}
            fill="none"
            stroke="#7dd3fc"
            strokeWidth={1.5}
          />
        )}
        {bandLen !== null && last && cursor && bandLen > 0.5 && (
          <text
            x={(toScreen(last).x + toScreen(cursor).x) / 2}
            y={(toScreen(last).y + toScreen(cursor).y) / 2 - 12}
            textAnchor="middle"
            fill="#7dd3fc"
            style={{ fontSize: 12, userSelect: 'none' }}
          >
            {bandLen} mm
          </text>
        )}

        {displayPts.slice(0, -1).map((p, i) => {
          const q = displayPts[i + 1];
          const mid = toScreen({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
          const len = Math.round(dist(p, q) * 10) / 10;
          return (
            <text
              key={`len-${i}`}
              x={mid.x}
              y={mid.y - 10}
              textAnchor="middle"
              fill="#a1a1aa"
              style={{ fontSize: 11, userSelect: 'none' }}
            >
              {len} mm
            </text>
          );
        })}

        {displayPts.slice(1, -1).map((p, i) => {
          const idx = i + 1;
          const a = displayPts[idx - 1];
          const c = displayPts[idx + 1];
          const den = (dist(a, p) || 1) * (dist(c, p) || 1);
          const ang = Math.round(
            (Math.acos(
              Math.max(
                -1,
                Math.min(1, ((a.x - p.x) * (c.x - p.x) + (a.y - p.y) * (c.y - p.y)) / den)
              )
            ) *
              180) /
              Math.PI
          );
          const s = toScreen(p);
          return (
            <text
              key={`ang-${idx}`}
              x={s.x + 14}
              y={s.y - 12}
              fill="#fbbf24"
              style={{ fontSize: 11, userSelect: 'none' }}
            >
              {ang}°
            </text>
          );
        })}

        {displayPts.map((p, i) => {
          const s = toScreen(p);
          const selected = selectedIdx === i;
          return (
            <circle
              key={i}
              cx={s.x}
              cy={s.y}
              r={selected || dragIdx === i ? 9 : 6}
              fill={selected ? '#38bdf8' : i === 0 ? '#7dd3fc' : '#e2e8f0'}
              stroke={selected ? '#0ea5e9' : '#0f172a'}
              strokeWidth={selected ? 2.5 : 1.5}
              className="cursor-grab active:cursor-grabbing"
              onPointerDown={(e) => onVertexDown(e, i)}
              onClick={(e) => e.stopPropagation()}
            />
          );
        })}
      </svg>

      {isEmpty && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none p-6">
          <div className="max-w-sm text-center rounded-xl bg-zinc-900/95 border border-zinc-600 px-5 py-4 shadow-xl">
            <p className="text-sm font-medium text-zinc-100">Draw profile</p>
            <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
              1. Click start · 2. Move (preview line) · 3. Click end of leg · 4. Click for more
              corners. Or edit lengths/angles in the right panel — the drawing updates.
            </p>
          </div>
        </div>
      )}

      {placingFirstLeg && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 pointer-events-none">
          <div className="px-3 py-1.5 rounded-lg bg-sky-950/95 border border-sky-700/60 text-xs text-sky-100 shadow-lg">
            Start is fixed — move mouse, click to set first leg
          </div>
        </div>
      )}

      <div className="absolute bottom-2 left-2 right-2 flex flex-wrap items-center gap-2">
        <div className="px-2.5 py-1.5 rounded-lg bg-zinc-900/95 border border-zinc-700/80 text-[10px] text-zinc-400 pointer-events-none shadow-lg">
          {isEmpty
            ? 'Click = start'
            : placingFirstLeg
              ? 'Click = first leg end'
              : 'Click = add corner · Drag point · Panel edits update drawing'}
        </div>
        {(profile.segments.length > 0 || startPt) && (
          <button
            type="button"
            onClick={() => {
              setStartPt(null);
              setCursor(null);
              pushProfile({ ...profile, segments: [] });
              setSelectedIdx(null);
            }}
            className="flex items-center gap-1 px-2 py-1.5 rounded bg-zinc-700 hover:bg-zinc-600 text-[11px] min-h-[32px]"
          >
            <RotateCcw size={12} /> Clear
          </button>
        )}
        {selectedIdx !== null && pts.length >= 1 && (
          <button
            type="button"
            onClick={() => {
              if (pts.length <= 2) pushProfile({ ...profile, segments: [] });
              else pushProfile(removeVertex(profile, selectedIdx));
              setSelectedIdx(null);
            }}
            className="flex items-center gap-1 px-2 py-1.5 rounded bg-red-600/90 hover:bg-red-500 text-white text-[11px] font-medium min-h-[32px]"
          >
            <Trash2 size={12} /> Delete point
          </button>
        )}
        {pts.length >= 2 && (
          <button
            type="button"
            onClick={() => pushProfile(snapAllAngles(profile))}
            className="flex items-center gap-1 px-2 py-1.5 rounded bg-zinc-700 hover:bg-zinc-600 text-[11px] min-h-[32px]"
          >
            <Magnet size={12} /> Snap angles
          </button>
        )}
      </div>
    </div>
  );
}
