import { KeyboardEvent, MouseEvent, useCallback, useEffect, useState } from 'react';

type ArmedListener = (id: string | null) => void;

let currentArmedBlockId: string | null = null;
let lastPointerType: string = '';
let listenersInitialized = false;
const listeners = new Set<ArmedListener>();

function notifyArmed(nextId: string | null) {
  if (currentArmedBlockId === nextId) return;
  currentArmedBlockId = nextId;
  listeners.forEach((listener) => listener(nextId));
}

export function clearArmedBlock() {
  notifyArmed(null);
}

function isCoarseTouchInteraction(): boolean {
  if (lastPointerType === 'touch' || lastPointerType === 'pen') {
    return true;
  }
  if (lastPointerType === 'mouse') {
    return false;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(hover: none), (pointer: coarse)').matches;
  }
  return false;
}

function ensureGlobalTouchBlockListeners() {
  if (listenersInitialized || typeof window === 'undefined') return;
  listenersInitialized = true;

  window.addEventListener(
    'pointerdown',
    (event) => {
      lastPointerType = event.pointerType || '';
      if (!currentArmedBlockId) return;
      const target = event.target as HTMLElement | null;
      const blockEl = target?.closest<HTMLElement>('[data-pfd-block]');
      const blockId = blockEl?.dataset.pfdBlock ?? null;
      if (blockId !== currentArmedBlockId) {
        notifyArmed(null);
      }
    },
    { passive: true, capture: true }
  );

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && currentArmedBlockId) {
      notifyArmed(null);
    }
  });
}

/**
 * Provides desktop 1-click hover underline + mobile/touch 2-tap block preview ("tap once to select & underline, tap again to open").
 * NOTE: Never use on top navbar items.
 */
export function useTouchBlockPreview(routeKey?: string) {
  const [armedId, setArmedId] = useState<string | null>(() => currentArmedBlockId);

  useEffect(() => {
    ensureGlobalTouchBlockListeners();
    const sync: ArmedListener = (id) => setArmedId(id);
    listeners.add(sync);
    setArmedId(currentArmedBlockId);
    return () => {
      listeners.delete(sync);
    };
  }, []);

  useEffect(() => {
    if (routeKey !== undefined) {
      notifyArmed(null);
    }
  }, [routeKey]);

  const handleBlockAction = useCallback(
    (
      blockId: string,
      onConfirm: () => void,
      event?: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>
    ) => {
      const isKeyboard = Boolean(event && 'key' in event);
      if (!isKeyboard && isCoarseTouchInteraction() && currentArmedBlockId !== blockId) {
        event?.preventDefault();
        event?.stopPropagation();
        notifyArmed(blockId);
        return false;
      }
      notifyArmed(null);
      onConfirm();
      return true;
    },
    []
  );

  const handleExternalLinkAction = useCallback(
    (blockId: string, event: MouseEvent<HTMLAnchorElement>) => {
      if (isCoarseTouchInteraction() && currentArmedBlockId !== blockId) {
        event.preventDefault();
        event.stopPropagation();
        notifyArmed(blockId);
        return false;
      }
      notifyArmed(null);
      return true;
    },
    []
  );

  return {
    armedId,
    isArmed: (blockId: string) => armedId === blockId,
    handleBlockAction,
    handleExternalLinkAction,
    clearArmedBlock,
  };
}
