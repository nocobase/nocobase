// Generated from packages/plugins/app-plugin-notification-in-app/client/inbox-page/inbox-page.tsx: edit it there, then run `node scripts/sync-ui-library-inbox.mjs`.
import { NamespaceScope, useTranslation } from '@nocobase/i18n/client';
import { CheckCheckIcon } from 'lucide-react';
import {
  type ComponentProps,
  type ReactElement,
  type ReactNode,
  useMemo,
} from 'react';

import { PageHeader } from '#components/page-header';
import { IN_APP_NOTIFICATION_CLIENT_NAMESPACE } from '@nocobase/app-plugin-notification-in-app/client';
import { Button } from '#components/ui/button';
import { Spinner } from '#components/ui/spinner';
import { cn } from 'cn';

import {
  useInboxRenderers,
  useInboxSource,
} from '@nocobase/app-plugin-notification-in-app/client';
import { InboxDetail, type InboxDetailToolbarInput } from './inbox-detail.js';
import { InboxList } from './inbox-list.js';
import { activeCollection } from './model.js';
import { ContributorScope, InboxRegistryProvider } from './registry-scope.js';
import {
  defaultInboxRegistry,
  fillableRegistry,
  useFeedItems,
  useProvidedInboxRegistry,
  type InboxRegistry,
} from './registry.js';
import { type InboxSource } from './source.js';

import { useInboxPage, type InboxPageContentProps } from './use-inbox-page.js';

/** How the inbox reports what it did: a deletion and "mark all read", and a request that failed. */
export interface InboxNotify {
  success(title: string): void;
  error(error: unknown): void;
}

export interface InboxPageProps {
  /** What the application adds to the in-app items; the sources registered with `inboxSourcesToken` when left out. */
  readonly source?: InboxSource;
  /**
   * The contributors and categories; when left out, the provided registry, else the default categories with the
   * renderers registered with `inboxRenderersToken`.
   */
  readonly registry?: InboxRegistry;
  /** The page title; `inbox.title` when left out. */
  readonly title?: ReactNode;
  /** The sentence under the title; `inbox.description` when left out. */
  readonly description?: ReactNode;
  /** What the detail pane shows before its read, delete and open buttons, such as an "Ask agent" button. */
  readonly detailToolbar?: (input: InboxDetailToolbarInput) => ReactNode;
  /** Beside the type filter, such as a sound reminder switch. */
  readonly listFooter?: ReactNode;
  /** Called with what waits on the viewer, the count on To do, whenever it changes once loaded. */
  readonly onPendingChange?: (count: number) => void;
  /** The application's toasts; the application toaster when left out. */
  readonly notify?: InboxNotify;
  /** In-app items loaded per page. */
  readonly pageSize?: number;
  /** The prefix of the element ids it renders, such as `nocobase-inbox-detail`. */
  readonly idPrefix?: string;
}

/**
 * The inbox as a route's page: a master–detail page. The left column lists the viewer's items; the right pane shows
 * the selected one with what is needed to decide. The list's tabs choose a view and its one type filter narrows it
 * (`inbox-list.tsx`), all in the URL so a view can be shared:
 *
 * - `?view=todo` lists what waits on the viewer, `?view=unread` the unread items; without it, everything, settled
 *   decisions and notifications included.
 * - `?kind=` narrows a view to one of the registry's categories, and `?category=` to one notification category; a
 *   collection category lists its own records in place of the items.
 * - The selection is `?item=` for an item, or a feed's or collection's own parameter, so a narrow screen shows the
 *   list, then the detail with a back button.
 *
 * The items are `@nocobase/app-plugin-notification-in-app`'s; what each is about and whether its decision still
 * waits is the `source`'s, and how each reads is its contributor's (`registry.ts`). What the source lists as waiting
 * comes first and in full, then the rest page by page. Keyboard: `j` / `k` move the selection among the items, Enter
 * opens its route. "Mark all read" marks the items shown.
 */
export function InboxPage(props: InboxPageProps): ReactElement {
  return (
    <InboxWorkspace
      {...props}
      render={(view) => (
        <InboxLayout
          showsDetail={view.showsDetail}
          header={<InboxWorkspaceHeader {...view.header} />}
          list={<InboxList {...view.list} />}
          detail={<InboxWorkspaceDetail {...view.detail} />}
        />
      )}
    />
  );
}

type InboxWorkspaceProps = InboxPageProps & {
  render: (view: ReturnType<typeof useInboxPage>) => ReactElement;
};

/** Resolve registered inbox sources and keep the composed sections in their registry and translation scopes. */
export function InboxWorkspace({
  registry,
  source,
  ...props
}: InboxWorkspaceProps): ReactElement {
  const provided = useProvidedInboxRegistry();
  const renderers = useInboxRenderers();
  const registered = useInboxSource();
  const effectiveSource = source ?? registered;
  const effective = useMemo(
    () =>
      fillableRegistry(
        registry ??
          provided ?? { ...defaultInboxRegistry, renderers: [...renderers] },
        effectiveSource,
      ),
    [registry, provided, renderers, effectiveSource],
  );
  return (
    <NamespaceScope ns={IN_APP_NOTIFICATION_CLIENT_NAMESPACE}>
      <InboxRegistryProvider registry={effective}>
        <InboxPageContent {...props} source={effectiveSource} />
      </InboxRegistryProvider>
    </NamespaceScope>
  );
}

