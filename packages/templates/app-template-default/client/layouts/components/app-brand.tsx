import { useTranslation } from '@nocobase/i18n/client';
import { useState, type ReactElement } from 'react';
import { Link } from 'react-router';
import { cn } from 'cn';

import { brandImageSrc } from '#lib/brand-image';
import { useShellConfig } from '#lib/shell-config';

export interface AppBrandProps {
  readonly compact?: boolean;
  /** Smaller square mark for pairing beside a workspace header title. */
  readonly size?: 'default' | 'sm';
}

/**
 * The sidebar's brand, linking home: the full logo, or in the collapsed sidebar the square mark, each in its light and
 * dark variant (`client.app.logo`). A logo that fails to load gives way to the application's title, or its initial.
 */
export function AppBrand(inputProps: AppBrandProps): ReactElement {
  const { t } = useTranslation();
  const { compact = false, size = 'default' } = inputProps;
  const { brand } = useShellConfig();
  const { logo, title } = brand;
  const homeLabel = t('navigation.brandHome', {
    defaultValue: '{{title}} home',
    title,
  });

  if (compact && size === 'sm')
    return (
      <Link
        aria-label={homeLabel}
        data-slot='sidebar-header-brand-mark'
        className='inline-flex size-7 shrink-0 items-center justify-center rounded-md text-foreground opacity-85 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring'
        to='/'
      >
        <span className='size-5 shrink-0 overflow-hidden'>
          <ThemedLogo
            alt=''
            className='size-full object-contain'
            dark={logo.markDark}
            fallback={
              <span className='flex size-full items-center justify-center rounded-sm bg-primary text-xs font-semibold text-primary-foreground'>
                {initial(title)}
              </span>
            }
            light={logo.mark}
          />
        </span>
      </Link>
    );

  return (
    <Link
      aria-label={homeLabel}
      className='flex min-w-0 items-center text-foreground'
      to='/'
    >
      {compact ? (
        <span className='size-9 shrink-0 overflow-hidden'>
          <ThemedLogo
            alt=''
            className='size-full object-contain'
            dark={logo.markDark}
            fallback={
              <span className='flex size-full items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground'>
                {initial(title)}
              </span>
            }
            light={logo.mark}
          />
        </span>
      ) : (
        <span className='h-8 min-w-0 overflow-hidden'>
          <ThemedLogo
            alt={title}
            className='h-full w-auto object-contain'
            dark={logo.dark}
            fallback={
              <span className='flex h-full items-center truncate font-heading text-lg font-semibold'>
                {title}
              </span>
            }
            light={logo.light}
          />
        </span>
      )}
    </Link>
  );
}

/**
 * One image per color scheme, switched by the `dark` class so the right one is on screen from the first paint. When
 * the image in use fails to load, `fallback` takes its place.
 */
export function ThemedLogo({
  alt,
  className,
  dark,
  fallback,
  light,
}: {
  readonly alt: string;
  readonly className?: string;
  readonly dark: string;
  readonly fallback: ReactElement;
  readonly light: string;
}): ReactElement {
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set());
  const fail = (src: string) => () =>
    setFailed((current) => new Set(current).add(src));
  if (light === dark)
    return failed.has(light) ? (
      fallback
    ) : (
      <img
        alt={alt}
        className={className}
        onError={fail(light)}
        src={brandImageSrc(light)}
      />
    );
  return (
    <>
      {failed.has(light) ? (
        <span className='contents dark:hidden'>{fallback}</span>
      ) : (
        <img
          alt={alt}
          className={cn(className, 'dark:hidden')}
          onError={fail(light)}
          src={brandImageSrc(light)}
        />
      )}
      {failed.has(dark) ? (
        <span className='hidden dark:contents'>{fallback}</span>
      ) : (
        <img
          alt={alt}
          className={cn(className, 'hidden dark:block')}
          onError={fail(dark)}
          src={brandImageSrc(dark)}
        />
      )}
    </>
  );
}

function initial(title: string): string {
  return Array.from(title.trim())[0]?.toUpperCase() ?? '';
}
