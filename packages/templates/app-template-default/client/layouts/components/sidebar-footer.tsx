import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';
import { Trans } from 'react-i18next';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import { ShieldCheck } from 'lucide-react';
import { useMemo, type ReactElement, type ReactNode } from 'react';
import { Link, useInRouterContext } from 'react-router';

import manifest from '../../../package.json' with { type: 'json' };
import { appEdition as edition, templatePackage } from '#lib/edition';
import { useShellConfig, type ProductEdition } from '#lib/shell-config';
import type { SidebarFooterText } from '../../config/shell.js';
import {
  useAllowedPageIds,
  useRouteTree,
} from '../../routing/route-context.js';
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
const metadata: typeof manifest.nocobase = manifest.nocobase;
const isTemplatePackage = manifest.name.startsWith('@nocobase/app-template-');
const shortName = templatePackage?.startsWith('@nocobase/app-template-')
  ? templatePackage.slice('@nocobase/app-template-'.length)
  : '';
const templateName = shortName
  ? shortName.charAt(0).toUpperCase() + shortName.slice(1)
  : templatePackage;
const templateVersion =
  metadata.defaultTemplateVersion ??
  (isTemplatePackage ? manifest.version : undefined);
const editionLabel = edition ? EDITION_BADGE_LABELS[edition] : undefined;

/**
 * The application's sidebar footer, as `client.layout.sidebarFooter` sets it: the brand, product edition badge
 * (`CE` / `Pro` / `EE`) and template version across two compact lines (`default`), a single line with the brand and
 * edition badge (`compact`), the application's own title and subtitle in Professional and Enterprise, or nothing (`false`). Every page, settings
 * included, renders the same footer so moving between areas never shifts the sidebar. In icon mode only the shield
 * remains, and a tooltip carries the full brand, slogan and version.
 */
export function AppSidebarFooter(): ReactElement | null {
  const { t } = useTranslation();
  const { sidebarFooter } = useShellConfig();
  const editionPath = useEditionPagePath(edition);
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
    defaultValue: 'Build with AI. Build on NocoBase.',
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
            <EditionBadge
              edition={edition}
              title={versionLabel}
              to={editionPath}
            />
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
          {edition ? (
            <EditionBadge
              edition={edition}
              title={editionPath ? t('edition.title') : undefined}
              to={editionPath}
            />
          ) : null}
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

function findEditionRoutePath(
  routes: readonly AppClientRegisteredRoute[],
  allowedPageIds: ReadonlySet<string>,
): string | undefined {
  for (const route of routes) {
    if (
      route.source === 'application' &&
      route.surface === 'systemSettings' &&
      route.name === 'edition' &&
      allowedPageIds.has(route.id)
    ) {
      return route.path;
    }
    if (route.children?.length) {
      const found = findEditionRoutePath(route.children, allowedPageIds);
      if (found) return found;
    }
  }
  return undefined;
}

/**
 * Community administrators who may open System settings › Edition and support can jump straight there from the `CE`
 * badge in the sidebar footer; other viewers and commercial editions keep a static label.
 */
function useEditionPagePath(
  currentEdition: ProductEdition | undefined,
): string | undefined {
  const inRouter = useInRouterContext();
  const routes = useRouteTree();
  const allowedPageIds = useAllowedPageIds();
  return useMemo(() => {
    if (currentEdition !== 'ce' || !inRouter) return undefined;
    return findEditionRoutePath(routes, allowedPageIds);
  }, [allowedPageIds, currentEdition, inRouter, routes]);
}

function EditionBadge({
  edition,
  title,
  to,
}: {
  readonly edition: ProductEdition;
  readonly title?: string;
  readonly to?: string;
}): ReactElement {
  const badgeClassName = cn(
    'shrink-0 font-semibold tracking-wide',
    EDITION_BADGE_CLASSES[edition],
    to &&
      'transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary',
  );
  if (to) {
    return (
      <Badge
        render={<Link to={to} />}
        variant='outline'
        data-edition={edition}
        title={title}
        className={badgeClassName}
      >
        {EDITION_BADGE_LABELS[edition]}
      </Badge>
    );
  }
  return (
    <Badge
      variant='outline'
      data-edition={edition}
      title={title}
      className={badgeClassName}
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
      {/* The menu button's horizontal inset (`px-2`, `gap-2`), so the shield lines up with the menu icons above without doubling `SidebarFooter`'s vertical padding. */}
      <div
        className={`flex min-w-0 gap-2 px-2 text-xs leading-5 ${compact ? 'items-center' : 'items-start'}`}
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
