import { useMemo } from 'react';
import * as THREE from 'three';
import { useAppStore } from '../store/useAppStore';
import { tileSideProfile, tileLayoutPositions, tileExposure } from '../core/tile/geometry';

function oneTileGeometry(width: number, side: { x: number; y: number }[], t: number) {
  if (side.length < 2) return new THREE.BufferGeometry();
  const left: { x: number; y: number }[] = [];
  const right: { x: number; y: number }[] = [];
  for (let i = 0; i < side.length; i++) {
    const prev = side[Math.max(0, i - 1)];
    const next = side[Math.min(side.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    left.push({ x: side[i].x + nx * (t / 2), y: side[i].y + ny * (t / 2) });
    right.push({ x: side[i].x - nx * (t / 2), y: side[i].y - ny * (t / 2) });
  }
  const shape = new THREE.Shape();
  shape.moveTo(left[0].x, left[0].y);
  for (let i = 1; i < left.length; i++) shape.lineTo(left[i].x, left[i].y);
  for (let i = right.length - 1; i >= 0; i--) shape.lineTo(right[i].x, right[i].y);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: false,
    curveSegments: 4,
  });
  geo.translate(0, 0, -width / 2);
  geo.computeVertexNormals();
  return geo;
}

export function TileMesh() {
  const tile = useAppStore((s) => s.tile);
  const layout = useAppStore((s) => s.tileLayout);
  const showEdges = useAppStore((s) => s.showEdges);

  const { geo, positions, exp } = useMemo(() => {
    const side = tileSideProfile(tile);
    const geo = oneTileGeometry(tile.width, side, Math.max(tile.thickness, 0.3));
    const positions = tileLayoutPositions(tile, layout);
    const exp = tileExposure(tile);
    return { geo, positions, exp };
  }, [tile, layout]);

  const matProps = {
    color: '#5c6570',
    metalness: 0.6,
    roughness: 0.35,
    side: THREE.DoubleSide,
  } as const;

  return (
    <group>
      {positions.map((p) => (
        <group
          key={`${p.col}-${p.row}`}
          position={[
            p.x - ((layout.cols - 1) * exp.width) / 2,
            p.y * 0.02,
            p.row * 2,
          ]}
        >
          <mesh geometry={geo} castShadow receiveShadow rotation={[0, Math.PI / 2, 0]}>
            <meshStandardMaterial {...matProps} />
          </mesh>
          {/* Simple underlap / overlap lips along width edges */}
          <mesh
            position={[-tile.width / 2 + tile.interlock.underlap / 2, tile.interlock.upstand / 2, 0]}
            rotation={[0, Math.PI / 2, 0]}
          >
            <boxGeometry
              args={[
                Math.max(tile.interlock.underlap, 2),
                Math.max(tile.interlock.upstand, 1),
                Math.max(tile.height * 0.85, 10),
              ]}
            />
            <meshStandardMaterial color="#6b7280" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh
            position={[tile.width / 2 - tile.interlock.overlap / 2, tile.interlock.upstand / 3, 0]}
            rotation={[0, Math.PI / 2, 0]}
          >
            <boxGeometry
              args={[
                Math.max(tile.interlock.overlap, 2),
                Math.max(tile.interlock.upstand * 0.7, 1),
                Math.max(tile.height * 0.85, 10),
              ]}
            />
            <meshStandardMaterial color="#4b5563" metalness={0.5} roughness={0.45} />
          </mesh>
          {showEdges && (
            <lineSegments rotation={[0, Math.PI / 2, 0]}>
              <edgesGeometry args={[geo, 12]} />
              <lineBasicMaterial color="#0f172a" />
            </lineSegments>
          )}
        </group>
      ))}
    </group>
  );
}
