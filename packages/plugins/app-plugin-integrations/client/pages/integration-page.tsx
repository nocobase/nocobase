import { useService } from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useTranslation } from '@nocobase/i18n/client';
import { Loader2Icon, PlusIcon } from 'lucide-react';
import {
  type ReactElement,
  type ReactNode,
  Suspense,
  useCallback,
  useMemo,
  useState,
} from 'react';
import {
  useNavigate,
  useOutletContext,
  useParams,
  useResolvedPath,
  useSearchParams,
} from 'react-router';

import { Button } from '../components/ui/button.js';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../components/ui/tabs.js';
import { INTEGRATIONS_NS, INTEGRATIONS_SETTINGS } from '../constants.js';
import { EnableInstructions } from '../components/enable-dialog.js';
import { integrationFormsToken, integrationTabsToken } from '../registry.js';
import { integrationUi } from '../ui.js';
import type {
  ConnectionView,
  IntegrationCatalogEntryView,
  IntegrationCatalogMetaView,
  IntegrationStaticEntryView,
} from '../types.js';
import {
  type ConnectionBodyLayout,
  ConnectionBody,
  ConnectionEditor,
  DeleteDialog,
  DetailCard,
  SECTION_PARAM,
  DisplayStateTag,
  EnabledSwitch,
  ExtraActions,
  IntegrationHeader,
  PageMessage,
  TestButton,
  UsageLine,
} from './connection-parts.js';
import {
  markOf,
  removeLabelOf,
  useIntegrationCrumb,
} from './connection-utils.js';
import type { IntegrationsOutlet } from './integrations-page.js';
import {
  buildCards,
  cardDescription,
  cardPurposes,
  cardTitle,
  declarationTitle,
  inactivePurposes,
  isSingle,
  kindLabel,
  kindPurposes,
  kindTitle,
  pendingDeclarations,
  type IntegrationCardModel,
  type IntegrationKind,
} from './model.js';
import { useIntegrationsData } from './use-integrations.js';

// An integration's page: in the middle, as wide as the application's pages (`max-w-page`, 1440px in the template's
// theme), with the list's padding.
const PAGE = 'mx-auto flex w-full max-w-page flex-col gap-6 p-4 md:p-6';

/** The integration's card, its title and header, read the way the list reads them. */
function useCard(key: string): {
  readonly card: IntegrationCardModel | undefined;
  readonly loading: boolean;
  readonly error: unknown;
  readonly reload: () => void;
  readonly title: string | null;
  readonly header: ReactNode;
  readonly meta: IntegrationCatalogMetaView | undefined;
} {
  const { t, i18n } = useTranslation(INTEGRATIONS_NS);
  const forms = useService(integrationFormsToken);
  const data = useIntegrationsData();
  const loaded = Boolean(data.connections.data && data.definitions.data);
  const card = useMemo(
    () =>
      loaded
        ? buildCards({
            definitions: data.definitions.data?.data ?? [],
            connections: data.connections.data?.data ?? [],
            catalog: data.catalog.data?.data ?? [],
            forms,
          }).find(
            (candidate) =>
              candidate.key === key ||
              candidate.kinds.some((kind) => kind.id === key),
          )
        : undefined,
    [
      loaded,
      key,
      data.definitions.data,
      data.connections.data,
      data.catalog.data,
      forms,
    ],
  );
  const title = card ? cardTitle(card, t, i18n.language) : null;
  const [first] = card?.kinds ?? [];
  const header =
    card && title ? (
      <IntegrationHeader
        form={first?.form}
        mark={markOf(first?.form, title, card.manifest?.icon)}
        integrationTitle={title}
        description={cardDescription(card, t, i18n.language)}
        purposes={cardPurposes(card)}
        inactive={inactivePurposes(card)}
      />
    ) : null;
  return {
    card,
    loading: !loaded && !(data.connections.error ?? data.definitions.error),
    error: data.connections.error ?? data.definitions.error,
    reload: data.reload,
    title,
    header,
    meta: data.catalog.data?.meta,
  };
}

