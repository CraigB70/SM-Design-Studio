import { create } from 'zustand';
import {
  type ProfilePart,
  createEmptyProfile,
  createBlankProfile,
  createDemoProfile,
} from '../core/profile/types';
import {
  updateSegment,
  addSegment,
  removeSegment,
} from '../core/profile/geometry';
import type { ProductKind } from '../core/product';
import {
  type TileModule,
  type TileLayout,
  createDefaultTile,
  createDemoTile,
  defaultTileLayout,
} from '../core/tile/types';

export type WorkflowStep = 'draw' | 'spec' | 'check' | 'output';
export type RunPreviewMode = 'short' | 'full';
export const SHORT_RUN_PREVIEW_MM = 200;

interface AppState {
  productKind: ProductKind;

  profile: ProfilePart;
  profileHistory: ProfilePart[];
  profileHistoryIndex: number;

  tile: TileModule;
  tileHistory: TileModule[];
  tileHistoryIndex: number;
  tileLayout: TileLayout;

  step: WorkflowStep;
  centerView: '2d' | '3d';
  showGrid: boolean;
  showEdges: boolean;
  leftPanelOpen: boolean;
  rightPanelOpen: boolean;
  runPreviewMode: RunPreviewMode;

  setProductKind: (k: ProductKind) => void;
  setStep: (s: WorkflowStep) => void;
  setCenterView: (v: '2d' | '3d') => void;
  setShowGrid: (v: boolean) => void;
  setShowEdges: (v: boolean) => void;
  setLeftPanelOpen: (v: boolean) => void;
  setRightPanelOpen: (v: boolean) => void;
  setRunPreviewMode: (m: RunPreviewMode) => void;
  toggleRunPreviewMode: () => void;

  replaceProfile: (p: ProfilePart) => void;
  pushProfile: (p: ProfilePart) => void;
  undoProfile: () => void;
  redoProfile: () => void;
  newProfile: () => void;
  loadDemoProfile: () => void;
  setProfileField: (patch: Partial<ProfilePart>) => void;
  updateSeg: (id: string, patch: { length?: number; bendAngle?: number; label?: string }) => void;
  addSeg: () => void;
  removeSeg: (id: string) => void;
  toggleProfileView: () => void;

  replaceTile: (t: TileModule) => void;
  pushTile: (t: TileModule) => void;
  undoTile: () => void;
  redoTile: () => void;
  newTile: () => void;
  loadDemoTile: () => void;
  setTileField: (patch: Partial<TileModule>) => void;
  setTileLayout: (patch: Partial<TileLayout>) => void;
  toggleTileView: () => void;

  /** Unified undo/redo/new/demo for active product */
  undo: () => void;
  redo: () => void;
  newProduct: () => void;
  loadDemo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
}

const blankProfile = createBlankProfile();
const demoTile = createDemoTile();

