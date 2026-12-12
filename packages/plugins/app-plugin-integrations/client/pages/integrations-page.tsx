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
import { Link, Outlet, useLocation, useSearchParams } from 'react-router';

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
import { integrationUi } from '../ui.js';
import { DisplayStateTag, PurposeTags, StateCell } from './connection-parts.js';
import {
  accountLabel,
  accountOf,
  formatTime,
  markOf,
  missingOf,
  purposeLabel,
  tagsOf,
} from './connection-utils.js';
import {
  buildCards,
  cardDescription,
  cardPurposes,
  cardState,
  cardTitle,
  entryCount,
  inactivePurposes,
  isSingle,
  kindLabel,
  kindState,
  matchesPurpose,
  orderCards,
  pendingDeclarations,
  purposeOptions,
  selectedPurpose,
  usageCount,
  type IntegrationCardModel,
  type IntegrationKind,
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
 * Route `/settings/integrations`: one card per external service, everything the application uses it for together, and
 * one for each service a plugin declares that the application has not enabled; enabled ones first, then by title. The
 * address's `purpose` narrows them to what serves one purpose, such as `?purpose=mail`.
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
  const [enabling, setEnabling] = useState<IntegrationCardModel>();
  const [params, setParams] = useSearchParams();
  const loaded = Boolean(data.connections.data && data.definitions.data);
  const cards = useMemo(
    () =>
      loaded
        ? orderCards(
            buildCards({
              definitions: data.definitions.data?.data ?? [],
              connections: data.connections.data?.data ?? [],
              // A catalog that cannot be read leaves out the cards of plugins not enabled, and the manifests' titles.
              catalog: data.catalog.data?.data ?? [],
              forms,
            }),
            (card) => cardTitle(card, t, i18n.language),
            i18n.language,
          )
        : [],
    [
      loaded,
      data.definitions.data,
      data.connections.data,
      data.catalog.data,
      forms,
      t,
      i18n.language,
    ],
  );
  const groups = page.groups();
  const options = purposeOptions([
    ...cards.map(cardPurposes),
    ...[
      ...page.cards(),
      ...groups.flatMap((group) => page.cards(group.id)),
    ].map((card) => card.purposes ?? []),
  ]);
  const selected = selectedPurpose(params.get('purpose'), options);
  const select = (purpose: string | null) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (purpose === null) next.delete('purpose');
        else next.set('purpose', purpose);
        return next;
      },
      { replace: true },
    );
  // A link to a group (`#tasks`) lands on it once the cards are there to scroll to.
  const { hash } = useLocation();
  useEffect(() => {
    if (!loaded || hash.length < 2) return;
    document
      .getElementById(decodeURIComponent(hash.slice(1)))
      ?.scrollIntoView();
  }, [hash, loaded]);
  const error = data.connections.error ?? data.definitions.error;

  return (
    <div className='flex flex-col gap-6 p-4 md:p-6'>
      <header className='flex min-w-0 flex-col gap-1'>
        <h1 className='text-xl font-semibold'>{t('page.title')}</h1>
        <p className='text-sm text-muted-foreground'>{t('page.description')}</p>
      </header>
      {loaded && options.length > 0 ? (
        <PurposeFilter
          options={options}
          selected={selected}
          onSelect={select}
        />
      ) : null}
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
          selected={selected}
          items={cards
            .filter((card) => matchesPurpose(cardPurposes(card), selected))
            .map((card) => ({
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
          entries={pendingDeclarations(enabling)}
          title={cardTitle(enabling, t, i18n.language)}
          meta={data.catalog.data?.meta}
          onClose={() => setEnabling(undefined)}
        />
      ) : null}
      {/* An integration's page covers this one; it reloads it when it changes something. */}
      <Outlet context={{ reload: data.reload } satisfies IntegrationsOutlet} />
    </div>
  );
}

/**
 * The purposes the page can be narrowed to, All first: one pressed at a time, kept in the address so a reload or a
 * shared link keeps it.
 */
function PurposeFilter({
  options,
  selected,
  onSelect,
}: {
  readonly options: readonly string[];
  readonly selected: string | null;
  readonly onSelect: (purpose: string | null) => void;
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const item = (purpose: string | null, label: string) => (
    <Button
      key={purpose ?? ''}
      type='button'
      size='sm'
      variant={selected === purpose ? 'secondary' : 'ghost'}
      aria-pressed={selected === purpose}
      onClick={() => onSelect(purpose)}
    >
      {label}
    </Button>
  );
  return (
    <div
      role='group'
      aria-label={t('page.filter')}
      className='-mt-2 flex flex-wrap items-center gap-1'
    >
      {item(null, t('page.filterAll'))}
      {options.map((purpose) =>
        item(purpose, purposeLabel(t, purpose, undefined)),
      )}
    </div>
  );
}

/** One card of the list, with the purposes that place it in groups. */
interface ListItem {
  readonly key: string;
  readonly purposes: readonly string[];
  readonly render: () => ReactElement;
}

/** Cards an application adds, a lazy one waited for on its own; under a purpose, only those that name it. */
function AddedCards({
  cards,
  position,
  selected,
}: {
  readonly cards: readonly IntegrationCardDefinition[];
  readonly position: 'start' | 'end';
  readonly selected: string | null;
}): ReactNode {
  return cards
    .filter(
      (card) =>
        (card.position ?? 'end') === position &&
        matchesPurpose(card.purposes, selected),
    )
    .map(({ id, Component }) => (
      <Suspense key={id} fallback={null}>
        <Component ui={integrationUi} />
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
  selected,
  items,
}: {
  readonly groups: readonly IntegrationGroupDefinition[];
  readonly selected: string | null;
  readonly items: readonly ListItem[];
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const page = useService(integrationsPageToken);
  const ungrouped = page.cards();
  if (groups.length === 0)
    return (
      <ul className={CARDS}>
        <AddedCards cards={ungrouped} position='start' selected={selected} />
        {items.map((item) => item.render())}
        <AddedCards cards={ungrouped} position='end' selected={selected} />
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
            <AddedCards cards={cards} position='start' selected={selected} />
            {items
              .filter((item) => inGroup(item, group))
              .map((item) => item.render())}
            <AddedCards cards={cards} position='end' selected={selected} />
          </ListGroup>
        );
      })}
      <ListGroup id='other' title={t('page.otherGroup')}>
        <AddedCards cards={ungrouped} position='start' selected={selected} />
        {others.map((item) => item.render())}
        <AddedCards cards={ungrouped} position='end' selected={selected} />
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
 * An external service's card. Its state is its first line; one kept as a single connection that tests says who it signs
 * in as and when it was checked, as a connection's card always did; one with named entries counts them and what depends
 * on them; one used for several things has a line for each, with where it stands and what it holds. Its tags are what
 * it is used for, those a plugin not registered yet brings muted. Its one button leads to its page: Connect before
 * anything is saved, Manage or View after. A service none of whose plugins is enabled yet has a dashed card whose button
 * says how to enable them.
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
  readonly onEnable: (card: IntegrationCardModel) => void;
}): ReactElement {
  const { t, i18n } = useTranslation(INTEGRATIONS_NS);
  const state = cardState(card);
  const [first] = card.kinds;
  const icon = markOf(first?.form, title, card.manifest?.icon);
  const to = encodeURIComponent(card.key);
  const inactive = inactivePurposes(card);
  if (state === 'notEnabled' && card.manifest) {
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
          onClick={() => onEnable(card)}
        >
          {t('actions.howToEnable')}
        </Button>
      </IntegrationsPageCard>
    );
  }
  if (state === 'notConnected' && card.kinds.length === 1)
    return (
      <IntegrationsPageCard
        dashed
        icon={icon}
        title={title}
        aside={
          <PurposeTags
            purposes={cardPurposes(card)}
            form={first?.form}
            inactive={inactive}
          />
        }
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

  // Connect before anything is saved, for one who may; Manage or View after.
  const action =
    state === 'notConnected'
      ? editable
        ? t('actions.connect')
        : null
      : editable
        ? t('actions.manage')
        : t('actions.view');
  const button = action ? (
    <Button
      variant='outline'
      className='mt-auto w-full'
      // Every card has one: the integration tells them apart to a screen reader.
      aria-label={`${action} ${title}`}
      nativeButton={false}
      render={<Link to={to} />}
    >
      {action}
    </Button>
  ) : null;
  if (card.kinds.length > 1)
    return (
      <IntegrationsPageCard
        dashed={state === 'notConnected'}
        icon={icon}
        title={title}
        aside={
          <PurposeTags
            purposes={cardPurposes(card)}
            form={undefined}
            inactive={inactive}
          />
        }
      >
        <dl className='grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm'>
          {card.kinds.map((kind) => (
            <KindLine key={kind.id} card={card} kind={kind} />
          ))}
        </dl>
        {state === 'notConnected' && description ? (
          <p className='text-sm text-muted-foreground'>{description}</p>
        ) : null}
        {button}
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
            purposes={[
              ...new Set([
                ...(tagsOf(
                  connection,
                  first.form,
                  first.definition?.capabilities,
                ) ?? cardPurposes(card)),
                ...inactive,
              ]),
            ]}
            form={first.form}
            missing={missingOf(connection)}
            inactive={inactive}
          />
        ) : (
          <PurposeTags
            purposes={cardPurposes(card)}
            form={first?.form}
            inactive={inactive}
          />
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
      {button}
    </IntegrationsPageCard>
  );
}

/**
 * One kind's line on a card used for several things: what it is for, where it stands, and how many entries it holds
 * and what depends on them.
 */
function KindLine({
  card,
  kind,
}: {
  readonly card: IntegrationCardModel;
  readonly kind: IntegrationKind;
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const entries = entryCount({ kinds: [kind] });
  const usage = usageCount({ kinds: [kind] });
  const form = kind.form;
  const summary = [
    entries > 0
      ? form?.entries
        ? t(form.entries.count.key, {
            ns: form.entries.count.ns,
            count: entries,
          })
        : t('card.connectionsCount', { count: entries })
      : null,
    usage !== null && form?.usage
      ? t(form.usage.count.key, { ns: form.usage.count.ns, count: usage })
      : null,
  ].filter((part) => part !== null);
  return (
    <>
      <dt className='flex h-6 items-center text-muted-foreground'>
        {kindLabel(card, kind, t)}
      </dt>
      <dd className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1'>
        <DisplayStateTag state={kindState(kind)} t={t} />
        {summary.length > 0 ? (
          <span className='text-muted-foreground'>
            {summary.join(t('page.purposeSeparator'))}
          </span>
        ) : null}
      </dd>
    </>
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
