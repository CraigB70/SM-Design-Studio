import type { ProfilePart } from './types';
import { developFlat, profilePoints, foldScheduleCsv, girthBreakdown } from './geometry';

export function exportFlatDxf(part: ProfilePart): string {
  const flat = developFlat(part);
  const br = girthBreakdown(part);
  const girth = flat.girth;
  const run = part.runLength;
  const lines: string[] = [];
  const push = (...rows: (string | number)[]) => {
    for (const r of rows) lines.push(String(r));
  };

  push(0, 'SECTION', 2, 'HEADER');
  push(9, '$ACADVER', 1, 'AC1009');
  // 4 = millimeters
  push(9, '$INSUNITS', 70, 4);
  push(9, '$MEASUREMENT', 70, 1);
  push(0, 'ENDSEC');

  push(0, 'SECTION', 2, 'TABLES');
  push(0, 'TABLE', 2, 'LAYER', 70, 5);
  push(0, 'LAYER', 2, 'OUTLINE', 70, 0, 62, 7, 6, 'CONTINUOUS');
  push(0, 'LAYER', 2, 'BEND', 70, 0, 62, 1, 6, 'DASHED');
  push(0, 'LAYER', 2, 'TEXT', 70, 0, 62, 3, 6, 'CONTINUOUS');
  push(0, 'LAYER', 2, 'DIM', 70, 0, 62, 4, 6, 'CONTINUOUS');
  push(0, 'LAYER', 2, 'NOTES', 70, 0, 62, 8, 6, 'CONTINUOUS');
  push(0, 'ENDTAB');
  push(0, 'ENDSEC');

  push(0, 'SECTION', 2, 'ENTITIES');

  const rect = [
    [0, 0],
    [girth, 0],
    [girth, run],
    [0, run],
  ];
  for (let i = 0; i < 4; i++) {
    const a = rect[i];
    const b = rect[(i + 1) % 4];
    push(0, 'LINE', 8, 'OUTLINE', 10, a[0], 20, a[1], 30, 0, 11, b[0], 21, b[1], 31, 0);
  }

  const textH = Math.max(5, Math.min(12, girth * 0.018));

  // Bend lines + labels
  flat.folds.forEach((f, i) => {
    if (f.position <= 0 || f.position >= girth) return;
    const x = f.position;
    push(0, 'LINE', 8, 'BEND', 10, x, 20, 0, 30, 0, 11, x, 21, run, 31, 0);
    push(
      0, 'TEXT', 8, 'TEXT',
      10, x + 1.2, 20, run + 4, 30, 0,
      40, textH,
      1, `B${i + 1} ${f.angle}deg BA ${f.allowance.toFixed(1)}`
    );
  });

  // Leg length markers along bottom (approx from legEnds)
  let prev = 0;
  flat.legEnds.forEach((end, i) => {
    const mid = (prev + end) / 2;
    const len = Math.round((end - prev) * 10) / 10;
    const label = part.segments[i]?.label || String.fromCharCode(65 + i);
    push(
      0, 'TEXT', 8, 'DIM',
      10, mid, 20, -10, 30, 0,
      40, textH * 0.9,
      1, `${label} ${len}`
    );
    prev = end;
  });

  push(
    0, 'TEXT', 8, 'NOTES',
    10, 0, 20, run + 22, 30, 0,
    40, textH,
    1, `${part.name} | units mm | girth ${girth} (legs ${br.legs} + hems ${br.hems} + BA ${br.bendAllowance}) | t=${part.thickness} K=${part.kFactor} R=${part.defaultRadius}`
  );
  push(
    0, 'TEXT', 8, 'NOTES',
    10, 0, 20, run + 34, 30, 0,
    40, textH * 0.85,
    1, `Run ${run} mm | BEND layer = fold lines | verify with test fold`
  );

  push(0, 'ENDSEC');
  push(0, 'EOF');
  return lines.join('\n');
}

export function exportProfileDxf(part: ProfilePart): string {
  const pts = profilePoints(part);
  const lines: string[] = [];
  const push = (...rows: (string | number)[]) => {
    for (const r of rows) lines.push(String(r));
  };

  push(0, 'SECTION', 2, 'HEADER');
  push(9, '$ACADVER', 1, 'AC1009');
  push(9, '$INSUNITS', 70, 4);
  push(0, 'ENDSEC');
  push(0, 'SECTION', 2, 'TABLES');
  push(0, 'TABLE', 2, 'LAYER', 70, 2);
  push(0, 'LAYER', 2, 'PROFILE', 70, 0, 62, 7, 6, 'CONTINUOUS');
  push(0, 'LAYER', 2, 'TEXT', 70, 0, 62, 3, 6, 'CONTINUOUS');
  push(0, 'ENDTAB');
  push(0, 'ENDSEC');
  push(0, 'SECTION', 2, 'ENTITIES');

  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    push(0, 'LINE', 8, 'PROFILE', 10, a.x, 20, a.y, 30, 0, 11, b.x, 21, b.y, 31, 0);
    const midX = (a.x + b.x) / 2;
    const midY = (a.y + b.y) / 2;
    const len = Math.round(Math.hypot(b.x - a.x, b.y - a.y) * 10) / 10;
    const label = part.segments[i]?.label || String.fromCharCode(65 + i);
    push(
      0, 'TEXT', 8, 'TEXT',
      10, midX, 20, midY + 3, 30, 0,
      40, 4,
      1, `${label} ${len}`
    );
  }

  push(
    0, 'TEXT', 8, 'TEXT',
    10, 0, 20, -12, 30, 0,
    40, 5,
    1, `${part.name} profile mm`
  );

  push(0, 'ENDSEC');
  push(0, 'EOF');
  return lines.join('\n');
}

export function downloadText(filename: string, content: string, mime = 'application/dxf') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportScheduleCsv(part: ProfilePart): string {
  return foldScheduleCsv(part);
}
