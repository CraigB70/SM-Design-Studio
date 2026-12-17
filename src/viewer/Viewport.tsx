import { Canvas } from '@react-three/fiber';
import {
  OrbitControls,
  Grid,
  GizmoHelper,
  GizmoViewport,
  PerspectiveCamera,
  Environment,
  ContactShadows,
} from '@react-three/drei';
import { ProfileMesh } from './ProfileMesh';
import { TileMesh } from './TileMesh';
import { useAppStore, SHORT_RUN_PREVIEW_MM } from '../store/useAppStore';
import clsx from 'clsx';

export function Viewport() {
  const showGrid = useAppStore((s) => s.showGrid);
  const productKind = useAppStore((s) => s.productKind);
  const viewMode = useAppStore((s) =>
    s.productKind === 'tile' ? s.tile.viewMode : s.profile.viewMode
  );
  const runLength = useAppStore((s) => s.profile.runLength);
  const runPreviewMode = useAppStore((s) => s.runPreviewMode);
  const setRunPreviewMode = useAppStore((s) => s.setRunPreviewMode);

  const isShort = runPreviewMode === 'short';
  const shown = isShort ? Math.min(SHORT_RUN_PREVIEW_MM, runLength) : runLength;

  return (
    <div className="w-full h-full bg-zinc-950 relative">
      <Canvas shadows dpr={[1, 1.75]} gl={{ antialias: true }}>
        <PerspectiveCamera makeDefault position={[180, 140, 220]} fov={40} />
        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.07}
          minDistance={30}
          maxDistance={4000}
          target={[0, 40, 0]}
        />

        <color attach="background" args={['#09090b']} />
        <ambientLight intensity={0.4} />
        <directionalLight
          position={[120, 180, 90]}
          intensity={1.2}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0002}
        />
        <directionalLight position={[-60, 60, -50]} intensity={0.3} />
        <Environment preset="warehouse" />

        {showGrid && (
          <Grid
            args={[400, 400]}
            cellSize={20}
            cellThickness={0.5}
            cellColor="#27272a"
            sectionSize={100}
            sectionThickness={1.1}
            sectionColor="#3f3f46"
            fadeDistance={800}
            infiniteGrid
            position={[0, -0.05, 0]}
          />
        )}

        {productKind === 'tile' ? <TileMesh /> : <ProfileMesh />}

        <ContactShadows position={[0, -0.1, 0]} opacity={0.3} scale={400} blur={2.4} far={60} />

        <GizmoHelper alignment="bottom-right" margin={[64, 64]}>
          <GizmoViewport axisColors={['#f87171', '#4ade80', '#60a5fa']} labelColor="#e4e4e7" />
        </GizmoHelper>
      </Canvas>

      <div className="absolute top-3 left-3 flex flex-col gap-2 pointer-events-none">
        <div className="px-3 py-1.5 rounded-lg bg-zinc-900/90 text-zinc-200 text-xs font-medium backdrop-blur-md border border-zinc-700/80 shadow-lg w-fit">
          {productKind === 'tile'
            ? viewMode === 'folded'
              ? 'Tile 3D'
              : 'Tile blank'
            : viewMode === 'folded'
              ? 'Folded 3D'
              : 'Flat pattern'}
        </div>

        {productKind === 'flashing' && (
          <div className="pointer-events-auto flex flex-col gap-1.5">
            <div className="flex rounded-lg overflow-hidden border border-zinc-700/80 bg-zinc-900/95 shadow-lg">
              <button
                type="button"
                onClick={() => setRunPreviewMode('short')}
                className={clsx(
                  'px-3 py-1.5 text-xs font-medium transition min-h-[32px]',
                  isShort
                    ? 'bg-sky-600 text-white'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                )}
              >
                Short
              </button>
              <button
                type="button"
                onClick={() => setRunPreviewMode('full')}
                className={clsx(
                  'px-3 py-1.5 text-xs font-medium transition min-h-[32px]',
                  !isShort
                    ? 'bg-sky-600 text-white'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                )}
              >
                Full run
              </button>
            </div>
            <div className="px-2.5 py-1 rounded-md bg-zinc-900/80 text-[10px] text-zinc-400 border border-zinc-800 w-fit">
              Showing <span className="text-zinc-200 tabular-nums">{shown} mm</span>
              {isShort && runLength > SHORT_RUN_PREVIEW_MM && (
                <span className="text-zinc-500"> · actual {runLength} mm</span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
