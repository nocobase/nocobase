/**
 * The application shell in miniature, drawn from the values the form shows, in a browser window whose tab carries the
 * icon and the title. Either scheme can be looked at whatever scheme the page itself is in, so its neutral colors are the
 * Default template's own, fixed rather than tokens, and its brand colors the theme's in that scheme (`useThemeColors`).
 */
import { Bell, Globe, Settings } from 'lucide-react';
import { cn } from 'cn';
import {
  useState,
  useSyncExternalStore,
  type ReactElement,
  type ReactNode,
} from 'react';

import { StatusBadge } from '#components/status-badge';
import {
  Card as UiCard,
  CardContent,
  CardHeader,
  CardTitle,
} from '#components/ui/card';

import type { Translate } from '../../lib/format.js';
import { imageSrc, type ResolvedLogo } from './brand-images.js';
import { BrandMark } from './brand-mark.js';

/** The Default template's light and dark page, surfaces, lines and text, and the theme's brand in each scheme. */
const PALETTES = {
  light: {
    chrome: 'bg-[#f4f4f5] border-[#e4e4e7]',
    tab: 'bg-white text-[#18181b] border-[#e4e4e7]',
    dots: 'bg-[#d4d4d8]',
    ground: 'bg-[#fafafa] text-[#18181b]',
    surface: 'bg-white',
    line: 'border-[#e4e4e7]',
    bar: 'bg-[#e4e4e7]',
    brand: 'bg-(--preview-light-primary,var(--primary))',
    brandText:
      'text-(--preview-light-primary-foreground,var(--primary-foreground))',
    muted: 'text-[#71717a]',
    watermark: 'text-(--preview-light-primary,var(--primary))',
  },
  dark: {
    chrome: 'bg-[#18181b] border-white/10',
    tab: 'bg-[#27272a] text-[#fafafa] border-white/10',
    dots: 'bg-[#3f3f46]',
    ground: 'bg-[#1c1c1e] text-[#fafafa]',
    surface: 'bg-[#27272a]',
    line: 'border-white/10',
    bar: 'bg-[#3f3f46]',
    brand: 'bg-(--preview-dark-primary,var(--primary))',
    brandText:
      'text-(--preview-dark-primary-foreground,var(--primary-foreground))',
    muted: 'text-[#a1a1aa]',
    watermark: 'text-(--preview-dark-primary,var(--primary))',
  },
} as const;

/** The color scheme a `system` choice shows on this browser. */
function useSystemDark(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia?.('(prefers-color-scheme: dark)');
      query?.addEventListener('change', onChange);
      return () => query?.removeEventListener('change', onChange);
    },
    () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false,
    () => false,
  );
}

