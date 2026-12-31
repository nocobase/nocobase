import { useTranslation } from '@nocobase/i18n/client';
import { Blocks, Bot, Puzzle, Sparkles } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import { AuthSplitLayout } from '#extensions/nocobase-auth-split-layout/auth-split-layout';
import { useShellConfig } from '#lib/shell-config';

import { ThemedLogo } from '../../layouts/components/app-brand.js';

import './auth-page.css';

export interface AuthPageProps {
  readonly className?: string;
  readonly title: ReactNode;
  readonly description: ReactNode;
  readonly children: ReactNode;
}

/**
 * The frame every sign-in, sign-up and password page shares: the form on the left, and on wide screens the NocoBase
 * brand panel on the right, unless the application brands itself with its own logo. Replace `BrandPanel` with the application's own content, or install
 * `auth-centered-layout` from the UI Library to drop the panel.
 */
export function AuthPage({
  children,
  className,
  description,
  title,
}: AuthPageProps): ReactElement {
  const { t } = useTranslation();
  // The square mark and the title of `client.app`, as in the collapsed sidebar.
  const { brand } = useShellConfig();
  return (
    <AuthSplitLayout
      // The panel speaks for NocoBase, so an application with its own logo (`client.app.logo`) leaves it out.
      aside={brand.customLogo ? undefined : <BrandPanel />}
      asideLabel={brand.customLogo ? undefined : t('auth.about')}
      className={['auth-page', className].filter(Boolean).join(' ')}
      description={description}
      logo={
        <ThemedLogo
          alt=''
          dark={brand.logo.markDark}
          fallback={<span aria-hidden />}
          light={brand.logo.mark}
        />
      }
      name={brand.title}
      title={title}
    >
      {children}
    </AuthSplitLayout>
  );
}

// The brand panel stays dark in both color modes; its dedicated palette belongs to the theme presets.
function BrandPanel(): ReactElement {
  const { t } = useTranslation();
  const features = [
    {
      description: t('auth.frontendDescription'),
      icon: Sparkles,
      id: 'frontend',
      title: t('auth.frontend'),
    },
    {
      description: t('auth.foundationDescription'),
      icon: Bot,
      id: 'foundation',
      title: t('auth.foundation'),
    },
    {
      description: t('auth.extensibleDescription'),
      icon: Puzzle,
      id: 'extensible',
      title: t('auth.extensible'),
    },
  ];

  return (
    // ui-component-exception: the sign-in brand panel stays dark in every theme, so its text is white on purpose
    <div className='auth-brand-panel relative grid h-full place-items-center overflow-hidden p-12 text-white'>
      <div className='relative w-full max-w-md'>
        <p className='text-xs font-semibold tracking-[0.16em] text-(--auth-brand-highlight) uppercase'>
          {t('auth.platform')}
        </p>
        <h2 className='mt-6 text-3xl leading-tight font-semibold tracking-tight'>
          {t('auth.marketingTitleFirst')}
          <br />
          {t('auth.marketingTitleSecond')}
        </h2>
        <p className='mt-6 text-sm leading-7 text-(--auth-brand-muted)'>
          {t('auth.marketingDescription')}
        </p>
        <div className='mt-12 space-y-8'>
          {features.map(({ description, icon: Icon, id, title }) => (
            <div className='flex gap-4' key={id}>
              <span className='grid size-10 shrink-0 place-items-center rounded-xl bg-(--auth-brand-highlight)/8 text-(--auth-brand-highlight)'>
                <Icon aria-hidden='true' className='size-5' />
              </span>
              <div>
                <p className='text-sm font-medium'>{title}</p>
                <p className='mt-1.5 text-sm leading-6 text-(--auth-brand-muted)'>
                  {description}
                </p>
              </div>
            </div>
          ))}
        </div>
        {/* ui-component-exception: a faint divider on the always-dark sign-in brand panel */}
        <div className='mt-12 flex items-center gap-2.5 border-t border-white/8 pt-6 text-xs text-(--auth-brand-muted)'>
          <Blocks aria-hidden='true' className='size-4' />
          <span>{t('auth.marketingFooter')}</span>
        </div>
      </div>
    </div>
  );
}
