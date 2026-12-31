/**
 * The color scheme and theme choices drawn as the Default template's Preferences page draws them
 * (`client/pages/me/appearance.tsx`), so the defaults set here and the choices each person makes look the same. Keep
 * the two in step.
 */
import { Radio as RadioPrimitive } from '@base-ui/react/radio';
import { Check } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import { cn } from 'cn';

/** One radio option drawn as a card: a picture of the choice above its name and a check mark. */
export function ChoiceCard({
  value,
  preview,
  children,
}: {
  readonly value: string;
  readonly preview: ReactNode;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <RadioPrimitive.Root
      value={value}
      data-choice={value}
      className='group/choice flex min-w-0 cursor-pointer flex-col gap-2.5 rounded-lg border bg-card p-2.5 text-start outline-none transition-colors hover:bg-hover focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:border-primary data-checked:ring-1 data-checked:ring-primary data-disabled:cursor-not-allowed data-disabled:opacity-50'
    >
      {preview}
      <span className='flex min-w-0 items-center justify-between gap-2'>
        <span className='flex min-w-0 items-center gap-1.5 text-sm font-semibold'>
          {children}
        </span>
        <span
          aria-hidden='true'
          className='flex size-4 shrink-0 items-center justify-center rounded-full border border-input text-primary-foreground group-data-checked/choice:border-primary group-data-checked/choice:bg-primary'
        >
          <Check className='hidden size-3 stroke-3 group-data-checked/choice:block' />
        </span>
      </span>
    </RadioPrimitive.Root>
  );
}

// The color scheme pictures show each scheme whatever scheme the page is in, so their neutral colors are fixed
// rather than tokens, the light and dark backgrounds, surfaces and lines of the Default template's presets, and their
// brand color is the theme's in that scheme (`useThemeColors`).
const MODE_PANES = {
  light: {
    ground: 'bg-[#fafafa]',
    surface: 'border-[#e4e4e7] bg-white',
    line: 'bg-[#e4e4e7]',
    brand: 'bg-(--preview-light-primary,var(--primary))',
  },
  dark: {
    ground: 'bg-[#1c1c1e]',
    surface: 'border-white/10 bg-[#27272a]',
    line: 'bg-[#3f3f46]',
    brand: 'bg-(--preview-dark-primary,var(--primary))',
  },
} as const;

export function ModeThumbnail({
  mode,
}: {
  readonly mode: 'system' | 'light' | 'dark';
}): ReactElement {
  return (
    <span
      aria-hidden='true'
      className='flex h-14 overflow-hidden rounded-md border border-foreground/10'
    >
      {mode === 'system' ? (
        <>
          <ModePane pane='light' />
          <ModePane pane='dark' />
        </>
      ) : (
        <ModePane pane={mode} />
      )}
    </span>
  );
}

function ModePane({ pane }: { readonly pane: 'light' | 'dark' }): ReactElement {
  const colors = MODE_PANES[pane];
  return (
    <span className={cn('flex flex-1 gap-1.5 p-1.5', colors.ground)}>
      <span
        className={cn(
          'flex w-4.5 flex-col gap-1 rounded-sm border p-1',
          colors.surface,
        )}
      >
        <span className={cn('h-1.5 rounded-xs', colors.brand)} />
        <span className={cn('h-1 rounded-xs', colors.line)} />
        <span className={cn('h-1 rounded-xs', colors.line)} />
      </span>
      <span className='flex flex-1 flex-col gap-1'>
        <span className={cn('h-1.5 w-3/5 rounded-xs', colors.brand)} />
        <span
          className={cn(
            'flex flex-1 flex-col gap-1 rounded-sm border px-1 py-1',
            colors.surface,
          )}
        >
          <span className={cn('h-1 w-11/12 rounded-xs', colors.line)} />
          <span className={cn('h-1 w-2/3 rounded-xs', colors.line)} />
        </span>
      </span>
    </span>
  );
}

const PREVIEW_ROWS = [0, 1, 2, 3, 4, 5];

