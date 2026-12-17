import { useMemo } from 'react';
import * as THREE from 'three';
import { useAppStore, SHORT_RUN_PREVIEW_MM } from '../store/useAppStore';
import { profilePointsArced, developFlat } from '../core/profile/geometry';

export function ProfileMesh() {
  const profile = useAppStore((s) => s.profile);
  const showEdges = useAppStore((s) => s.showEdges);
  const runPreviewMode = useAppStore((s) => s.runPreviewMode);

  const { solid, flatGeo, bendLines, displayRun } = useMemo(() => {
    const pts2 = profilePointsArced(profile, 10);
    const t = Math.max(profile.thickness, 0.3);
    const fullRun = Math.max(profile.runLength, 1);
    const displayRun =
      runPreviewMode === 'full'
        ? fullRun
        : Math.min(SHORT_RUN_PREVIEW_MM, fullRun);

    if (pts2.length < 2) {
      return {
        solid: new THREE.BufferGeometry(),
        flatGeo: new THREE.BufferGeometry(),
        bendLines: [] as THREE.BufferGeometry[],
        displayRun,
      };
    }

    const left: { x: number; y: number }[] = [];
    const right: { x: number; y: number }[] = [];
    for (let i = 0; i < pts2.length; i++) {
      const prev = pts2[Math.max(0, i - 1)];
      const next = pts2[Math.min(pts2.length - 1, i + 1)];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      left.push({ x: pts2[i].x + nx * (t / 2), y: pts2[i].y + ny * (t / 2) });
      right.push({ x: pts2[i].x - nx * (t / 2), y: pts2[i].y - ny * (t / 2) });
    }

    const shape = new THREE.Shape();
    shape.moveTo(left[0].x, left[0].y);
    for (let i = 1; i < left.length; i++) shape.lineTo(left[i].x, left[i].y);
    for (let i = right.length - 1; i >= 0; i--) shape.lineTo(right[i].x, right[i].y);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: displayRun,
      bevelEnabled: false,
      curveSegments: 6,
    });
    geo.translate(0, 0, -displayRun / 2);
    geo.computeVertexNormals();

    const flat = developFlat(profile);
    const g = Math.max(flat.girth, 1);
    const runShow = displayRun;
    const flatShape = new THREE.Shape();
    flatShape.moveTo(0, 0);
    flatShape.lineTo(g, 0);
    flatShape.lineTo(g, runShow);
    flatShape.lineTo(0, runShow);
    flatShape.closePath();
    const fGeo = new THREE.ExtrudeGeometry(flatShape, { depth: t, bevelEnabled: false });
    fGeo.translate(-g / 2, -runShow / 2, -t / 2);
    fGeo.computeVertexNormals();

    const bends: THREE.BufferGeometry[] = [];
    for (const f of flat.folds) {
      if (f.position <= 0.5 || f.position >= g - 0.5) continue;
      const box = new THREE.BoxGeometry(Math.max(t * 0.5, 0.5), runShow * 0.98, t * 1.2);
      box.translate(f.position - g / 2, 0, 0);
      bends.push(box);
    }

    return { solid: geo, flatGeo: fGeo, bendLines: bends, displayRun };
  }, [profile, runPreviewMode]);

  const isFlat = profile.viewMode === 'unfolded';
  const geo = isFlat ? flatGeo : solid;

  return (
    <group>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial
          color="#9aa8b5"
          metalness={0.55}
          roughness={0.32}
          side={THREE.DoubleSide}
          envMapIntensity={0.85}
        />
      </mesh>
      {showEdges && (
        <lineSegments>
          <edgesGeometry args={[geo, 15]} />
          <lineBasicMaterial color="#0f172a" transparent opacity={0.8} />
        </lineSegments>
      )}
      {isFlat &&
        bendLines.map((b, i) => (
          <mesh key={i} geometry={b}>
            <meshStandardMaterial color="#f87171" metalness={0.2} roughness={0.6} />
          </mesh>
        ))}
    </group>
  );
}
