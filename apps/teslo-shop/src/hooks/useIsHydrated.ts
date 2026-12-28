'use client';

import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

// Keep persisted-store UI hidden during SSR and the matching hydration render.
export const useIsHydrated = () => useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