/**
 * A miniature page in the preset's own tokens: an application styles `.theme-preview[data-theme]` with each preset's
 * colors in the current scheme and its spacing, as the Default template does, so the number of rows that fit the
 * fixed-size picture shows how dense the preset is.
 */
export function PresetPreview({
  preset,
}: {
  readonly preset: string;
}): ReactElement {
  return (
    <span
      aria-hidden='true'
      data-theme={preset}
      className='theme-preview grid h-[6.75rem] grid-cols-[2.75rem_minmax(0,1fr)] overflow-hidden rounded-md border border-foreground/10 bg-background'
    >
      <span className='flex flex-col gap-(--preview-gap,0.375rem) border-e bg-card p-(--preview-pad,0.5rem)'>
        <span className='h-[0.4375rem] shrink-0 rounded-xs border-s-[0.15rem] border-primary bg-accent' />
        <span className='h-[0.4375rem] shrink-0 rounded-xs bg-muted' />
        <span className='h-[0.4375rem] shrink-0 rounded-xs bg-muted' />
        <span className='h-[0.4375rem] shrink-0 rounded-xs bg-muted' />
      </span>
      <span className='flex min-w-0 flex-col gap-(--preview-gap,0.375rem) overflow-hidden p-(--preview-pad,0.5rem)'>
        <span className='flex shrink-0 items-center justify-between gap-2'>
          <span className='h-2 w-1/2 rounded-xs bg-foreground/70' />
          <span className='h-(--preview-row,1rem) w-9 shrink-0 rounded-sm bg-primary' />
        </span>
        <span className='flex min-h-0 flex-col overflow-hidden rounded-sm border bg-card'>
          {PREVIEW_ROWS.map((row) => (
            <span
              key={row}
              className='flex h-(--preview-row,1rem) shrink-0 items-center justify-between gap-2 border-b px-1.5 last:border-b-0'
            >
              <span className='h-[0.3125rem] w-2/5 rounded-xs bg-muted-foreground/45' />
              <span className='h-[0.3125rem] w-1/4 rounded-xs bg-muted' />
              <span className='h-[0.4375rem] w-[1.125rem] rounded-full bg-accent' />
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}

/**
 * The sidebar styles in miniature, in the light scheme's colors: against the edge (a bordered column), floating
 * (a card held off every edge) and inset (the sidebar on the ground, the page a raised card beside it).
 */
export function SidebarThumbnail({
  variant,
}: {
  readonly variant: 'sidebar' | 'floating' | 'inset';
}): ReactElement {
  const colors = MODE_PANES.light;
  const nav = (
    <>
      <span className={cn('h-1 w-full rounded-xs', colors.brand)} />
      <span className={cn('h-1 w-3/4 rounded-xs', colors.line)} />
      <span className={cn('h-1 w-3/4 rounded-xs', colors.line)} />
    </>
  );
  const page = (
    <>
      <span className={cn('h-1.5 w-2/5 shrink-0 rounded-xs', colors.line)} />
      <span
        className={cn('flex-1 rounded-sm border', colors.surface)}
        aria-hidden='true'
      />
    </>
  );
  return (
    <span
      aria-hidden='true'
      data-sidebar-thumbnail={variant}
      className={cn(
        'flex h-14 overflow-hidden rounded-md border border-foreground/10',
        colors.ground,
        variant === 'sidebar' ? '' : 'gap-1.5 p-1.5',
      )}
    >
      <span
        className={cn(
          'flex w-7 shrink-0 flex-col gap-1 p-1.5',
          variant === 'sidebar' && 'border-r border-[#e4e4e7] bg-white',
          variant === 'floating' && 'rounded-sm border shadow-xs',
          variant === 'floating' && colors.surface,
        )}
      >
        {nav}
      </span>
      <span
        className={cn(
          'flex min-w-0 flex-1 flex-col gap-1',
          variant === 'inset'
            ? cn('rounded-sm border p-1.5 shadow-xs', colors.surface)
            : variant === 'sidebar'
              ? 'p-1.5'
              : '',
        )}
      >
        {page}
      </span>
    </span>
  );
}
