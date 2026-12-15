import { Trans } from 'react-i18next';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import { ShieldCheck } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import manifest from '../../../package.json' with { type: 'json' };
import {
  resolveSidebarEdition,
  useShellConfig,
  type ProductEdition,
} from '#lib/shell-config';
import type { SidebarFooterText } from '../../config/shell.js';
import { Badge } from '#components/ui/badge';
import { SidebarFooter, useSidebar } from '#components/ui/sidebar';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#components/ui/tooltip';

const EDITION_BADGE_LABELS: Readonly<Record<ProductEdition, string>> = {
  ce: 'CE',
  pro: 'Pro',
  ee: 'EE',
};

const EDITION_BADGE_CLASSES: Readonly<Record<ProductEdition, string>> = {
  ce: 'border-sidebar-border bg-muted/60 text-muted-foreground',
  pro: 'border-primary/30 text-primary',
  ee: 'border-primary/25 bg-primary/10 text-primary',
};

// create-app records the original package before renaming the generated application.
const metadata: typeof manifest.nocobase & {
  templatePackage?: string;
  edition?: string;
} = manifest.nocobase;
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
const edition = resolveSidebarEdition(metadata.edition, sourcePackage);
const editionLabel = edition ? EDITION_BADGE_LABELS[edition] : undefined;

/**
 * The application's sidebar footer, as `client.layout.sidebarFooter` sets it: the brand, product edition badge
 * (`CE` / `Pro` / `EE`) and template version across two compact lines (`default`), a single line with the brand and
 * edition badge (`compact`), the application's own title and subtitle, or nothing (`false`). Every page, settings
 * included, renders the same footer so moving between areas never shifts the sidebar. In icon mode only the shield
 * remains, and a tooltip carries the full brand, slogan and version.
 */
export function AppSidebarFooter(): ReactElement | null {
  const { t } = useTranslation();
  const { sidebarFooter } = useShellConfig();
  if (sidebarFooter === false) return null;
  const shortVersion = `v${templateVersion ?? manifest.version}`;
  const versionLabel =
    templateName && templateVersion
      ? t('shell.basedOnTemplate', {
          defaultValue: `Based on the ${templateName} template v${templateVersion}`,
          name: templateName,
          version: templateVersion,
        })
      : shortVersion;
  if (typeof sidebarFooter === 'object')
    return <CustomFooter text={sidebarFooter} />;
  // The tooltip and the icon's accessible name have no link, so the brand's markup is dropped there.
  const brandPartnership = t('shell.brandPartnership', {
    defaultValue: 'AI + <brand>NocoBase</brand>',
  }).replace(/<\/?brand>/g, '');
  const brandWithEdition = editionLabel
    ? `${brandPartnership} · ${editionLabel}`
    : brandPartnership;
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

  if (sidebarFooter === 'compact')
    return (
      <FooterFrame
        compact
        label={`${brandWithEdition} ${versionLabel}`}
        tooltip={
          <>
            <span className='font-medium'>{brandWithEdition}</span>
            <span className='opacity-70'>{versionLabel}</span>
          </>
        }
      >
        <div className='flex min-w-0 flex-1 items-center justify-between gap-2 group-data-[collapsible=icon]:hidden'>
          <p className='truncate font-medium text-sidebar-foreground'>
            {partnership}
          </p>
          {edition ? (
            <EditionBadge edition={edition} title={versionLabel} />
          ) : (
            <p
              className='shrink-0 text-muted-foreground tabular-nums'
              title={versionLabel}
            >
              {shortVersion}
            </p>
          )}
        </div>
      </FooterFrame>
    );

  return (
    <FooterFrame
      label={`${brandWithEdition} ${buildReliableSystems} ${versionLabel}`}
      tooltip={
        <>
          <span className='font-medium'>{brandWithEdition}</span>
          <span>{buildReliableSystems}</span>
          <span className='mt-1 opacity-70'>{versionLabel}</span>
        </>
      }
    >
      <div className='min-w-0 flex-1 group-data-[collapsible=icon]:hidden'>
        <div className='flex min-w-0 items-center justify-between gap-2'>
          <p className='truncate font-medium text-sidebar-foreground'>
            {partnership}
          </p>
          {edition ? <EditionBadge edition={edition} /> : null}
        </div>
        <p
          className='mt-0.5 truncate leading-4 text-muted-foreground tabular-nums'
          title={versionLabel}
        >
          {shortVersion}
        </p>
      </div>
    </FooterFrame>
  );
}

function EditionBadge({
  edition,
  title,
}: {
  readonly edition: ProductEdition;
  readonly title?: string;
}): ReactElement {
  return (
    // ui-component-exception: names the NocoBase product edition (CE / Pro / EE), not a status
    <Badge
      variant='outline'
      data-edition={edition}
      title={title}
      className={cn(
        'shrink-0 font-semibold tracking-wide',
        EDITION_BADGE_CLASSES[edition],
      )}
    >
      {EDITION_BADGE_LABELS[edition]}
    </Badge>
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
