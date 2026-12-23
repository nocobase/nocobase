import { lazy, Suspense, type ReactElement } from 'react';

import { Skeleton } from './ui/skeleton.js';

// The service provider registers these at startup, on every page; only Personal settings › Notifications shows them.
const Preferences = lazy(async () => ({
  default: (await import('./preferences.js')).PushPreferences,
}));
const MethodStatus = lazy(async () => ({
  default: (await import('./preferences.js')).PushMethodStatus,
}));
const ColumnNote = lazy(async () => ({
  default: (await import('./preferences.js')).PushColumnNote,
}));

export function LazyPushPreferences(): ReactElement {
  return (
    <Suspense fallback={<Skeleton className='h-24 w-full' />}>
      <Preferences />
    </Suspense>
  );
}

export function LazyPushMethodStatus(): ReactElement {
  return (
    <Suspense fallback={null}>
      <MethodStatus />
    </Suspense>
  );
}

export function LazyPushColumnNote(): ReactElement {
  return (
    <Suspense fallback={null}>
      <ColumnNote />
    </Suspense>
  );
}