/** Loading, a failure to load, or an integration that is not there, in place of the page. */
function PagePlaceholder({
  loading,
  error,
  onRetry,
}: {
  readonly loading: boolean;
  readonly error: unknown;
  readonly onRetry: () => void;
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  return (
    <div className={PAGE}>
      {loading ? (
        <div className='flex items-center gap-2 text-sm text-muted-foreground'>
          <Loader2Icon className='size-4 animate-spin' />
          {t('page.loading')}
        </div>
      ) : error ? (
        <PageMessage>
          <span>{t('page.loadFailed')}</span>
          <Button variant='outline' size='sm' onClick={onRetry}>
            {t('actions.retry')}
          </Button>
        </PageMessage>
      ) : (
        <PageMessage>{t('detail.unknownIntegration')}</PageMessage>
      )}
    </div>
  );
}

/**
 * Route `/settings/integrations/:integration`: an external service by the id its card has, a tab for each kind it is
 * used for, and one for each plugin that declares it but is not registered, saying how to enable it; then the tabs
 * other plugins add. A kind kept as a single connection is that connection's page, or its form until one is saved; an
 * integration with named entries has a switcher above each form.
 */
export function IntegrationDetailPage(): ReactElement {
  const { integration: key = '' } = useParams();
  const outlet = useOutletContext<IntegrationsOutlet | undefined>();
  const { card, loading, error, reload, title, header, meta } = useCard(key);
  const manage = useCan({
    resource: { type: 'settings', id: INTEGRATIONS_SETTINGS },
    action: 'manage',
  });
  const [runsVersion, setRunsVersion] = useState(0);
  // A save, a test or a delete changes what this page and the list beneath it show, and records a run.
  const refresh = useCallback(() => {
    reload();
    outlet?.reload();
    setRunsVersion((value) => value + 1);
  }, [reload, outlet]);
  useIntegrationCrumb(
    useResolvedPath('..', { relative: 'path' }).pathname,
    title,
  );
  const pending = card ? pendingDeclarations(card) : [];
  if (!card || (card.kinds.length === 0 && pending.length === 0) || !title)
    return <PagePlaceholder loading={loading} error={error} onRetry={reload} />;
  const context: PanelContext = {
    card,
    title,
    editable: manage.can,
    runsVersion,
    refresh,
    meta,
  };
  return (
    <div className={PAGE}>
      {header}
      <KindTabs context={context} />
    </div>
  );
}

/**
 * Route `/settings/integrations/connect/:integration`: a new connection of one integration, by its own id, laid out as
 * its page will be; once saved, its integration's page.
 */
export function IntegrationConnectPage(): ReactElement {
  const { integration: id = '' } = useParams();
  const navigate = useNavigate();
  const outlet = useOutletContext<IntegrationsOutlet | undefined>();
  const { card, loading, error, reload, title, header } = useCard(id);
  useIntegrationCrumb(
    useResolvedPath('../..', { relative: 'path' }).pathname,
    title,
  );
  const kind = card?.kinds.find((candidate) => candidate.id === id);
  if (!card || !kind || !title)
    return <PagePlaceholder loading={loading} error={error} onRetry={reload} />;
  return (
    <div className={PAGE}>
      {header}
      <CreatePanel
        kind={kind}
        taken={[]}
        onCancel={() => void navigate('../..', { relative: 'path' })}
        onSaved={() => {
          outlet?.reload();
          void navigate(`../../${encodeURIComponent(card.key)}`, {
            relative: 'path',
            replace: true,
          });
        }}
      />
    </div>
  );
}

interface PanelContext {
  readonly card: IntegrationCardModel;
  readonly title: string;
  readonly editable: boolean;
  readonly runsVersion: number;
  readonly refresh: () => void;
  readonly meta: IntegrationCatalogMetaView | undefined;
}

/** Every saved connection of a card, the first of them what the tabs other plugins add are about. */
function connectionsOf(card: IntegrationCardModel): readonly ConnectionView[] {
  return card.kinds.flatMap((kind) => kind.connections);
}

/** A pending declaration's tab: its plugin's package, which no kind's id can be. */
const pendingTab = (entry: IntegrationCatalogEntryView) =>
  `enable:${entry.packageName}`;

/**
 * A service's page below its header: a tab for each kind, titled by what it is for (by its own title where another kind
 * of the card is for the same, or it names no purpose); one for each plugin that declares the service but is not
 * registered, marked Not enabled; then the tabs other plugins add for it, open once something is saved. A kind is a tab
 * even when it is the only one, so the page says what it is for, unless it names no purpose and nothing is beside it.
 * The open tab is the address's `tab`, the first not written there.
 */
function KindTabs({
  context,
}: {
  readonly context: PanelContext;
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const { card, editable } = context;
  const [params, setParams] = useSearchParams();
  const connections = connectionsOf(card);
  const [primary] = connections;
  const pending = pendingDeclarations(card);
  const registered = useService(integrationTabsToken).for(undefined, [
    card.key,
    ...card.kinds.map((kind) => kind.id),
  ]);
  // A single connection's page lists the tabs added for it itself.
  const extra = isSingle(card)
    ? []
    : registered.filter((tab) => (tab.integrations ?? []).length > 0);
  const ids = [
    ...card.kinds.map((kind) => kind.id),
    ...pending.map(pendingTab),
    ...extra.map((tab) => tab.id),
  ];
  const [only] = card.kinds;
  const [onlyPending] = pending;
  // One thing to show, nothing added beside it, and no purpose to name its tab by: no tab bar.
  if (ids.length === 1 && only && kindPurposes(only).length === 0)
    return <KindPanel kind={only} context={context} inTab={false} />;
  if (ids.length === 1 && onlyPending && onlyPending.purposes.length === 0)
    return <PendingPanel entry={onlyPending} context={context} />;
  const requested = params.get('tab');
  const open =
    requested && ids.includes(requested) ? requested : (ids[0] ?? '');
  const select = (value: unknown) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (typeof value !== 'string' || value === ids[0]) next.delete('tab');
        else next.set('tab', value);
        // A connection's own tab belongs to the kind's tab being left.
        next.delete(SECTION_PARAM);
        return next;
      },
      { replace: true },
    );
  return (
    <Tabs value={open} onValueChange={select} className='gap-4'>
      <TabsList
        variant='line'
        className='h-auto max-w-full flex-wrap justify-start border-b pb-1'
      >
        {card.kinds.map((kind) => (
          <TabsTrigger key={kind.id} value={kind.id} className='flex-none px-2'>
            {kindLabel(card, kind, t)}
          </TabsTrigger>
        ))}
        {pending.map((entry) => (
          <TabsTrigger
            key={entry.packageName}
            value={pendingTab(entry)}
            className='flex-none gap-1.5 px-2'
          >
            {declarationTitle(entry, t)}
            <span className='rounded-sm border border-dashed px-1 text-[0.625rem] leading-4 font-normal text-muted-foreground'>
              {t('state.notEnabled')}
            </span>
          </TabsTrigger>
        ))}
        {extra.map((tab) => (
          <TabsTrigger
            key={tab.id}
            value={tab.id}
            disabled={!primary}
            className='flex-none px-2'
          >
            {t(tab.title.key, { ns: tab.title.ns })}
          </TabsTrigger>
        ))}
      </TabsList>
      {card.kinds.map((kind) => (
        <TabsContent key={kind.id} value={kind.id} keepMounted>
          <KindPanel kind={kind} context={context} inTab />
        </TabsContent>
      ))}
      {pending.map((entry) => (
        <TabsContent key={entry.packageName} value={pendingTab(entry)}>
          <PendingPanel entry={entry} context={context} />
        </TabsContent>
      ))}
      {primary
        ? extra.map((tab) => (
            <TabsContent key={tab.id} value={tab.id} keepMounted>
              <DetailCard>
                <tab.Component
                  connection={primary}
                  connections={connections}
                  integration={card.key}
                  editable={editable}
                  ui={integrationUi}
                />
              </DetailCard>
            </TabsContent>
          ))
        : null}
    </Tabs>
  );
}

