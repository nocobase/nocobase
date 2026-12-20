/**
 * The card of the designer's flow tab (ui.md 5.4): a switch between its views (the diagram, the node list, and in
 * Approvals Pro the events and the code), a hint about the view, and the view with the chosen step's panel beside it
 * or under it.
 */
import { cn } from 'cn';
import type { ReactElement, ReactNode, RefObject } from 'react';

import { Tabs, TabsList, TabsTrigger } from '#components/ui/tabs';
import { DETAIL_COLUMNS_STYLE } from './workspace.js';

export interface FlowWorkspaceView<T extends string = string> {
  readonly value: T;
  readonly icon: ReactNode;
  readonly label: string;
}

export interface FlowWorkspaceProps<T extends string = string> {
  /** The card's accessible name, the tab's title. */
  readonly label: string;
  /** Measures the card, to decide whether the panel fits beside the view. */
  readonly workspace?: RefObject<HTMLElement | null>;
  readonly views: readonly FlowWorkspaceView<T>[];
  readonly view: T;
  readonly onView: (view: T) => void;
  readonly hint?: ReactNode;
  /** Shown at the end of the view switch's row, such as a search. */
  readonly tools?: ReactNode;
  /** The chosen step's panel; none leaves the view the whole width. */
  readonly panel?: ReactNode;
  /** The panel sits beside the view rather than under it. */
  readonly beside?: boolean;
  readonly children: ReactNode;
}

export function FlowWorkspace<T extends string = string>({
  label,
  workspace,
  views,
  view,
  onView,
  hint,
  tools,
  panel,
  beside = true,
  children,
}: FlowWorkspaceProps<T>): ReactElement {
  return (
    <section
      ref={workspace}
      aria-label={label}
      className='flex min-w-0 flex-col overflow-hidden rounded-xl bg-card text-card-foreground ring-1 ring-foreground/10'
    >
      <div className='flex flex-wrap items-center gap-2 border-b px-3 py-2.5'>
        <Tabs value={view} onValueChange={(next) => onView(next as T)}>
          <TabsList>
            {views.map((entry) => (
              <TabsTrigger key={entry.value} value={entry.value}>
                {entry.icon}
                {entry.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {hint ? (
          <span className='text-xs text-muted-foreground max-md:hidden'>
            {hint}
          </span>
        ) : null}
        <span aria-hidden className='flex-1' />
        {tools}
      </div>
      <div
        className='grid min-w-0'
        style={panel && beside ? DETAIL_COLUMNS_STYLE : undefined}
      >
        <div
          className={cn(
            'min-w-0',
            panel && beside && 'max-h-[calc(100dvh-10rem)] overflow-auto',
          )}
        >
          {children}
        </div>
        {panel ? (
          <div
            className={cn(
              'min-w-0 overflow-auto',
              beside
                ? 'sticky top-0 max-h-[calc(100dvh-10rem)] border-l'
                : 'border-t',
            )}
          >
            {panel}
          </div>
        ) : null}
      </div>
    </section>
  );
}
