import type { ComponentType, ReactNode } from 'react';

/** The frame an ejected page supplies around the built-in controls and body. */
export interface PageLayoutProps {
  readonly actions?: ReactNode;
  readonly children: ReactNode;
}

/** Allows a copy to place the built-in actions in its own layout. */
export type PageLayoutComponent = ComponentType<PageLayoutProps>;