export const useAppStore = create<AppState>((set, get) => ({
  productKind: 'flashing',

  profile: blankProfile,
  profileHistory: [blankProfile],
  profileHistoryIndex: 0,

  tile: demoTile,
  tileHistory: [demoTile],
  tileHistoryIndex: 0,
  tileLayout: defaultTileLayout(),

  step: 'draw',
  centerView: '2d',
  showGrid: true,
  showEdges: true,
  leftPanelOpen: true,
  rightPanelOpen: true,
  runPreviewMode: 'short',

  setProductKind: (productKind) =>
    set({
      productKind,
      step: 'draw',
      centerView: productKind === 'tile' ? '3d' : '2d',
    }),
  setStep: (step) => {
    if (step === 'draw') set({ step, centerView: get().productKind === 'tile' ? '2d' : '2d' });
    else if (step === 'check') set({ step, centerView: '3d' });
    else set({ step });
  },
  setCenterView: (centerView) => set({ centerView }),
  setShowGrid: (v) => set({ showGrid: v }),
  setShowEdges: (v) => set({ showEdges: v }),
  setLeftPanelOpen: (v) => set({ leftPanelOpen: v }),
  setRightPanelOpen: (v) => set({ rightPanelOpen: v }),
  setRunPreviewMode: (runPreviewMode) => set({ runPreviewMode }),
  toggleRunPreviewMode: () =>
    set({ runPreviewMode: get().runPreviewMode === 'short' ? 'full' : 'short' }),

  replaceProfile: (p) =>
    set({ profile: p, profileHistory: [p], profileHistoryIndex: 0 }),
  pushProfile: (p) => {
    const { profileHistory, profileHistoryIndex } = get();
    const next = profileHistory.slice(0, profileHistoryIndex + 1);
    next.push(p);
    const capped = next.length > 80 ? next.slice(next.length - 80) : next;
    set({ profile: p, profileHistory: capped, profileHistoryIndex: capped.length - 1 });
  },
  undoProfile: () => {
    const { profileHistory, profileHistoryIndex } = get();
    if (profileHistoryIndex > 0) {
      const i = profileHistoryIndex - 1;
      set({ profileHistoryIndex: i, profile: profileHistory[i] });
    }
  },
  redoProfile: () => {
    const { profileHistory, profileHistoryIndex } = get();
    if (profileHistoryIndex < profileHistory.length - 1) {
      const i = profileHistoryIndex + 1;
      set({ profileHistoryIndex: i, profile: profileHistory[i] });
    }
  },
  newProfile: () => {
    const p = createBlankProfile();
    set({ profile: p, profileHistory: [p], profileHistoryIndex: 0, step: 'draw', centerView: '2d' });
  },
  loadDemoProfile: () => {
    const p = createDemoProfile();
    set({ profile: p, profileHistory: [p], profileHistoryIndex: 0, step: 'draw', centerView: '2d' });
  },
  setProfileField: (patch) => {
    const { profile, pushProfile } = get();
    pushProfile({ ...profile, ...patch });
  },
  updateSeg: (id, patch) => {
    const { profile, pushProfile } = get();
    pushProfile(updateSegment(profile, id, patch));
  },
  addSeg: () => {
    const { profile, pushProfile } = get();
    pushProfile(addSegment(profile));
  },
  removeSeg: (id) => {
    const { profile, pushProfile } = get();
    pushProfile(removeSegment(profile, id));
  },
  toggleProfileView: () => {
    const { profile, pushProfile } = get();
    pushProfile({
      ...profile,
      viewMode: profile.viewMode === 'folded' ? 'unfolded' : 'folded',
    });
  },

  replaceTile: (t) => set({ tile: t, tileHistory: [t], tileHistoryIndex: 0 }),
  pushTile: (t) => {
    const { tileHistory, tileHistoryIndex } = get();
    const next = tileHistory.slice(0, tileHistoryIndex + 1);
    next.push(t);
    const capped = next.length > 80 ? next.slice(next.length - 80) : next;
    set({ tile: t, tileHistory: capped, tileHistoryIndex: capped.length - 1 });
  },
  undoTile: () => {
    const { tileHistory, tileHistoryIndex } = get();
    if (tileHistoryIndex > 0) {
      const i = tileHistoryIndex - 1;
      set({ tileHistoryIndex: i, tile: tileHistory[i] });
    }
  },
  redoTile: () => {
    const { tileHistory, tileHistoryIndex } = get();
    if (tileHistoryIndex < tileHistory.length - 1) {
      const i = tileHistoryIndex + 1;
      set({ tileHistoryIndex: i, tile: tileHistory[i] });
    }
  },
  newTile: () => {
    const t = createDefaultTile();
    set({ tile: t, tileHistory: [t], tileHistoryIndex: 0, step: 'draw', centerView: '2d' });
  },
  loadDemoTile: () => {
    const t = createDemoTile();
    set({ tile: t, tileHistory: [t], tileHistoryIndex: 0, step: 'draw', centerView: '3d' });
  },
  setTileField: (patch) => {
    const { tile, pushTile } = get();
    pushTile({ ...tile, ...patch });
  },
  setTileLayout: (patch) => {
    const { tileLayout } = get();
    set({ tileLayout: { ...tileLayout, ...patch } });
  },
  toggleTileView: () => {
    const { tile, pushTile } = get();
    pushTile({
      ...tile,
      viewMode: tile.viewMode === 'folded' ? 'unfolded' : 'folded',
    });
  },

  undo: () => {
    const s = get();
    if (s.productKind === 'tile') s.undoTile();
    else s.undoProfile();
  },
  redo: () => {
    const s = get();
    if (s.productKind === 'tile') s.redoTile();
    else s.redoProfile();
  },
  newProduct: () => {
    const s = get();
    if (s.productKind === 'tile') s.newTile();
    else s.newProfile();
  },
  loadDemo: () => {
    const s = get();
    if (s.productKind === 'tile') s.loadDemoTile();
    else s.loadDemoProfile();
  },
  canUndo: () => {
    const s = get();
    return s.productKind === 'tile'
      ? s.tileHistoryIndex > 0
      : s.profileHistoryIndex > 0;
  },
  canRedo: () => {
    const s = get();
    return s.productKind === 'tile'
      ? s.tileHistoryIndex < s.tileHistory.length - 1
      : s.profileHistoryIndex < s.profileHistory.length - 1;
  },
}));