/** A plugin that declares the service but is not registered: that it is not enabled, and how to enable it. */
function PendingPanel({
  entry,
  context,
}: {
  readonly entry: IntegrationCatalogEntryView;
  readonly context: PanelContext;
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-wrap items-center gap-x-3 gap-y-1 text-sm'>
        <DisplayStateTag state='notEnabled' t={t} />
      </div>
      <DetailCard>
        <EnableInstructions
          entry={entry}
          title={context.title}
          meta={context.meta}
        />
      </DetailCard>
    </div>
  );
}

type Selection =
  | { readonly kind: 'connection'; readonly id: string }
  | { readonly kind: 'static'; readonly name: string }
  | { readonly kind: 'new' };

/** The name a new entry is offered: the integration's default, unless one of this page's entries has it. */
function suggestedName(
  kind: IntegrationKind,
  taken: readonly string[],
): string {
  const name = kind.definition?.config?.defaultName ?? '';
  return taken.includes(name) ? '' : name;
}

/**
 * One kind of an integration: its connection's page, its form until one is saved, or, for named entries, a switcher of
 * its entries above the open one, with Add another beside it. An entry of the configuration files shows read-only.
 */
function KindPanel({
  kind,
  context,
  inTab,
}: {
  readonly kind: IntegrationKind;
  readonly context: PanelContext;
  /** Whether it is in a tab of the page's own, below which a single connection's tabs go one level down. */
  readonly inTab: boolean;
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const navigate = useNavigate();
  const { card, editable, refresh } = context;
  const named = kind.definition?.config?.entries === 'named';
  const items: Selection[] = [
    ...kind.connections.map((connection): Selection => ({
      kind: 'connection',
      id: connection.id,
    })),
    ...kind.staticEntries.map((entry): Selection => ({
      kind: 'static',
      name: entry.name,
    })),
  ];
  const [chosen, setChosen] = useState<Selection>();
  // What is chosen and still there; else the first entry, or a new one when there is none.
  const exists = (selection: Selection | undefined) =>
    selection !== undefined &&
    (selection.kind === 'new'
      ? editable
      : items.some((item) => sameSelection(item, selection)));
  const selected: Selection = exists(chosen)
    ? chosen!
    : (items[0] ?? { kind: 'new' });
  const taken = card.kinds.flatMap((other) =>
    other.definition?.config?.path === kind.definition?.config?.path
      ? [
          ...other.connections.map((connection) => connection.name),
          ...other.staticEntries.map((entry) => entry.name),
        ]
      : [],
  );
  const nameOf = (item: Selection) =>
    item.kind === 'connection'
      ? (kind.connections.find((connection) => connection.id === item.id)
          ?.name ?? item.id)
      : item.kind === 'static'
        ? item.name
        : '';
  const switcher =
    named && (items.length > 1 || (items.length === 1 && editable)) ? (
      <div
        role='group'
        aria-label={t('detail.entries')}
        className='flex flex-wrap items-center gap-2'
      >
        {items.length > 1
          ? items.map((item) => (
              <Button
                key={nameOf(item)}
                type='button'
                size='sm'
                variant={sameSelection(item, selected) ? 'secondary' : 'ghost'}
                aria-pressed={sameSelection(item, selected)}
                onClick={() => setChosen(item)}
              >
                {nameOf(item)}
              </Button>
            ))
          : null}
        {editable ? (
          <Button
            type='button'
            size='sm'
            variant={selected.kind === 'new' ? 'secondary' : 'outline'}
            aria-pressed={selected.kind === 'new'}
            onClick={() => setChosen({ kind: 'new' })}
          >
            <PlusIcon data-icon='inline-start' />
            {t('actions.addAnother')}
          </Button>
        ) : null}
      </div>
    ) : null;

  let content: ReactNode;
  if (selected.kind === 'new')
    content = editable ? (
      <CreatePanel
        key={`new:${kind.id}`}
        kind={kind}
        taken={taken}
        onCancel={items[0] ? () => setChosen(items[0]) : undefined}
        onSaved={(id) => {
          setChosen({ kind: 'connection', id });
          refresh();
        }}
      />
    ) : (
      <PageMessage>{t('detail.nothingSaved')}</PageMessage>
    );
  else if (selected.kind === 'static') {
    const entry = kind.staticEntries.find(
      (candidate) => candidate.name === selected.name,
    )!;
    content = <StaticEntryPanel key={entry.name} kind={kind} entry={entry} />;
  } else {
    const connection = kind.connections.find(
      (candidate) => candidate.id === selected.id,
    )!;
    content = (
      <SavedPanel
        key={connection.id}
        kind={kind}
        connection={connection}
        context={context}
        layout={!isSingle(card) ? 'flat' : inTab ? 'nested' : 'page'}
        onDeleted={() => {
          setChosen(undefined);
          refresh();
          // A single connection gone, its page has nothing left to show: back to the list.
          if (isSingle(card))
            void navigate('..', { relative: 'path', replace: true });
        }}
      />
    );
  }
  return (
    <div className='flex flex-col gap-4'>
      {switcher}
      {content}
    </div>
  );
}

function sameSelection(left: Selection, right: Selection): boolean {
  if (left.kind !== right.kind) return false;
  if (left.kind === 'connection' && right.kind === 'connection')
    return left.id === right.id;
  if (left.kind === 'static' && right.kind === 'static')
    return left.name === right.name;
  return true;
}

/** A saved connection: where it stands, its form, Test where the integration tests, and Disconnect. */
function SavedPanel({
  kind,
  connection,
  context,
  layout,
  onDeleted,
}: {
  readonly kind: IntegrationKind;
  readonly connection: ConnectionView;
  readonly context: PanelContext;
  readonly layout: ConnectionBodyLayout;
  readonly onDeleted: () => void;
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const [deleting, setDeleting] = useState(false);
  const testable = kind.definition?.testable !== false;
  return (
    <>
      <ConnectionBody
        connection={connection}
        connections={connectionsOf(context.card)}
        integration={context.card.key}
        form={kind.form}
        definition={kind.definition}
        editable={context.editable}
        runsVersion={context.runsVersion}
        onChanged={context.refresh}
        layout={layout}
        moreActions={(unsaved) =>
          testable ? (
            <TestButton
              connection={connection}
              unsaved={unsaved}
              onChanged={context.refresh}
            />
          ) : null
        }
        onRemove={() => setDeleting(true)}
      />
      {deleting ? (
        <DeleteDialog
          connection={connection}
          form={kind.form}
          integrationTitle={
            isSingle(context.card) ? context.title : kindTitle(kind, t)
          }
          entryName={
            kind.definition?.config?.entries === 'named'
              ? connection.name
              : null
          }
          configured={Boolean(kind.definition?.config)}
          confirmLabel={removeLabelOf(kind.form, kind.definition, t)}
          onClose={() => setDeleting(false)}
          onDeleted={() => {
            setDeleting(false);
            onDeleted();
          }}
        />
      ) : null}
    </>
  );
}

/** A new connection of one kind: its state line with the enabled switch, then its form with Save and Cancel. */
function CreatePanel({
  kind,
  taken,
  onCancel,
  onSaved,
}: {
  readonly kind: IntegrationKind;
  /** The names entries under the same key already have. */
  readonly taken: readonly string[];
  readonly onCancel?: () => void;
  readonly onSaved: (id: string) => void;
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const [enabled, setEnabled] = useState(true);
  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-wrap items-center gap-x-3 gap-y-1 text-sm'>
        <DisplayStateTag state='notConnected' t={t} />
        <div className='ms-auto'>
          <EnabledSwitch checked={enabled} onCheckedChange={setEnabled} />
        </div>
      </div>
      <NotAppliedNotice kind={kind} />
      <ConnectionEditor
        mode='create'
        enabled={enabled}
        connection={null}
        form={kind.form}
        definition={kind.definition}
        integrationId={kind.id}
        defaultName={suggestedName(kind, taken)}
        frame={(content, actions) => (
          <DetailCard footer={actions}>{content}</DetailCard>
        )}
        onCancel={onCancel}
        onSaved={onSaved}
      />
    </div>
  );
}

/** Says, where the application never attached the overlay, that what is saved here is not applied. */
function NotAppliedNotice({
  kind,
}: {
  readonly kind: IntegrationKind;
}): ReactElement | null {
  const { t } = useTranslation(INTEGRATIONS_NS);
  if (!kind.definition?.config || kind.definition.config.applied) return null;
  return (
    <p
      role='status'
      className='rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground'
    >
      {t('form.notApplied')}
    </p>
  );
}

/**
 * An entry the configuration files or the application's code hold: shown with the integration's form, nothing to
 * change, and where it comes from. Its secret fields say only whether they are set.
 */
function StaticEntryPanel({
  kind,
  entry,
}: {
  readonly kind: IntegrationKind;
  readonly entry: IntegrationStaticEntryView;
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const Form = kind.form?.Form;
  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-wrap items-center gap-x-3 gap-y-1 text-sm'>
        <DisplayStateTag
          state={entry.enabled ? 'configured' : 'disabled'}
          t={t}
        />
        {kind.definition?.config?.entries === 'named' ? (
          <span className='font-medium'>{entry.name}</span>
        ) : null}
        <span className='text-muted-foreground'>
          {t(entry.source === 'config' ? 'source.config' : 'source.code')}
        </span>
        <UsageLine form={kind.form} usage={entry.usage} />
      </div>
      <DetailCard
        footer={
          <ExtraActions
            form={kind.form}
            props={{
              mode: 'view',
              integration: kind.id,
              connection: null,
              entry,
              name: entry.name,
              saved: true,
              enabled: entry.enabled,
              editable: false,
              unsaved: false,
              busy: false,
              save: null,
              remove: null,
              ui: integrationUi,
            }}
          />
        }
      >
        <p className='text-sm text-muted-foreground'>
          {t(
            entry.source === 'config'
              ? 'source.configReadOnly'
              : 'source.codeReadOnly',
          )}
        </p>
        {Form ? (
          <Suspense fallback={<Loader2Icon className='size-4 animate-spin' />}>
            <fieldset disabled className='contents'>
              <Form
                mode='edit'
                connection={null}
                settings={entry.settings}
                onSettingsChange={() => undefined}
                secrets={{}}
                onSecretsChange={() => undefined}
                secretsSet={entry.secretsSet}
                capabilities={[]}
                errors={{}}
                disabled
                name={entry.name}
                context={kind.definition?.context ?? {}}
                ui={integrationUi}
              />
            </fieldset>
          </Suspense>
        ) : null}
      </DetailCard>
    </div>
  );
}