export function Preview({
  title,
  favicon,
  scheme,
  theme,
  sidebar,
  entry,
  footerTitle,
  footerSubtitle,
  watermark,
  logo: logos,
  unsaved,
  t,
}: {
  readonly title: string;
  readonly favicon: string;
  readonly scheme: string;
  readonly theme: string;
  readonly sidebar: string;
  readonly entry: string;
  readonly footerTitle: string;
  readonly footerSubtitle: string;
  /** `builtin` for the NocoBase watermark, an image address, or undefined for none. */
  readonly watermark: string | undefined;
  readonly logo: ResolvedLogo | undefined;
  readonly unsaved: boolean;
  readonly t: Translate;
}): ReactElement {
  const systemDark = useSystemDark();
  const schemeDark = scheme === 'dark' || (scheme === 'system' && systemDark);
  // The scheme looked at follows the default color scheme until someone picks one here, and again whenever the default
  // changes, even back to a value it had when the pick was made.
  const [picked, setPicked] = useState<boolean>();
  const [pickedOver, setPickedOver] = useState(scheme);
  if (pickedOver !== scheme) {
    setPickedOver(scheme);
    setPicked(undefined);
  }
  const dark = picked ?? schemeDark;
  const [collapsed, setCollapsed] = useState(false);
  const colors = PALETTES[dark ? 'dark' : 'light'];
  const name = title || 'NocoBase';
  const compact = theme === 'compact';
  const gap = compact ? 'gap-1' : 'gap-1.5';
  const side =
    sidebar === 'floating'
      ? cn('m-1.5 rounded-lg border shadow-sm', colors.line, colors.surface)
      : sidebar === 'inset'
        ? ''
        : cn('border-r', colors.line, colors.surface);
  const main =
    sidebar === 'inset'
      ? cn(
          'my-1.5 mr-1.5 rounded-lg border shadow-sm',
          colors.line,
          colors.surface,
        )
      : '';
  const brandImage = logos
    ? collapsed
      ? dark
        ? logos.markDark
        : logos.mark
      : dark
        ? logos.dark
        : logos.light
    : '';
  return (
    <UiCard
      role='region'
      aria-label={t('clientPanel.preview.label')}
      className='gap-0 py-0'
    >
      <CardHeader className='flex flex-wrap items-center gap-2 border-b py-3'>
        <CardTitle className='text-sm font-semibold'>
          <h3>{t('clientPanel.preview.label')}</h3>
        </CardTitle>
        {unsaved && (
          <StatusBadge tone='info'>
            {t('clientPanel.preview.unsaved')}
          </StatusBadge>
        )}
      </CardHeader>
      <CardContent className='space-y-3 py-4'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <Toggle
            label={t('clientPanel.preview.scheme')}
            options={[
              {
                value: false,
                title: t('clientPanel.appearance.schemes.light.title'),
              },
              {
                value: true,
                title: t('clientPanel.appearance.schemes.dark.title'),
              },
            ]}
            value={dark}
            onChange={setPicked}
          />
          <Toggle
            label={t('clientPanel.preview.sidebar')}
            options={[
              { value: false, title: t('clientPanel.preview.expanded') },
              { value: true, title: t('clientPanel.preview.collapsed') },
            ]}
            value={collapsed}
            onChange={setCollapsed}
          />
        </div>
        <figure
          aria-label={t('clientPanel.preview.label')}
          data-preview
          data-scheme={dark ? 'dark' : 'light'}
          data-sidebar={sidebar}
          data-collapsed={collapsed || undefined}
          data-entry={entry}
          data-theme={theme}
          className={cn(
            'overflow-hidden rounded-lg border text-xs',
            colors.line,
          )}
        >
          <div
            className={cn(
              'flex items-end gap-2 border-b px-2 pt-1.5',
              colors.chrome,
            )}
          >
            <span className='flex gap-1 pb-2' aria-hidden>
              {[0, 1, 2].map((dot) => (
                <span
                  key={dot}
                  className={cn('size-1.5 rounded-full', colors.dots)}
                />
              ))}
            </span>
            <span
              data-preview-tab
              className={cn(
                '-mb-px flex max-w-44 min-w-0 items-center gap-1.5 rounded-t-md border border-b-0 px-2 py-1',
                colors.tab,
              )}
            >
              <TabIcon src={imageSrc(favicon)} />
              <span className='truncate' data-preview-tab-title>
                {name}
              </span>
            </span>
          </div>
          <div
            className={cn('relative flex h-52 overflow-hidden', colors.ground)}
          >
            <aside
              className={cn(
                'flex shrink-0 flex-col p-2',
                collapsed ? 'w-11 items-center' : 'w-36',
                gap,
                side,
              )}
            >
              <div className='flex h-6 min-w-0 items-center pb-1'>
                <Brand
                  key={brandImage}
                  src={imageSrc(brandImage)}
                  name={name}
                  collapsed={collapsed}
                  colors={colors}
                />
              </div>
              <span
                className={cn(
                  'h-2 rounded opacity-80',
                  colors.brand,
                  collapsed ? 'w-5' : 'w-4/5',
                )}
              />
              <span
                className={cn(
                  'h-2 rounded',
                  colors.bar,
                  collapsed ? 'w-5' : 'w-3/5',
                )}
              />
              <span
                className={cn(
                  'h-2 rounded',
                  colors.bar,
                  collapsed ? 'w-5' : 'w-2/3',
                )}
              />
              <div
                className={cn(
                  'mt-auto min-w-0 space-y-1',
                  collapsed && 'flex flex-col items-center',
                )}
              >
                {entry === 'sidebar' && (
                  <span className={cn('flex items-center gap-1', colors.muted)}>
                    <Settings className='size-3 shrink-0' aria-hidden />
                    {!collapsed && t('clientPanel.preview.settings')}
                  </span>
                )}
                {footerTitle && !collapsed && (
                  <span
                    className={cn('block min-w-0 border-t pt-1', colors.line)}
                    data-preview-footer
                  >
                    <span className='block truncate font-medium'>
                      {footerTitle}
                    </span>
                    {footerSubtitle && (
                      <span className={cn('block truncate', colors.muted)}>
                        {footerSubtitle}
                      </span>
                    )}
                  </span>
                )}
              </div>
            </aside>
            <div className={cn('flex min-w-0 flex-1 flex-col', main)}>
              <div
                className={cn(
                  'flex items-center justify-end gap-1.5 border-b px-2 py-1.5',
                  colors.line,
                )}
              >
                <Bell className={cn('size-3', colors.muted)} aria-hidden />
                {entry === 'header' && (
                  <span
                    className={cn(
                      'flex items-center gap-1 rounded-full border px-1.5',
                      colors.line,
                    )}
                  >
                    <Settings className='size-3' aria-hidden />
                    {t('clientPanel.preview.inHeader')}
                  </span>
                )}
                <span
                  className={cn('size-4 rounded-full opacity-70', colors.brand)}
                />
              </div>
              <div className={cn('grid flex-1 grid-cols-3 p-2', gap)}>
                {[0, 1, 2].map((index) => (
                  <span
                    key={index}
                    className={cn(
                      'rounded border',
                      colors.line,
                      colors.surface,
                    )}
                  />
                ))}
              </div>
            </div>
            {watermark === 'builtin' ? (
              <span
                data-preview-watermark='builtin'
                className={cn(
                  'pointer-events-none absolute top-8 right-3 w-24 opacity-[0.07]',
                  colors.watermark,
                )}
              >
                <BrandMark className='w-full' />
              </span>
            ) : watermark ? (
              <WatermarkImage src={imageSrc(watermark)} />
            ) : null}
          </div>
        </figure>
      </CardContent>
    </UiCard>
  );
}

