import { useEffect, useRef, type ReactElement, type ReactNode } from 'react';

import { cn } from '../lib/utils.js';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs.js';

export interface MailPageTab<TKey extends string> {
  readonly key: TKey;
  readonly label: string;
  /** A count shown beside the label, such as the items that need attention; hidden when absent or zero. */
  readonly count?: number;
  readonly countTone?: 'neutral' | 'warning' | 'danger';
}

const countToneClasses = {
  neutral: 'bg-muted text-muted-foreground',
  warning: 'bg-(--status-warning-background) text-(--status-warning)',
  danger: 'bg-destructive/10 text-destructive',
} as const;

const MOVE_KEYS: readonly string[] = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];

/**
 * A page's tabs, scrolling sideways on a narrow screen instead of wrapping. The arrow keys, Home and End select the tab
 * they reach. Give the selected tab's content as `children` to have it announced as that tab's panel.
 */
export function MailPageTabs<TKey extends string>({
  label,
  tabs,
  value,
  onChange,
  children,
}: {
  readonly label: string;
  readonly tabs: readonly MailPageTab<TKey>[];
  readonly value: TKey;
  readonly onChange: (key: TKey) => void;
  readonly children?: ReactNode;
}): ReactElement {
  // Selecting on any focus (`activateOnFocus`) would select a tab again when a refused change returns the focus to it.
  const moving = useRef(false);
  const selected = useRef<HTMLButtonElement>(null);
  const counts = tabs.map((tab) => tab.count ?? 0).join();
  // On a narrow screen the selected tab may be scrolled out, such as when a link opens the last one or counts arrive.
  useEffect(() => {
    selected.current?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }, [counts, value]);
  return (
    <Tabs
      className='min-w-0 gap-6'
      onValueChange={(next) => onChange(next as TKey)}
      value={value}
    >
      {/* The padding leaves room for the focus ring, which the scrolling would cut off. */}
      <div className='-m-1 min-w-0 overflow-x-auto p-1'>
        <TabsList
          aria-label={label}
          className='min-w-max'
          onKeyDownCapture={(event) => {
            moving.current = MOVE_KEYS.includes(event.key);
          }}
          onPointerDownCapture={() => {
            moving.current = false;
          }}
          variant='line'
        >
          {tabs.map((tab) => (
            <TabsTrigger
              id={`mail-tab-${tab.key}`}
              key={tab.key}
              ref={tab.key === value ? selected : undefined}
              onFocus={() => {
                if (!moving.current) return;
                moving.current = false;
                if (tab.key !== value) onChange(tab.key);
              }}
              value={tab.key}
            >
              {tab.label}
              {tab.count ? (
                <span
                  className={cn(
                    'rounded-full px-1.5 text-xs tabular-nums',
                    countToneClasses[tab.countTone ?? 'neutral'],
                  )}
                  data-slot='mail-tab-count'
                >
                  {tab.count}
                </span>
              ) : null}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      {children === undefined ? null : (
        <TabsContent className='min-w-0' value={value}>
          {children}
        </TabsContent>
      )}
    </Tabs>
  );
}
