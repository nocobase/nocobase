import { useTranslation } from '@nocobase/i18n/client';
import { useEffect, useRef, type ReactElement, type ReactNode } from 'react';
import {
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
  useResolvedPath,
} from 'react-router';

import { PageContainer } from '../components/page-container.js';
import { PageHeader } from '../components/page-header.js';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../components/ui/tabs.js';
import { USER_SYNC_NAMESPACE } from '../namespace.js';

const TABS = ['sources', 'records'] as const;
type Tab = (typeof TABS)[number];

/** `/settings/user-sync`: goes on to the Sources tab; every tab below it renders itself. */
export function UserSyncTabs(): ReactElement {
  const { pathname, search } = useLocation();
  const base = useResolvedPath('.').pathname.replace(/\/$/u, '');
  return pathname.replace(/\/$/u, '') === base ? (
    <Navigate replace to={{ pathname: `${base}/sources`, search }} />
  ) : (
    <Outlet />
  );
}

/** What both tabs share: the header, whose actions are the tab's own, and the tabs. */
export function TabFrame({
  tab,
  actions,
  children,
  after,
}: {
  readonly tab: Tab;
  readonly actions?: ReactNode;
  readonly children: ReactNode;
  /** The tab's `<Outlet />`. Beside the tabs, so that a page covering them keeps the focus out of them. */
  readonly after: ReactNode;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const navigate = useNavigate();
  const location = useLocation();
  const activeRef = useRef<HTMLButtonElement>(null);
  // Each tab is a page of its own, so the focus has to be taken along.
  const switched =
    (location.state as { userSyncTab?: Tab } | null)?.userSyncTab === tab;
  useEffect(() => {
    if (switched) activeRef.current?.focus();
  }, [switched]);
  return (
    <PageContainer>
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={actions}
      />
      <Tabs
        className='gap-6'
        value={tab}
        onValueChange={(next) => {
          if (next !== tab)
            void navigate(`../${next}`, {
              relative: 'path',
              state: { userSyncTab: next as Tab },
            });
        }}
      >
        <div className='-mx-1 max-w-full overflow-x-auto px-1'>
          <TabsList variant='line' aria-label={t('title')}>
            {TABS.map((value) => (
              <TabsTrigger
                key={value}
                value={value}
                ref={value === tab ? activeRef : undefined}
              >
                {t(`tabs.${value}`)}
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