/** An image of the application's own as the shell's `BrandWatermark` draws it, left out when it does not load. */
function WatermarkImage({
  src,
}: {
  readonly src: string;
}): ReactElement | null {
  const [failed, setFailed] = useState<string>();
  if (failed === src) return null;
  return (
    <img
      src={src}
      alt=''
      aria-hidden='true'
      draggable={false}
      data-preview-watermark='image'
      onError={() => setFailed(src)}
      className='pointer-events-none absolute top-8 right-3 size-24 object-contain object-right-top opacity-[0.12] select-none'
    />
  );
}

/**
 * The sidebar's brand as the shell's `AppBrand` draws it: the whole logo when expanded and the mark when collapsed;
 * without one, or when it does not load, the application's name, or its initial.
 */
function Brand({
  src,
  name,
  collapsed,
  colors,
}: {
  readonly src: string;
  readonly name: string;
  readonly collapsed: boolean;
  readonly colors: (typeof PALETTES)[keyof typeof PALETTES];
}): ReactElement {
  const [failed, setFailed] = useState(false);
  if (src && !failed)
    return (
      <img
        src={src}
        alt={name}
        data-preview-logo
        className={
          collapsed ? 'size-6 object-contain' : 'h-5 max-w-full object-contain'
        }
        onError={() => setFailed(true)}
      />
    );
  return collapsed ? (
    <span
      data-preview-title
      className={cn(
        'flex size-6 items-center justify-center rounded-md text-xs font-semibold',
        colors.brand,
        colors.brandText,
      )}
    >
      {Array.from(name.trim())[0]?.toUpperCase()}
    </span>
  ) : (
    <span className='truncate text-sm font-semibold' data-preview-title>
      {name}
    </span>
  );
}

/** The browser tab's icon; the browser's own blank page icon when none is set or it does not load. */
function TabIcon({ src }: { readonly src: string }): ReactElement {
  const [failed, setFailed] = useState<string>();
  if (!src || failed === src)
    return <Globe aria-hidden className='size-3 shrink-0 opacity-60' />;
  return (
    <img
      src={src}
      alt=''
      data-preview-favicon
      className='size-3 shrink-0 object-contain'
      onError={() => setFailed(src)}
    />
  );
}

/** Two buttons of which one is pressed, for what the preview shows rather than a setting. */
function Toggle({
  label,
  options,
  value,
  onChange,
}: {
  readonly label: string;
  readonly options: readonly {
    readonly value: boolean;
    readonly title: ReactNode;
  }[];
  readonly value: boolean;
  readonly onChange: (next: boolean) => void;
}): ReactElement {
  return (
    <div
      role='group'
      aria-label={label}
      className='inline-flex gap-0.5 rounded-lg bg-muted p-0.5'
    >
      {options.map((option) => (
        <button
          key={String(option.value)}
          type='button'
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className='h-6 rounded-md px-2.5 text-xs text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-background aria-pressed:font-medium aria-pressed:text-foreground aria-pressed:shadow-xs'
        >
          {option.title}
        </button>
      ))}
    </div>
  );
}
