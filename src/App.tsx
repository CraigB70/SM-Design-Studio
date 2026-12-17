import { Toolbar } from './ui/Toolbar';
import { FeatureTree } from './ui/FeatureTree';
import { StepPanel } from './ui/StepPanel';
import { TilePanel } from './ui/TilePanel';
import { WorkflowRail } from './ui/WorkflowRail';
import { StatusBar } from './ui/StatusBar';
import { Viewport } from './viewer/Viewport';
import { ProfileCanvas } from './ui/ProfileCanvas';
import { TileCanvas } from './ui/TileCanvas';
import { useAppStore } from './store/useAppStore';
import clsx from 'clsx';
import { useEffect, useState } from 'react';
import { loadLastProfile } from './core/profile/library';
import { X } from 'lucide-react';

function useIsMobile(breakpoint = 768) {
  const [mobile, setMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth < breakpoint : false
  );
  useEffect(() => {
    const onResize = () => setMobile(window.innerWidth < breakpoint);
    window.addEventListener('resize', onResize);
    onResize();
    return () => window.removeEventListener('resize', onResize);
  }, [breakpoint]);
  return mobile;
}

function App() {
  const leftPanelOpen = useAppStore((s) => s.leftPanelOpen);
  const rightPanelOpen = useAppStore((s) => s.rightPanelOpen);
  const setLeftPanelOpen = useAppStore((s) => s.setLeftPanelOpen);
  const setRightPanelOpen = useAppStore((s) => s.setRightPanelOpen);
  const centerView = useAppStore((s) => s.centerView);
  const productKind = useAppStore((s) => s.productKind);
  const replaceProfile = useAppStore((s) => s.replaceProfile);
  const [restored, setRestored] = useState(false);
  const isMobile = useIsMobile();

  useEffect(() => {
    if (restored) return;
    const last = loadLastProfile();
    if (last && last.segments?.length) {
      replaceProfile(last);
    }
    setRestored(true);
  }, [replaceProfile, restored]);

  useEffect(() => {
    if (isMobile) {
      setLeftPanelOpen(false);
      setRightPanelOpen(false);
    }
  }, [isMobile, setLeftPanelOpen, setRightPanelOpen]);

  const closePanels = () => {
    setLeftPanelOpen(false);
    setRightPanelOpen(false);
  };

  const center =
    centerView === '2d' ? (
      productKind === 'tile' ? (
        <TileCanvas />
      ) : (
        <ProfileCanvas />
      )
    ) : (
      <Viewport />
    );

  const rightPanel = productKind === 'tile' ? <TilePanel /> : <StepPanel />;

  return (
    <div className="h-[100dvh] w-screen flex flex-col bg-zinc-950 text-zinc-100 overflow-hidden select-none">
      <Toolbar isMobile={isMobile} />
      <WorkflowRail />

      <div className="flex-1 flex min-h-0 relative">
        {!isMobile && (
          <div
            className={clsx(
              'flex-shrink-0 transition-all duration-200 ease-out overflow-hidden',
              leftPanelOpen ? 'w-52' : 'w-0'
            )}
          >
            <div className="w-52 h-full">
              <FeatureTree />
            </div>
          </div>
        )}

        <div className="flex-1 min-w-0 relative">{center}</div>

        {!isMobile && (
          <div
            className={clsx(
              'flex-shrink-0 transition-all duration-200 ease-out overflow-hidden',
              rightPanelOpen ? 'w-80' : 'w-0'
            )}
          >
            <div className="w-80 h-full">{rightPanel}</div>
          </div>
        )}

        {isMobile && (leftPanelOpen || rightPanelOpen) && (
          <div className="absolute inset-0 z-30 bg-black/50" onClick={closePanels} aria-hidden />
        )}

        {isMobile && (
          <div
            className={clsx(
              'absolute top-0 left-0 bottom-0 z-40 w-[min(100%,20rem)] bg-zinc-900 border-r border-zinc-800 shadow-2xl transition-transform duration-200',
              leftPanelOpen ? 'translate-x-0' : '-translate-x-full'
            )}
          >
            <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-800">
              <span className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                Summary
              </span>
              <button
                onClick={() => setLeftPanelOpen(false)}
                className="p-2 rounded-lg text-zinc-400 hover:bg-zinc-800 min-h-[40px] min-w-[40px] flex items-center justify-center"
              >
                <X size={18} />
              </button>
            </div>
            <div className="h-[calc(100%-44px)] overflow-hidden">
              <FeatureTree />
            </div>
          </div>
        )}

        {isMobile && (
          <div
            className={clsx(
              'absolute top-0 right-0 bottom-0 z-40 w-[min(100%,22rem)] bg-zinc-900 border-l border-zinc-800 shadow-2xl transition-transform duration-200',
              rightPanelOpen ? 'translate-x-0' : 'translate-x-full'
            )}
          >
            <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-800">
              <span className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
                Step
              </span>
              <button
                onClick={() => setRightPanelOpen(false)}
                className="p-2 rounded-lg text-zinc-400 hover:bg-zinc-800 min-h-[40px] min-w-[40px] flex items-center justify-center"
              >
                <X size={18} />
              </button>
            </div>
            <div className="h-[calc(100%-44px)] overflow-hidden">{rightPanel}</div>
          </div>
        )}
      </div>

      <StatusBar />
    </div>
  );
}

export default App;
