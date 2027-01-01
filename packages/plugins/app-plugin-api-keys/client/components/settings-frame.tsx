import { usePageBreadcrumb } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { ArrowUpRightIcon } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#components/ui/tabs';

import { API_KEYS_NAMESPACE } from '../namespace.js';

/** The top-level sections of System settings › API keys. */
export type ApiKeysSettingsTab = 'system' | 'members' | 'rules';

const TAB_ORDER: readonly ApiKeysSettingsTab[] = ['system', 'members', 'rules'];

const TAB_LABEL: Readonly<Record<ApiKeysSettingsTab, string>> = {
  system: 'system.tabs.system',
  members: 'system.memberReview',
  rules: 'system.keyRules',
};

const PERSONAL_KEYS_LINK = '__PERSONAL_KEYS_LINK__';

function targetPath(
  from: ApiKeysSettingsTab,
  to: ApiKeysSettingsTab,
): string | undefined {
  if (from === to) return undefined;
  if (from === 'system') return to;
  return to === 'system' ? '..' : `../${to}`;
}

/**
 * Shared frame for the three System settings › API keys tabs (System keys, Review member keys, Key rules): keeps one
 * header, the Personal keys jump button and visible line tabs across their separate URLs.
 */
export function ApiKeysSettingsFrame({
  tab,
  actions,
  children,
  after,
}: {
  readonly tab: ApiKeysSettingsTab;
  readonly actions?: ReactNode;
  readonly children: ReactNode;
  /** Rendered after the tabs inside `PageContainer`, such as the parent route's `<Outlet />`. */
  readonly after?: ReactNode;
}): ReactElement {
  const { t } = useTranslation(API_KEYS_NAMESPACE);
  const navigate = useNavigate();
  // The other tabs open over System keys as child pages without a title, which the shell takes for a record still
  // loading; name the module as the current page instead. System keys leaves the trail to its routes.
  usePageBreadcrumb(
    tab === 'system' ? undefined : [{ label: t('navigation.system') }],
  );
  const heading = t('system.title');
  const [beforeLink, afterLink = ''] = t('system.descriptionWithLink', {
    link: PERSONAL_KEYS_LINK,
  }).split(PERSONAL_KEYS_LINK);
  return (
    <PageContainer>
      <PageHeader
        title={heading}
        note={
          <p>
            {beforeLink}
            <Link
              to='/me/api-keys'
              className='inline-flex items-center gap-0.5 align-baseline font-medium text-primary underline-offset-4 hover:underline'
            >
              {t('system.personalKeys')}
              <ArrowUpRightIcon aria-hidden className='size-3.5 shrink-0' />
            </Link>
            {afterLink}
          </p>
        }
        actions={actions}
      />
      <Tabs
        className='gap-6'
        value={tab}
        onValueChange={(next) => {
          const path = targetPath(tab, next as ApiKeysSettingsTab);
          if (path) void navigate(path, { relative: 'path' });
        }}
      >
        <div className='-mx-1 max-w-full overflow-x-auto px-1'>
          <TabsList variant='line' aria-label={heading}>
            {TAB_ORDER.map((value) => (
              <TabsTrigger key={value} value={value}>
                {t(TAB_LABEL[value])}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value={tab} className='space-y-4'>
          {children}
        </TabsContent>
      </Tabs>
      {after}
    </PageContainer>
  );
}
