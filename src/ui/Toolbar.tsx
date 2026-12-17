import {
  UnfoldVertical,
  Undo2,
  Redo2,
  FilePlus,
  Play,
  Grid3X3,
  PanelLeft,
  PanelRight,
  ClipboardCheck,
  Droplets,
  Scissors,
  Waves,
  Ruler,
  Layers,
  Sparkles,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import clsx from 'clsx';
import { useState } from 'react';
import { FabricationCheck } from './FabricationCheck';
import { RainwaterDesigner } from './RainwaterDesigner';
import { FlatPatternStudio } from './FlatPatternStudio';
import { RainwaterFittingsStudio } from './RainwaterFittingsStudio';
import { FabricationDrawingStudio } from './FabricationDrawingStudio';
import { SheetNestingStudio } from './SheetNestingStudio';
import { ProDesignStudio } from './ProDesignStudio';

export function Toolbar({ isMobile = false }: { isMobile?: boolean }) {
  const [checkOpen, setCheckOpen] = useState(false);
  const [rainwaterOpen, setRainwaterOpen] = useState(false);
  const [flatPatternOpen, setFlatPatternOpen] = useState(false);
  const [fittingsOpen, setFittingsOpen] = useState(false);
  const [drawingOpen, setDrawingOpen] = useState(false);
  const [nestingOpen, setNestingOpen] = useState(false);
  const [proStudioOpen, setProStudioOpen] = useState(false);
  const productKind = useAppStore((s) => s.productKind);
  const setProductKind = useAppStore((s) => s.setProductKind);
  const undo = useAppStore((s) => s.undo);
  const redo = useAppStore((s) => s.redo);
  const canUndo = useAppStore((s) => s.canUndo);
  const canRedo = useAppStore((s) => s.canRedo);
  const newProduct = useAppStore((s) => s.newProduct);
  const loadDemo = useAppStore((s) => s.loadDemo);
  const toggleProfileView = useAppStore((s) => s.toggleProfileView);
  const toggleTileView = useAppStore((s) => s.toggleTileView);
  const centerView = useAppStore((s) => s.centerView);
  const setCenterView = useAppStore((s) => s.setCenterView);
  const showGrid = useAppStore((s) => s.showGrid);
  const setShowGrid = useAppStore((s) => s.setShowGrid);
  const leftPanelOpen = useAppStore((s) => s.leftPanelOpen);
  const rightPanelOpen = useAppStore((s) => s.rightPanelOpen);
  const setLeftPanelOpen = useAppStore((s) => s.setLeftPanelOpen);
  const setRightPanelOpen = useAppStore((s) => s.setRightPanelOpen);
  const profile = useAppStore((s) => s.profile);
  const tile = useAppStore((s) => s.tile);

  const title = productKind === 'tile' ? tile.name : profile.name;
  const doUnfold = productKind === 'tile' ? toggleTileView : toggleProfileView;

  const btn =
    'p-2 rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-white transition min-h-[40px] min-w-[40px] flex items-center justify-center';

  return (
    <>
    <header className="h-12 bg-zinc-900/95 border-b border-zinc-800 flex items-center px-1.5 sm:px-2 gap-0.5 backdrop-blur-sm shrink-0 safe-top">
      <div className="flex items-center gap-1.5 px-1 mr-1">
        <div className="w-7 h-7 rounded-md bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center text-[10px] font-bold text-white shadow-md shrink-0">
          SM
        </div>
        {!isMobile && (
          <div className="leading-tight">
            <div className="text-sm font-semibold text-zinc-100 tracking-tight">SheetMetal</div>
            <div className="text-[10px] text-zinc-500 truncate max-w-[9rem]">{title}</div>
          </div>
        )}
      </div>

      <div className="w-px h-6 bg-zinc-700/80 mx-0.5" />

      <div className="flex items-center bg-zinc-800/80 rounded-lg p-0.5">
        <button
          onClick={() => setProductKind('flashing')}
          title="Flashings and trims"
          className={clsx(
            'px-2 py-1.5 rounded-md text-[11px] font-medium min-h-[32px]',
            productKind === 'flashing'
              ? 'bg-sky-600 text-white'
              : 'text-zinc-400 hover:text-zinc-200'
          )}
        >
          Flashing
        </button>
        <button
          onClick={() => setProductKind('tile')}
          title="Tile / shingle panels"
          className={clsx(
            'px-2 py-1.5 rounded-md text-[11px] font-medium min-h-[32px]',
            productKind === 'tile'
              ? 'bg-sky-600 text-white'
              : 'text-zinc-400 hover:text-zinc-200'
          )}
        >
          Tile
        </button>
      </div>

      <div className="w-px h-6 bg-zinc-700/80 mx-0.5" />

      <button onClick={newProduct} className={btn} title="New blank profile">
        <FilePlus size={17} />
      </button>
      <button onClick={loadDemo} className={btn} title="Load demo">
        <Play size={17} />
      </button>

      <div className="w-px h-6 bg-zinc-700/80 mx-0.5" />

      <div className="flex items-center bg-zinc-800/80 rounded-lg p-0.5">
        <button
          onClick={() => setCenterView('2d')}
          className={clsx(
            'px-2.5 py-1.5 rounded-md text-xs font-medium min-h-[32px]',
            centerView === '2d' ? 'bg-sky-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
          )}
        >
          2D
        </button>
        <button
          onClick={() => setCenterView('3d')}
          className={clsx(
            'px-2.5 py-1.5 rounded-md text-xs font-medium min-h-[32px]',
            centerView === '3d' ? 'bg-sky-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
          )}
        >
          3D
        </button>
      </div>

      <button onClick={() => setFlatPatternOpen(true)} className={clsx(btn, 'text-sky-300 hover:text-white')} title="2D flat pattern studio" aria-label="2D flat pattern studio">
        <Scissors size={17} />
      </button>

      <button onClick={() => setRainwaterOpen(true)} className={clsx(btn, 'text-cyan-300 hover:text-white')} title="Gutters, sumps and brackets" aria-label="Gutters, sumps and brackets">
        <Droplets size={17} />
      </button>

      <button onClick={() => setFittingsOpen(true)} className={clsx(btn, 'text-cyan-300 hover:text-white')} title="Rainheads, downpipes, offsets and elbows" aria-label="Rainwater fittings studio">
        <Waves size={17} />
      </button>

      <button onClick={() => setNestingOpen(true)} className={clsx(btn, 'text-violet-300 hover:text-white')} title="Sheet nesting studio" aria-label="Sheet nesting studio">
        <Layers size={17} />
      </button>

      <button onClick={() => setProStudioOpen(true)} className={clsx(btn, 'text-violet-300 hover:text-white')} title="Professional design studio" aria-label="Professional design studio">
        <Sparkles size={17} />
      </button>

      <button onClick={() => setDrawingOpen(true)} className={clsx(btn, 'text-emerald-300 hover:text-white')} title="Dimensioned fabrication drawing studio" aria-label="Fabrication drawing studio">
        <Ruler size={17} />
      </button>

      {productKind === 'flashing' && (
        <button onClick={() => setCheckOpen(true)} className={clsx(btn, 'text-sky-300 hover:text-white')} title="Fabrication check sheet" aria-label="Fabrication check">
          <ClipboardCheck size={17} />
        </button>
      )}

      <div className="flex-1" />

      <button
        onClick={() => setLeftPanelOpen(!leftPanelOpen)}
        className={clsx(btn, leftPanelOpen && 'bg-zinc-800 text-zinc-100')}
        title="Summary"
      >
        <PanelLeft size={17} />
      </button>
      <button
        onClick={() => setRightPanelOpen(!rightPanelOpen)}
        className={clsx(btn, rightPanelOpen && 'bg-zinc-800 text-zinc-100')}
        title="Step panel"
      >
        <PanelRight size={17} />
      </button>

      {!isMobile && (
        <button
          onClick={() => setShowGrid(!showGrid)}
          className={clsx(btn, showGrid && 'bg-zinc-800 text-zinc-100')}
          title="Grid"
        >
          <Grid3X3 size={17} />
        </button>
      )}

      <button onClick={doUnfold} className={btn} title="Folded / flat">
        <UnfoldVertical size={15} />
      </button>

      <div className="w-px h-6 bg-zinc-700/80 mx-0.5" />

      <button
        onClick={undo}
        disabled={!canUndo()}
        className={clsx(btn, 'disabled:opacity-25')}
        title="Undo"
      >
        <Undo2 size={17} />
      </button>
      <button
        onClick={redo}
        disabled={!canRedo()}
        className={clsx(btn, 'disabled:opacity-25')}
        title="Redo"
      >
        <Redo2 size={17} />
      </button>
    </header>
    {checkOpen && productKind === 'flashing' && <FabricationCheck onClose={() => setCheckOpen(false)} />}
    {rainwaterOpen && <RainwaterDesigner onClose={() => setRainwaterOpen(false)} />}
    {flatPatternOpen && <FlatPatternStudio onClose={() => setFlatPatternOpen(false)} />}
    {fittingsOpen && <RainwaterFittingsStudio onClose={() => setFittingsOpen(false)} />}
    {drawingOpen && <FabricationDrawingStudio onClose={() => setDrawingOpen(false)} />}
    {nestingOpen && <SheetNestingStudio onClose={() => setNestingOpen(false)} />}
    {proStudioOpen && <ProDesignStudio onClose={() => setProStudioOpen(false)} />}
    </>
  );
}