function InboxPageContent({
  render,
  ...props
}: InboxPageContentProps & Pick<InboxWorkspaceProps, 'render'>): ReactElement {
  return render(useInboxPage(props));
}

export interface InboxWorkspaceHeaderProps {
  title: ReactNode;
  description: ReactNode;
  refreshing: boolean;
  readAllPending: boolean;
  unreadShown: number;
  markRead: () => void;
  hasFailedDetails: boolean;
  retrying: boolean;
  retry: () => void;
}

/** Inbox heading and bulk read control. */
export function InboxWorkspaceHeader({
  title,
  description,
  refreshing,
  readAllPending,
  unreadShown,
  markRead,
  hasFailedDetails,
  retrying,
  retry,
}: InboxWorkspaceHeaderProps): ReactElement {
  const { t } = useTranslation();
  return (
    <div className='shrink-0 border-b px-6 py-5 md:px-8'>
      <PageHeader
        title={title ?? t('inbox.title', { defaultValue: 'Inbox' })}
        description={
          description ??
          t('inbox.description', {
            defaultValue: 'Notifications and requests sent to you.',
          })
        }
        actions={
          <>
            {refreshing ? (
              <Spinner
                className='size-4 text-muted-foreground'
                aria-label={t('inbox.loading', { defaultValue: 'Loading' })}
              />
            ) : null}
            <Button
              variant='outline'
              disabled={readAllPending || unreadShown === 0}
              onClick={markRead}
            >
              {readAllPending ? (
                <Spinner data-icon='inline-start' />
              ) : (
                <CheckCheckIcon data-icon='inline-start' />
              )}
              {t('inbox.readAll', { defaultValue: 'Mark all as read' })}
            </Button>
          </>
        }
      />
      {hasFailedDetails && (
        <div
          role='status'
          className='mt-2 flex items-center gap-2 text-sm text-muted-foreground'
        >
          {t('inbox.detailsUnavailable', {
            defaultValue: 'Some inbox details could not be loaded.',
          })}
          <Button
            variant='outline'
            size='sm'
            disabled={retrying}
            onClick={retry}
          >
            {t('inbox.retry', { defaultValue: 'Retry' })}
          </Button>
        </div>
      )}
    </div>
  );
}

export interface InboxWorkspaceDetailProps {
  collection: ReturnType<typeof activeCollection>;
  collectionId: string | null;
  feedSelection:
    | { feed: ReturnType<typeof useFeedItems>[number]['feed']; id: string }
    | null
    | undefined;
  setParam: (name: string, value: string | null) => void;
  selected: ComponentProps<typeof InboxDetail>['entry'];
  busy: ComponentProps<typeof InboxDetail>['busy'];
  run: ComponentProps<typeof InboxDetail>['onAction'];
  open: ComponentProps<typeof InboxDetail>['onOpen'];
  detailToolbar: InboxPageProps['detailToolbar'];
  idPrefix: string;
}

/** Detail for a selected message, feed or collection. */
export function InboxWorkspaceDetail({
  collection,
  collectionId,
  feedSelection,
  setParam,
  selected,
  busy,
  run,
  open,
  detailToolbar,
  idPrefix,
}: InboxWorkspaceDetailProps): ReactElement {
  return collection ? (
    <collection.Detail
      id={collectionId}
      onBack={() => setParam(collection.param, null)}
    />
  ) : feedSelection ? (
    <ContributorScope
      namespace={feedSelection.feed.namespace}
      resources={feedSelection.feed.resources}
    >
      <feedSelection.feed.Detail
        key={feedSelection.id}
        id={feedSelection.id}
        onBack={() => setParam(feedSelection.feed.param, null)}
      />
    </ContributorScope>
  ) : (
    <InboxDetail
      entry={selected}
      busy={busy}
      onBack={() => setParam('item', null)}
      onAction={run}
      onOpen={open}
      toolbar={detailToolbar}
      idPrefix={idPrefix}
    />
  );
}

/**
 * Placement of the independently replaceable inbox sections: the header, then the list and the detail side by side
 * on a large screen, else one of them at a time by `showsDetail`.
 */
export function InboxLayout({
  showsDetail,
  header,
  list,
  detail,
}: {
  showsDetail: boolean;
  header: ReactNode;
  /**
   * @deprecated The views now sit above the list, as its tabs, so a rail passed here is no longer rendered. Left in so a
   * page composed with `InboxRail` keeps building.
   */
  rail?: ReactNode;
  list: ReactNode;
  detail: ReactNode;
}): ReactElement {
  return (
    <div className='flex h-full min-h-0 flex-col'>
      {header}
      <div className='flex min-h-0 flex-1'>
        <div
          className={cn(
            'flex min-h-0 w-full flex-col border-r bg-sidebar/60 lg:w-[26rem] lg:shrink-0',
            showsDetail ? 'max-lg:hidden' : undefined,
          )}
        >
          {list}
        </div>
        <div
          className={cn(
            'min-h-0 min-w-0 flex-1 overflow-y-auto',
            showsDetail ? undefined : 'max-lg:hidden',
          )}
        >
          {detail}
        </div>
      </div>
    </div>
  );
}
