import { useService } from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useTranslation } from '@nocobase/i18n/client';
import { Loader2Icon } from 'lucide-react';
import {
  type ReactElement,
  type ReactNode,
  Suspense,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Link, Outlet, useLocation } from 'react-router';

import { EnableDialog } from '../components/enable-dialog.js';
import { IntegrationsPageCard } from '../components/page-card.js';
import { Button } from '../components/ui/button.js';
import { INTEGRATIONS_NS, INTEGRATIONS_SETTINGS } from '../constants.js';
import {
  integrationFormsToken,
  integrationsPageToken,
  type IntegrationCardDefinition,
  type IntegrationGroupDefinition,
} from '../registry.js';
import type { IntegrationCatalogEntryView } from '../types.js';
import { DisplayStateTag, PurposeTags, StateCell } from './connection-parts.js';
import {
  accountLabel,
  accountOf,
  formatTime,
  markOf,
  missingOf,
  tagsOf,
} from './connection-utils.js';
import {
  buildCards,
  cardDescription,
  cardPurposes,
  cardState,
  cardTitle,
  entryCount,
  isSingle,
  usageCount,
  type IntegrationCardModel,
} from './model.js';
import { useIntegrationsData } from './use-integrations.js';

/** What the integrations page hands the pages that cover it. */
export interface IntegrationsOutlet {
  /** Reads the integrations again, after a page changed one. */
  readonly reload: () => void;
}

/** The page's cards in one grid, at every width: an integration is read as a whole, not compared column by column. */
const CARDS = 'grid gap-3 sm:grid-cols-2 xl:grid-cols-3';

/**
 * Route `/settings/integrations`: one card per integration, a family's kinds and all its connections together, and one
 * for each integration a plugin declares that the application has not enabled.
 */
export default function IntegrationsPage(): ReactElement {
  const { t, i18n } = useTranslation(INTEGRATIONS_NS);
  const forms = useService(integrationFormsToken);
  const page = useService(integrationsPageToken);
  const manage = useCan({
    resource: { type: 'settings', id: INTEGRATIONS_SETTINGS },
    action: 'manage',
  });
  const data = useIntegrationsData();
  const [enabling, setEnabling] = useState<IntegrationCatalogEntryView>();
  const loaded = Boolean(data.connections.data && data.definitions.data);
  const cards = useMemo(
    () =>
      loaded
        ? buildCards({
            definitions: data.definitions.data?.data ?? [],
            connections: data.connections.data?.data ?? [],
            // A catalog that cannot be read leaves out the cards of plugins not enabled, and the manifests' titles.
            catalog: data.catalog.data?.data ?? [],
            forms,
          })
        : [],
    [
      loaded,
      data.definitions.data,
      data.connections.data,
      data.catalog.data,
      forms,
    ],
  );
  // A link to a group (`#tasks`) lands on it once the cards are there to scroll to.
  const { hash } = useLocation();
  useEffect(() => {
    if (!loaded || hash.length < 2) return;
    document
      .getElementById(decodeURIComponent(hash.slice(1)))
      ?.scrollIntoView();
  }, [hash, loaded]);
  const groups = page.groups();
  const error = data.connections.error ?? data.definitions.error;

  return (
    <div className='flex flex-col gap-6 p-4 md:p-6'>
      <header className='flex min-w-0 flex-col gap-1'>
        <h1 className='text-xl font-semibold'>{t('page.title')}</h1>
        <p className='text-sm text-muted-foreground'>{t('page.description')}</p>
      </header>
      {error ? (
        <div
          role='alert'
          className='flex flex-wrap items-center gap-3 rounded-lg border p-4 text-sm'
        >
          <span>{t('page.loadFailed')}</span>
          <Button variant='outline' size='sm' onClick={data.reload}>
            {t('actions.retry')}
          </Button>
        </div>
      ) : !loaded ? (
        <div className='flex items-center gap-2 text-sm text-muted-foreground'>
          <Loader2Icon className='size-4 animate-spin' />
          {t('page.loading')}
        </div>
      ) : cards.length === 0 &&
        groups.length === 0 &&
        page.cards().length === 0 ? (
        <p className='rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground'>
          {t('page.empty')}
        </p>
      ) : (
        <CardList
          groups={groups}
          items={cards.map((card) => ({
            key: card.key,
            purposes: cardPurposes(card),
            render: () => (
              <IntegrationCard
                key={card.key}
                card={card}
                title={cardTitle(card, t, i18n.language)}
                description={cardDescription(card, t, i18n.language)}
                editable={manage.can}
                onEnable={setEnabling}
              />
            ),
          }))}
        />
      )}
      {enabling ? (
        <EnableDialog
          entry={enabling}
          title={cardTitle(
            { key: enabling.id, kinds: [], manifest: enabling },
            t,
            i18n.language,
          )}
          meta={data.catalog.data?.meta}
          onClose={() => setEnabling(undefined)}
        />
      ) : null}
      {/* An integration's page covers this one; it reloads it when it changes something. */}
      <Outlet context={{ reload: data.reload } satisfies IntegrationsOutlet} />
    </div>
  );
}

