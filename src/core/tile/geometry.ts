import type { TileModule, TileLayout } from './types';

export interface Point2 {
  x: number;
  y: number;
}

export function tileSideProfile(tile: TileModule): Point2[] {
  const pts: Point2[] = [];
  let y = 0;
  let x = 0;

  pts.push({ x: 0, y: 0 });
  if (tile.drip > 0) {
    x = Math.min(tile.stepDepth * 0.4, 8);
    pts.push({ x, y: 0 });
    y = tile.drip;
    pts.push({ x, y });
  }

  const bodyH = Math.max(tile.height - tile.drip - tile.headLap, tile.stepCount * 10);
  const faceH = bodyH / Math.max(tile.stepCount, 1);

  for (let i = 0; i < tile.stepCount; i++) {
    y += faceH * 0.55;
    pts.push({ x, y });
    x += tile.stepDepth;
    pts.push({ x, y });
    y += faceH * 0.45;
    pts.push({ x, y });
  }

  if (tile.headLap > 0) {
    y += tile.headLap * 0.3;
    pts.push({ x, y });
    x = Math.max(x - tile.stepDepth * 0.5, 0);
    pts.push({ x, y });
    y += tile.headLap * 0.7;
    pts.push({ x, y });
  }

  return pts;
}

/** Visible cover once interlocked */
export function tileExposure(tile: TileModule): { width: number; height: number } {
  return {
    width: Math.max(tile.width - tile.interlock.underlap, 1),
    height: Math.max(tile.height - tile.headLap, 1),
  };
}

export function tileBlankSize(tile: TileModule): { width: number; height: number; areaM2: number } {
  const width = tile.width;
  const side = tileSideProfile(tile);
  let path = 0;
  for (let i = 0; i < side.length - 1; i++) {
    path += Math.hypot(side[i + 1].x - side[i].x, side[i + 1].y - side[i].y);
  }
  const height = Math.max(path, tile.height);
  const areaM2 = (width * height) / 1e6;
  return {
    width: Math.round(width * 10) / 10,
    height: Math.round(height * 10) / 10,
    areaM2: Math.round(areaM2 * 10000) / 10000,
  };
}

export function tileMassKg(tile: TileModule, density = 7850): number {
  const { areaM2 } = tileBlankSize(tile);
  return Math.round(areaM2 * (tile.thickness / 1000) * density * 1000) / 1000;
}

export function tileLayoutPositions(
  tile: TileModule,
  layout: TileLayout
): { col: number; row: number; x: number; y: number }[] {
  const positions = [];
  const exp = tileExposure(tile);
  for (let r = 0; r < layout.rows; r++) {
    for (let c = 0; c < layout.cols; c++) {
      positions.push({
        col: c,
        row: r,
        x: c * (exp.width + layout.gapX),
        y: r * (exp.height + layout.gapY),
      });
    }
  }
  return positions;
}

export function tileLayoutCoverage(
  tile: TileModule,
  layout: TileLayout
): { tiles: number; coverM2: number; exposureW: number; exposureH: number } {
  const exp = tileExposure(tile);
  const tiles = layout.cols * layout.rows;
  const coverM2 =
    (exp.width * exp.height * tiles) / 1e6;
  return {
    tiles,
    coverM2: Math.round(coverM2 * 10000) / 10000,
    exposureW: exp.width,
    exposureH: exp.height,
  };
}

export function tileFlatDxf(tile: TileModule): string {
  const blank = tileBlankSize(tile);
  const w = blank.width;
  const h = blank.height;
  const exp = tileExposure(tile);
  const lines: string[] = [];
  const push = (...rows: (string | number)[]) => {
    for (const r of rows) lines.push(String(r));
  };
  push(0, 'SECTION', 2, 'HEADER');
  push(9, '$ACADVER', 1, 'AC1009');
  push(9, '$INSUNITS', 70, 4);
  push(0, 'ENDSEC');
  push(0, 'SECTION', 2, 'TABLES');
  push(0, 'TABLE', 2, 'LAYER', 70, 3);
  push(0, 'LAYER', 2, 'OUTLINE', 70, 0, 62, 7, 6, 'CONTINUOUS');
  push(0, 'LAYER', 2, 'INTERLOCK', 70, 0, 62, 1, 6, 'DASHED');
  push(0, 'LAYER', 2, 'TEXT', 70, 0, 62, 3, 6, 'CONTINUOUS');
  push(0, 'ENDTAB');
  push(0, 'ENDSEC');
  push(0, 'SECTION', 2, 'ENTITIES');
  const rect = [[0, 0], [w, 0], [w, h], [0, h]];
  for (let i = 0; i < 4; i++) {
    const a = rect[i];
    const b = rect[(i + 1) % 4];
    push(0, 'LINE', 8, 'OUTLINE', 10, a[0], 20, a[1], 30, 0, 11, b[0], 21, b[1], 31, 0);
  }
  push(0, 'LINE', 8, 'INTERLOCK', 10, tile.interlock.underlap, 20, 0, 30, 0, 11, tile.interlock.underlap, 21, h, 31, 0);
  push(0, 'LINE', 8, 'INTERLOCK', 10, w - tile.interlock.overlap, 20, 0, 30, 0, 11, w - tile.interlock.overlap, 21, h, 31, 0);
  push(0, 'TEXT', 8, 'TEXT', 10, 2, 20, h + 8, 30, 0, 40, 5, 1, `${tile.name} blank mm | cover ${exp.width}x${exp.height}`);
  push(0, 'ENDSEC', 0, 'EOF');
  return lines.join('\n');
}
