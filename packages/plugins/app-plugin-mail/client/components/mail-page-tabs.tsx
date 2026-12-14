import { useRef, type KeyboardEvent, type ReactElement } from 'react';

import { cn } from '../lib/utils.js';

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

/**
 * A row of tabs that scrolls sideways on a narrow screen instead of wrapping. Only the selected tab is in the tab
 * order; the arrow keys, Home and End move between tabs and select the one they reach.
 */
export function MailPageTabs<TKey extends string>({
  label,
  tabs,
  value,
  onChange,
}: {
  readonly label: string;
  readonly tabs: readonly MailPageTab<TKey>[];
  readonly value: TKey;
  readonly onChange: (key: TKey) => void;
}): ReactElement {
  const buttons = useRef(new Map<TKey, HTMLButtonElement>());
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = tabs.findIndex((tab) => tab.key === value);
    const last = tabs.length - 1;
    const target =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? index >= last
          ? 0
          : index + 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
          ? index <= 0
            ? last
            : index - 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : undefined;
    if (target === undefined || !tabs[target]) return;
    event.preventDefault();
    const key = tabs[target].key;
    onChange(key);
    buttons.current.get(key)?.focus();
  };
  return (
    <div
      aria-label={label}
      className='-mx-1 flex max-w-full gap-1 overflow-x-auto border-b px-1'
      onKeyDown={onKeyDown}
      role='tablist'
    >
      {tabs.map((tab) => {
        const selected = tab.key === value;
        return (
          <button
            aria-selected={selected}
            className={cn(
              '-mb-px inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
              selected
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
            id={`mail-tab-${tab.key}`}
            key={tab.key}
            onClick={() => onChange(tab.key)}
            ref={(element) => {
              if (element) buttons.current.set(tab.key, element);
              else buttons.current.delete(tab.key);
            }}
            role='tab'
            tabIndex={selected ? 0 : -1}
            type='button'
          >
            {tab.label}
            {tab.count ? (
              <span
                className={cn(
                  'rounded-full px-1.5 text-xs tabular-nums leading-5',
                  countToneClasses[tab.countTone ?? 'neutral'],
                )}
                data-slot='mail-tab-count'
              >
                {tab.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