/** One card of the list, with the purposes that place it in groups. */
interface ListItem {
  readonly key: string;
  readonly purposes: readonly string[];
  readonly render: () => ReactElement;
}

/** Cards an application adds, a lazy one waited for on its own. */
function AddedCards({
  cards,
  position,
}: {
  readonly cards: readonly IntegrationCardDefinition[];
  readonly position: 'start' | 'end';
}): ReactNode {
  return cards
    .filter((card) => (card.position ?? 'end') === position)
    .map(({ id, Component }) => (
      <Suspense key={id} fallback={null}>
        <Component />
      </Suspense>
    ));
}

/**
 * The cards in one list, the application's own cards before or after the integrations'; or, once the application adds
 * groups through `integrationsPageToken`, under each group the cards whose purposes it names, and the rest under Other.
 * A group with nothing to show is left out.
 */
function CardList({
  groups,
  items,
}: {
  readonly groups: readonly IntegrationGroupDefinition[];
  readonly items: readonly ListItem[];
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const page = useService(integrationsPageToken);
  const ungrouped = page.cards();
  if (groups.length === 0)
    return (
      <ul className={CARDS}>
        <AddedCards cards={ungrouped} position='start' />
        {items.map((item) => item.render())}
        <AddedCards cards={ungrouped} position='end' />
      </ul>
    );
  const inGroup = (item: ListItem, group: IntegrationGroupDefinition) =>
    item.purposes.some((purpose) => group.purposes.includes(purpose));
  const others = items.filter(
    (item) => !groups.some((group) => inGroup(item, group)),
  );
  return (
    <div className='flex flex-col gap-10'>
      {groups.map((group) => {
        const cards = page.cards(group.id);
        return (
          <ListGroup
            key={group.id}
            id={group.id}
            title={t(group.title.key, { ns: group.title.ns })}
            description={
              group.description
                ? t(group.description.key, { ns: group.description.ns })
                : undefined
            }
          >
            <AddedCards cards={cards} position='start' />
            {items
              .filter((item) => inGroup(item, group))
              .map((item) => item.render())}
            <AddedCards cards={cards} position='end' />
          </ListGroup>
        );
      })}
      <ListGroup id='other' title={t('page.otherGroup')}>
        <AddedCards cards={ungrouped} position='start' />
        {others.map((item) => item.render())}
        <AddedCards cards={ungrouped} position='end' />
      </ListGroup>
    </div>
  );
}

/** A group's heading, what it is for, and its cards; hidden while none of its cards renders. */
function ListGroup({
  id,
  title,
  description,
  children,
}: {
  readonly id: string;
  readonly title: string;
  readonly description?: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      // A card an application adds may render nothing for this viewer, so whether the group has a card is known only
      // once they render.
      className='hidden scroll-mt-20 flex-col gap-4 has-[li]:flex'
    >
      <div className='flex flex-col gap-1'>
        <h2 id={`${id}-title`} className='text-base font-medium'>
          {title}
        </h2>
        {description ? (
          <p className='text-sm text-muted-foreground'>{description}</p>
        ) : null}
      </div>
      <ul className={CARDS}>{children}</ul>
    </section>
  );
}

/**
 * An integration's card. Its state is its first line; one kept as a single connection that tests says who it signs in
 * as and when it was checked, as a connection's card always did; a family, or one with named entries, counts its
 * connections and what depends on them. Its one button leads to the integration's page: Connect before anything is
 * saved, Manage or View after. A plugin not enabled yet has a dashed card whose button says how to enable it.
 */
function IntegrationCard({
  card,
  title,
  description,
  editable,
  onEnable,
}: {
  readonly card: IntegrationCardModel;
  readonly title: string;
  readonly description: string | null;
  readonly editable: boolean;
  readonly onEnable: (entry: IntegrationCatalogEntryView) => void;
}): ReactElement {
  const { t, i18n } = useTranslation(INTEGRATIONS_NS);
  const state = cardState(card);
  const [first] = card.kinds;
  const icon = markOf(first?.form, title, card.manifest?.icon);
  const to = encodeURIComponent(card.key);
  if (state === 'notEnabled' && card.manifest) {
    const manifest = card.manifest;
    return (
      <IntegrationsPageCard
        dashed
        icon={icon}
        title={title}
        aside={<PurposeTags purposes={cardPurposes(card)} form={undefined} />}
      >
        <StateLine>
          <DisplayStateTag state='notEnabled' t={t} />
        </StateLine>
        {description ? (
          <p className='text-sm text-muted-foreground'>{description}</p>
        ) : null}
        <Button
          variant='outline'
          className='mt-auto w-full'
          aria-label={`${t('actions.howToEnable')} ${title}`}
          onClick={() => onEnable(manifest)}
        >
          {t('actions.howToEnable')}
        </Button>
      </IntegrationsPageCard>
    );
  }
  if (state === 'notConnected')
    return (
      <IntegrationsPageCard
        dashed
        icon={icon}
        title={title}
        aside={<PurposeTags purposes={cardPurposes(card)} form={first?.form} />}
      >
        <StateLine>
          <DisplayStateTag state='notConnected' t={t} />
        </StateLine>
        <p className='text-sm text-muted-foreground'>
          {description ?? t('page.connectHint')}
        </p>
        {editable ? (
          <Button
            variant='outline'
            className='mt-auto w-full'
            aria-label={`${t('actions.connect')} ${title}`}
            nativeButton={false}
            render={<Link to={to} />}
          >
            {t('actions.connect')}
          </Button>
        ) : null}
      </IntegrationsPageCard>
    );

  const [connection] = first?.connections ?? [];
  const single =
    isSingle(card) &&
    first?.connections.length === 1 &&
    first.staticEntries.length === 0 &&
    connection !== undefined;
  const testable = first?.definition?.testable !== false;
  const usage = usageCount(card);
  const usageForm = card.kinds.find((kind) => kind.form?.usage)?.form;
  const entriesForm = card.kinds.find((kind) => kind.form?.entries)?.form;
  return (
    <IntegrationsPageCard
      icon={icon}
      title={
        <>
          {title}
          {single && !connection.integrationRegistered ? (
            <span className='ml-2 text-xs font-normal text-muted-foreground'>
              {t('page.integrationMissing')}
            </span>
          ) : null}
        </>
      }
      aside={
        single ? (
          <PurposeTags
            purposes={
              tagsOf(connection, first.form, first.definition?.capabilities) ??
              cardPurposes(card)
            }
            form={first.form}
            missing={missingOf(connection)}
          />
        ) : (
          <PurposeTags purposes={cardPurposes(card)} form={first?.form} />
        )
      }
    >
      <dl className='grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm'>
        <dt className='flex h-6 items-center text-muted-foreground'>
          {t('columns.state')}
        </dt>
        <dd>
          {single && testable ? (
            <StateCell connection={connection} />
          ) : (
            <DisplayStateTag state={state} t={t} />
          )}
        </dd>
        {single && testable ? (
          <>
            <dt className='text-muted-foreground'>
              {accountLabel(first.form, t)}
            </dt>
            <dd
              className='min-w-0 truncate'
              title={accountOf(connection, first.form, t) ?? undefined}
            >
              {accountOf(connection, first.form, t) ?? '—'}
            </dd>
            <dt className='text-muted-foreground'>{t('columns.checkedAt')}</dt>
            <dd>{formatTime(connection.checkedAt, i18n.language)}</dd>
            {connection.lastError ? (
              <>
                <dt className='text-muted-foreground'>
                  {t('columns.lastError')}
                </dt>
                <dd
                  className='line-clamp-2 min-w-0 break-words text-destructive'
                  title={connection.lastError}
                >
                  {connection.lastError}
                </dd>
              </>
            ) : null}
          </>
        ) : null}
        {!isSingle(card) ? (
          <>
            <dt className='text-muted-foreground'>
              {entriesForm?.entries
                ? t(entriesForm.entries.title.key, {
                    ns: entriesForm.entries.title.ns,
                  })
                : t('card.entries')}
            </dt>
            <dd>
              {entriesForm?.entries
                ? t(entriesForm.entries.count.key, {
                    ns: entriesForm.entries.count.ns,
                    count: entryCount(card),
                  })
                : t('card.entriesCount', { count: entryCount(card) })}
            </dd>
          </>
        ) : null}
        {usage !== null && usageForm?.usage ? (
          <>
            <dt className='text-muted-foreground'>
              {t(usageForm.usage.title.key, { ns: usageForm.usage.title.ns })}
            </dt>
            <dd>
              {t(usageForm.usage.count.key, {
                ns: usageForm.usage.count.ns,
                count: usage,
              })}
            </dd>
          </>
        ) : null}
      </dl>
      <Button
        variant='outline'
        className='mt-auto w-full'
        // Every card has one: the integration tells them apart to a screen reader.
        aria-label={`${editable ? t('actions.manage') : t('actions.view')} ${title}`}
        nativeButton={false}
        render={<Link to={to} />}
      >
        {editable ? t('actions.manage') : t('actions.view')}
      </Button>
    </IntegrationsPageCard>
  );
}

function StateLine({
  children,
}: {
  readonly children: ReactNode;
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  return (
    <dl className='grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm'>
      <dt className='flex h-6 items-center text-muted-foreground'>
        {t('columns.state')}
      </dt>
      <dd>{children}</dd>
    </dl>
  );
}
