/**
 * Shared sub-navigation shell for the More settings tab across Community and Approvals Pro:
 * a sticky vertical navigation list on desktop (`md:`) and a compact horizontal switcher on phones.
 */
import { cn } from 'cn';
import type { ReactElement, ReactNode } from 'react';

export interface SettingsNavItem<T extends string = string> {
  readonly key: T;
  readonly label: string;
  readonly icon: ReactElement;
}

export interface SettingsLayoutProps<T extends string = string> {
  readonly items: readonly SettingsNavItem<T>[];
  readonly active: T;
  readonly onSelect: (key: T) => void;
  readonly navLabel: string;
  readonly children: ReactNode;
}

export function SettingsLayout<T extends string>({
  items,
  active,
  onSelect,
  navLabel,
  children,
}: SettingsLayoutProps<T>): ReactElement {
  return (
    <div
      data-slot='approval-settings-layout'
      className='grid min-w-0 items-start gap-4 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-6'
    >
      <nav
        aria-label={navLabel}
        className='flex gap-1 overflow-x-auto rounded-xl border bg-card p-1.5 md:sticky md:top-4 md:flex-col'
      >
        {items.map((item) => {
          const isActive = item.key === active;
          return (
            <button
              key={item.key}
              type='button'
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelect(item.key)}
              className={cn(
                'inline-flex shrink-0 flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none md:flex-none md:justify-start md:text-start md:whitespace-normal',
                isActive
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
              )}
            >
              <span
                aria-hidden
                className='flex shrink-0 items-center [&>svg]:size-4'
              >
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
      <div className='min-w-0'>{children}</div>
    </div>
  );
}
