import { Trans } from 'react-i18next';
import { useTranslation } from '@nocobase/i18n/client';
import { ShieldCheck } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import manifest from '../../../package.json' with { type: 'json' };
import { useShellConfig } from '#lib/shell-config';
import type { SidebarFooterText } from '../../config/shell.js';
import { SidebarFooter, useSidebar } from '#components/ui/sidebar';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#components/ui/tooltip';

// create-app records the original package before renaming the generated application.
const metadata: typeof manifest.nocobase & { templatePackage?: string } =
  manifest.nocobase;
const templatePrefix = '@nocobase/app-template-';
const isTemplatePackage = manifest.name.startsWith(templatePrefix);
const sourcePackage =
  metadata.templatePackage ?? (isTemplatePackage ? manifest.name : undefined);
const shortName = sourcePackage?.startsWith(templatePrefix)
  ? sourcePackage.slice(templatePrefix.length)
  : '';
const templateName = shortName
  ? shortName.charAt(0).toUpperCase() + shortName.slice(1)
  : sourcePackage;
const templateVersion =
  metadata.defaultTemplateVersion ??
  (isTemplatePackage ? manifest.version : undefined);

/**
 * The application's sidebar footer, as `client.layout.sidebarFooter` sets it: the NocoBase slogan's two lines, then its
 * source template and version (`default`); the slogan and the version on one line (`compact`, and what `default`
 * becomes on settings pages, which need the height for their menu); the application's own title and subtitle; or
 * nothing (`false`). In icon mode only the shield remains, and a tooltip carries the same text.
 */
export function AppSidebarFooter({
  inSettings = false,
}: {
  /** On a system or personal settings page. */
  readonly inSettings?: boolean;
}): ReactElement | null {
  const { t } = useTranslation();
  const { sidebarFooter } = useShellConfig();
  if (sidebarFooter === false) return null;
  const versionLabel =
    templateName && templateVersion
      ? t('shell.basedOnTemplate', {
          defaultValue: `Based on the ${templateName} template v${templateVersion}`,
          name: templateName,
          version: templateVersion,
        })
      : `v${templateVersion ?? manifest.version}`;
  if (typeof sidebarFooter === 'object')
    return <CustomFooter text={sidebarFooter} />;
  // The tooltip and the icon's accessible name have no link, so the brand's markup is dropped there.
  const brandPartnership = t('shell.brandPartnership', {
    defaultValue: 'AI + <brand>NocoBase</brand>',
  }).replace(/<\/?brand>/g, '');
  const buildReliableSystems = t('shell.buildReliableSystems', {
    defaultValue: 'Build reliable business systems',
  });
  const partnership = (
    <Trans
      t={t}
      i18nKey='shell.brandPartnership'
      defaults='AI + <brand>NocoBase</brand>'
      components={{ brand: brandLink }}
    >
      AI + {brandLink}
    </Trans>
  );

  if (sidebarFooter === 'compact' || inSettings)
    return (
      <FooterFrame
        compact
        label={`${brandPartnership} ${versionLabel}`}
        tooltip={
          <>
            <span className='font-medium'>{brandPartnership}</span>
            <span className='opacity-70'>{versionLabel}</span>
          </>
        }
      >
        <div className='flex min-w-0 flex-1 items-center justify-between gap-2 group-data-[collapsible=icon]:hidden'>
          <p className='truncate font-medium text-sidebar-foreground'>
            {partnership}
          </p>
          <p
            className='shrink-0 text-muted-foreground tabular-nums'
            title={versionLabel}
          >
            v{templateVersion ?? manifest.version}
          </p>
        </div>
      </FooterFrame>
    );

  return (
    <FooterFrame
      label={`${brandPartnership} ${buildReliableSystems} ${versionLabel}`}
      tooltip={
        <>
          <span className='font-medium'>{brandPartnership}</span>
          <span>{buildReliableSystems}</span>
          <span className='mt-1 opacity-70'>{versionLabel}</span>
        </>
      }
    >
      <div className='min-w-0 flex-1 group-data-[collapsible=icon]:hidden'>
        <p className='font-medium text-balance text-sidebar-foreground'>
          {partnership}
        </p>
        <p className='text-balance text-muted-foreground'>
          {buildReliableSystems}
        </p>
        <p
          className='mt-1 break-words text-muted-foreground'
          title={versionLabel}
        >
          {versionLabel}
        </p>
      </div>
    </FooterFrame>
  );
}

const FOOTER_LINK =
  'rounded-sm text-sidebar-foreground outline-none hover:underline focus-visible:ring-2 focus-visible:ring-sidebar-ring';

const brandLink = (
  <a
    className={FOOTER_LINK}
    href='https://www.nocobase.com'
    rel='noopener noreferrer'
    target='_blank'
  >
    NocoBase
  </a>
);

/** The application's own footer text: no NocoBase wording or link, the title linking only where it says so. */
function CustomFooter({
  text,
}: {
  readonly text: SidebarFooterText;
}): ReactElement {
  const { title, subtitle, href } = text;
  return (
    <FooterFrame
      compact={!subtitle}
      label={subtitle ? `${title} ${subtitle}` : title}
      tooltip={
        <>
          <span className='font-medium'>{title}</span>
          {subtitle ? <span className='opacity-70'>{subtitle}</span> : null}
        </>
      }
    >
      <div className='min-w-0 flex-1 group-data-[collapsible=icon]:hidden'>
        <p className='truncate font-medium text-sidebar-foreground'>
          {href ? (
            <a
              className={FOOTER_LINK}
              href={href}
              rel='noopener noreferrer'
              target='_blank'
            >
              {title}
            </a>
          ) : (
            title
          )}
        </p>
        {subtitle ? (
          <p className='truncate text-muted-foreground' title={subtitle}>
            {subtitle}
          </p>
        ) : null}
      </div>
    </FooterFrame>
  );
}

/** The footer's frame: the shield, which carries the text as a tooltip and accessible name in icon mode, then the text. */
function FooterFrame({
  children,
  compact = false,
  label,
  tooltip,
}: {
  readonly children: ReactNode;
  readonly compact?: boolean;
  readonly label: string;
  readonly tooltip: ReactNode;
}): ReactElement {
  const { isMobile, state } = useSidebar();
  const iconOnly = state === 'collapsed' && !isMobile;
  return (
    <SidebarFooter
      className='shrink-0 border-t border-sidebar-border'
      data-footer={compact ? 'compact' : 'default'}
    >
      {/* The menu button's inset (`p-2`, `gap-2`), so the shield lines up with the menu icons above. */}
      <div
        className={`flex min-w-0 gap-2 p-2 text-xs leading-5 ${compact ? 'items-center' : 'items-start'}`}
      >
        <Tooltip>
          <TooltipTrigger
            render={
              <span
                aria-label={iconOnly ? label : undefined}
                className='flex h-5 shrink-0 items-center rounded-sm text-sidebar-foreground/80 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring'
                role={iconOnly ? 'img' : undefined}
                tabIndex={iconOnly ? 0 : undefined}
              />
            }
          >
            <ShieldCheck aria-hidden className='size-4' />
          </TooltipTrigger>
          <TooltipContent
            className='max-w-56 flex-col items-start gap-0.5'
            hidden={!iconOnly}
            side='right'
          >
            {tooltip}
          </TooltipContent>
        </Tooltip>
        {children}
      </div>
    </SidebarFooter>
  );
}
