import {
  ApiClientError,
  usePageBreadcrumb,
  useApiClient,
  useService,
  useToaster,
} from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleCheckIcon,
  CircleMinusIcon,
  CircleXIcon,
  Loader2Icon,
  TriangleAlertIcon,
  RefreshCwIcon,
  UnplugIcon,
} from 'lucide-react';
import {
  type ReactElement,
  type ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Link,
  Outlet,
  useLocation,
  useNavigate,
  useOutletContext,
  useParams,
  useResolvedPath,
  useSearchParams,
} from 'react-router';

import { Button } from '../components/ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu.js';
import { FieldError, FieldGroup } from '../components/ui/field.js';
import { Label } from '../components/ui/label.js';
import { Switch } from '../components/ui/switch.js';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../components/ui/tabs.js';

import { IntegrationCopyField } from '../components/copy-field.js';
import { IntegrationsPageCard } from '../components/page-card.js';
import { INTEGRATIONS_NS, INTEGRATIONS_SETTINGS } from '../constants.js';
import {
  integrationFormsToken,
  integrationsPageToken,
  integrationTabsToken,
  type IntegrationFormDefinition,
  type IntegrationGroupDefinition,
  type IntegrationSecretsDraft,
} from '../registry.js';
import type {
  ConnectionCapabilityCheckView,
  ConnectionCapabilityView,
  IntegrationView,
  ConnectionRunView,
  ConnectionView,
} from '../types.js';

type T = (key: string, options?: Record<string, unknown>) => string;

function reasonOf(error: unknown): string | undefined {
  return error instanceof ApiClientError ? error.reason : undefined;
}

function statusOf(error: unknown): number | undefined {
  return error instanceof ApiClientError ? error.status : undefined;
}

/** A time in the interface's language, not the browser's. */
function formatTime(value: string | null, locale: string): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' });
}

/** What the list shows of a connection's state: one never checked is not called working. */
type DisplayState = 'disabled' | 'unchecked' | 'ok' | 'error';

function displayStateOf(connection: ConnectionView): DisplayState {
  if (!connection.enabled) return 'disabled';
  if (connection.state === 'error') return 'error';
  if (connection.state === 'ok' && connection.checkedAt) return 'ok';
  return 'unchecked';
}

/**
 * The account a connection is signed in as, from the identity its last successful test returned: the bot's or user's
 * name or login, and the workspace it belongs to when the integration has one.
 */
function accountOf(
  connection: ConnectionView,
  form: IntegrationFormDefinition | undefined,
  t: T,
): string | null {
  // The integration knows best what its identity is and where it lives; the guess below is for one that does not say.
  if (form?.describeIdentity)
    return form.describeIdentity(connection, (key, options) =>
      t(key, { ...options, ns: form.title.ns }),
    );
  const identity = connection.identity ?? {};
  const pick = (...keys: string[]) => {
    for (const key of keys) {
      const value = identity[key];
      if (typeof value === 'string' && value.trim()) return value.trim();
    }
    return null;
  };
  const parts = [
    pick('name', 'login', 'email', 'userId'),
    pick('teamName', 'workspace', 'tenantName'),
  ].filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join(' · ') : null;
}

/** What an integration calls the identity its connections sign in as: Account unless its form names it. */
function accountLabel(
  form: IntegrationFormDefinition | undefined,
  t: T,
): string {
  return form?.account
    ? t(form.account.key, { ns: form.account.ns })
    : t('columns.account');
}

/**
 * The name the page gives an integration's cards and pages: its family's, the service, when it has one, since the way it is
 * connected shows in the page's description and the card's account line; else its own.
 */
function nameOf(form: IntegrationFormDefinition, t: T): string {
  const title = form.family?.title ?? form.title;
  return t(title.key, { ns: title.ns });
}

/** How the page names a connection: its integration, and the account it signs in as once a check has read it. */
function labelOf(
  connection: ConnectionView,
  integrationTitle: string,
  form: IntegrationFormDefinition | undefined,
  t: T,
): string {
  const account = accountOf(connection, form, t);
  return account ? `${integrationTitle} · ${account}` : integrationTitle;
}

function useLoad<TData>(load: () => Promise<TData>) {
  const [state, setState] = useState<{
    readonly data?: TData;
    readonly error?: unknown;
  }>({});
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let active = true;
    load().then(
      (data) => {
        if (active) setState({ data });
      },
      (error: unknown) => {
        if (active) setState({ error });
      },
    );
    return () => {
      active = false;
    };
  }, [load, version]);
  const reload = useCallback(() => setVersion((value) => value + 1), []);
  return { ...state, reload };
}

/** Two settings documents with the same values, whatever the order of their keys. */
function sameSettings(
  left: Readonly<Record<string, unknown>>,
  right: Readonly<Record<string, unknown>>,
): boolean {
  const canonical = (value: unknown): unknown =>
    Array.isArray(value)
      ? value.map(canonical)
      : value && typeof value === 'object'
        ? Object.fromEntries(
            Object.entries(value as Record<string, unknown>)
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([key, item]) => [key, canonical(item)]),
          )
        : value;
  return JSON.stringify(canonical(left)) === JSON.stringify(canonical(right));
}

/**
 * The DOM event the connection form dispatches, bubbling, once a save succeeds. A host application whose leave guard
 * asks about any changed `<form>` (NocoBase templates' "Discard changes?") listens for it, so a saved connection is not
 * taken for unsaved input; an application without such a guard ignores it.
 */
export const FORM_SAVED_EVENT = 'nocobase:form-saved';

/**
 * The DOM event the connection form dispatches, bubbling, when a save starts (`detail.phase` `start`) and once it has
 * ended (`end`), a task after its last step. NocoBase templates whose leave guard listens for it (from 2.0.0-beta.11)
 * let the navigation a save makes leave without asking; earlier ones listen for `FORM_SAVED_EVENT`, which is still
 * dispatched once a save succeeds.
 */
export const FORM_SUBMIT_EVENT = 'nocobase:form-submit';

function announceSubmit(
  form: HTMLFormElement | null,
  phase: 'start' | 'end',
): void {
  // A form already gone, such as a new connection's once its page opens, has nobody left to tell.
  if (!form?.isConnected) return;
  form.dispatchEvent(
    new CustomEvent(FORM_SUBMIT_EVENT, { bubbles: true, detail: { phase } }),
  );
}

/** Route `/settings/integrations`: every connection to an external integration, its state, runs and test. */
export default function IntegrationsPage(): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const api = useApiClient();
  const forms = useService(integrationFormsToken);
  const manage = useCan({
    resource: { type: 'settings', id: INTEGRATIONS_SETTINGS },
    action: 'manage',
  });
  const loadConnections = useCallback(
    () =>
      api.request<{ data: ConnectionView[] }>({
        path: 'integrations/connections',
      }),
    [api],
  );
  const loadIntegrations = useCallback(
    () =>
      api.request<{ data: IntegrationView[] }>({
        path: 'integrations',
      }),
    [api],
  );
  const connections = useLoad(loadConnections);
  const integrations = useLoad(loadIntegrations);
  const groups = useService(integrationsPageToken).groups();
  // A link to a group (`#tasks`) lands on it once the cards are there to scroll to.
  const { hash } = useLocation();
  const loaded = Boolean(connections.data);
  useEffect(() => {
    if (!loaded || hash.length < 2) return;
    document
      .getElementById(decodeURIComponent(hash.slice(1)))
      ?.scrollIntoView();
  }, [hash, loaded]);

  // An integration can be connected when its server side is registered and a form for it is.
  const creatable = useMemo(
    () =>
      (integrations.data?.data ?? [])
        .map((integration) => forms.get(integration.id))
        .filter((form): form is IntegrationFormDefinition => Boolean(form)),
    [forms, integrations.data],
  );
  // Every integration a plugin brings shows on the page, connected or not: one with no connection yet has a card to connect it.
  const unconnected = useMemo(
    () =>
      creatable.filter(
        (form) =>
          !(connections.data?.data ?? []).some(
            (connection) => connection.integration === form.id,
          ),
      ),
    [creatable, connections.data],
  );
  // A family's integrations not yet connected share one card when more than one of them waits; the rest have their own.
  // Once one way of a family is connected the service is, so its other ways offer no card of their own.
  const waiting = useMemo(() => {
    const connected = new Set(
      (connections.data?.data ?? []).flatMap((connection) => {
        const family = forms.get(connection.integration)?.family?.id;
        return family === undefined ? [] : [family];
      }),
    );
    const cards: IntegrationFormDefinition[][] = [];
    const families = new Map<string, IntegrationFormDefinition[]>();
    for (const form of unconnected) {
      const family = form.family?.id;
      if (family !== undefined && connected.has(family)) continue;
      const members = family === undefined ? undefined : families.get(family);
      if (members) members.push(form);
      else {
        const card = [form];
        if (family !== undefined) families.set(family, card);
        cards.push(card);
      }
    }
    return cards;
  }, [connections.data, forms, unconnected]);
  const orderOf = (integration: string): number => {
    const index = creatable.findIndex((form) => form.id === integration);
    return index === -1 ? creatable.length : index;
  };
  const titleOf = useCallback(
    (integration: string) => {
      const form = forms.get(integration);
      return form ? t(form.title.key, { ns: form.title.ns }) : integration;
    },
    [forms, t],
  );
  const nameOfIntegration = useCallback(
    (integration: string) => {
      const form = forms.get(integration);
      return form ? nameOf(form, t) : integration;
    },
    [forms, t],
  );

  return (
    <div className='flex flex-col gap-6 p-4 md:p-6'>
      <header className='flex flex-wrap items-start justify-between gap-4'>
        <div className='flex min-w-0 flex-col gap-1'>
          <h1 className='text-xl font-semibold'>{t('page.title')}</h1>
          <p className='text-sm text-muted-foreground'>
            {t('page.description')}
          </p>
        </div>
      </header>
      {connections.error ? (
        <div
          role='alert'
          className='flex flex-wrap items-center gap-3 rounded-lg border p-4 text-sm'
        >
          <span>{t('page.loadFailed')}</span>
          <Button variant='outline' size='sm' onClick={connections.reload}>
            {t('actions.retry')}
          </Button>
        </div>
      ) : !connections.data ? (
        <div className='flex items-center gap-2 text-sm text-muted-foreground'>
          <Loader2Icon className='size-4 animate-spin' />
          {t('page.loading')}
        </div>
      ) : connections.data.data.length === 0 &&
        unconnected.length === 0 &&
        groups.length === 0 ? (
        <p className='rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground'>
          {t('page.empty')}
        </p>
      ) : (
        <ConnectionsList
          groups={groups}
          items={[
            ...connections.data.data.map((connection) => {
              const form = forms.get(connection.integration);
              const declared = integrations.data?.data.find(
                (integration) => integration.id === connection.integration,
              )?.capabilities;
              return {
                key: connection.id,
                integration: connection.integration,
                purposes: tagsOf(connection, form, declared) ?? [],
                render: () => (
                  <ConnectionCard
                    key={connection.id}
                    connection={connection}
                    form={form}
                    declared={declared}
                    integrationTitle={nameOfIntegration(connection.integration)}
                    editable={manage.can}
                    to={encodeURIComponent(connection.id)}
                  />
                ),
              };
            }),
            ...waiting.map(([form, ...others]) =>
              others.length === 0 || !form.family
                ? {
                    key: `integration:${form.id}`,
                    integration: form.id,
                    purposes: form.purposes ?? [],
                    render: () => (
                      <IntegrationCard
                        key={`integration:${form.id}`}
                        form={form}
                        integrationTitle={nameOfIntegration(form.id)}
                        editable={manage.can}
                        to={`connect/${encodeURIComponent(form.id)}`}
                      />
                    ),
                  }
                : {
                    key: `family:${form.family.id}`,
                    integration: form.id,
                    // In every group one of its ways serves, as each way's own card would be.
                    purposes: [
                      ...new Set(
                        [form, ...others].flatMap(
                          (item) => item.purposes ?? [],
                        ),
                      ),
                    ],
                    render: () => (
                      <FamilyCard
                        key={`family:${form.family?.id ?? form.id}`}
                        forms={[form, ...others]}
                        titleOf={titleOf}
                        editable={manage.can}
                      />
                    ),
                  },
            ),
          ]
            // In the order the integrations' plugins are registered, an integration's
            // connections together; an integration with no form here goes last. The sort is stable, so a
            // integration's connections keep the server's order, oldest first.
            .sort(
              (left, right) =>
                orderOf(left.integration) - orderOf(right.integration),
            )}
        />
      )}
      {/* A connection's page and an integration's connect page cover this one; they reload it when they change it. */}
      <Outlet
        context={{ reload: connections.reload } satisfies ConnectionsOutlet}
      />
    </div>
  );
}

/** One card of the list: a connection or an integration to connect, with the purposes that place it in groups. */
interface ListItem {
  readonly key: string;
  readonly integration: string;
  readonly purposes: readonly string[];
  readonly render: () => ReactElement;
}

/** The page's cards in one grid, at every width: a connection is read as a whole, not compared column by column. */
const CARDS = 'grid gap-3 sm:grid-cols-2 xl:grid-cols-3';

/**
 * The cards, in one list, or under the groups registered through `integrationsPageToken`: each group holds the cards
 * whose purposes it names, between the cards added to it, and those no group takes follow under Other. A group with
 * nothing to show is left out.
 */
function ConnectionsList({
  groups,
  items,
}: {
  readonly groups: readonly IntegrationGroupDefinition[];
  readonly items: readonly ListItem[];
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const page = useService(integrationsPageToken);
  if (groups.length === 0)
    return <ul className={CARDS}>{items.map((item) => item.render())}</ul>;
  const inGroup = (item: ListItem, group: IntegrationGroupDefinition) =>
    item.purposes.some((purpose) => group.purposes.includes(purpose));
  const others = items.filter(
    (item) => !groups.some((group) => inGroup(item, group)),
  );
  return (
    <div className='flex flex-col gap-10'>
      {groups.map((group) => {
        const cards = page.cards(group.id);
        const added = (position: 'start' | 'end') =>
          cards
            .filter((card) => (card.position ?? 'end') === position)
            .map(({ id, Component }) => (
              // A card may be lazy, to load with the page rather than with the application.
              <Suspense key={id} fallback={null}>
                <Component />
              </Suspense>
            ));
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
            {added('start')}
            {items
              .filter((item) => inGroup(item, group))
              .map((item) => item.render())}
            {added('end')}
          </ListGroup>
        );
      })}
      {others.length > 0 ? (
        <ListGroup id='other' title={t('page.otherGroup')}>
          {others.map((item) => item.render())}
        </ListGroup>
      ) : null}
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

function StateBadge({
  connection,
  t,
}: {
  readonly connection: ConnectionView;
  readonly t: T;
}): ReactElement {
  const state = displayStateOf(connection);
  if (state === 'ok') return <StatusTag tone='ok'>{t('state.ok')}</StatusTag>;
  if (state === 'error')
    return <StatusTag tone='error'>{t('state.error')}</StatusTag>;
  return (
    <StatusTag tone='idle'>
      {state === 'disabled' ? t('state.disabled') : t('state.unchecked')}
    </StatusTag>
  );
}

/**
 * Where a connection stands, as a word on a tinted tag. Connected uses the theme's status colours (`--status-success` in the
 * application template), falling back to the muted ones where an application defines none; an error is destructive;
 * not checked, disabled and not connected stay quiet.
 */
const STATUS_TONES = {
  ok: 'bg-[var(--status-success-background,var(--color-muted))] text-[var(--status-success,var(--color-foreground))]',
  error: 'bg-destructive/10 text-destructive dark:bg-destructive/20',
  idle: 'bg-muted text-muted-foreground',
  none: 'border border-dashed border-border text-muted-foreground',
} as const;

function StatusTag({
  tone,
  children,
}: {
  readonly tone: keyof typeof STATUS_TONES;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <span
      className={cn(
        'inline-flex h-6 shrink-0 items-center rounded-md px-2 text-xs font-medium whitespace-nowrap',
        STATUS_TONES[tone],
      )}
    >
      {children}
    </span>
  );
}

/** The badge, and below it how long a failing connection is paused and how often it failed in a row. */
const PURPOSES = new Set([
  'messaging',
  'issues',
  'pullRequests',
  'code',
  'notifications',
]);

/** A purpose's name: the integration's own where its form gives one (Jira's work items for `issues`), else this plugin's. */
function purposeLabel(
  t: T,
  purpose: string,
  form: IntegrationFormDefinition | undefined,
): string {
  const own = form?.purposeTitles?.[purpose];
  if (own) return t(own.key, { ns: own.ns });
  return PURPOSES.has(purpose) ? t(`purposes.${purpose}`) : purpose;
}

/**
 * What a connection's tags show: what it is switched on for, where its integration declares capabilities, and otherwise
 * what its integration is for.
 */
function tagsOf(
  connection: ConnectionView,
  form: IntegrationFormDefinition | undefined,
  declared: readonly ConnectionCapabilityView[] | undefined,
): readonly string[] | undefined {
  return declared && declared.length > 0
    ? connection.capabilities
    : form?.purposes;
}

/** The switched-on capabilities whose last test found a permission missing. */
function missingOf(connection: ConnectionView): ReadonlySet<string> {
  return new Set(
    connection.capabilities.filter(
      (id) => connection.capabilityChecks?.[id]?.state === 'missing',
    ),
  );
}

/** What an integration's connection is for, as quiet tags at the top right of its card; one lacking a permission is marked. */
function PurposeTags({
  purposes,
  form,
  missing,
}: {
  readonly purposes: readonly string[] | undefined;
  /** The integration's form, for its own names of the purposes. */
  readonly form: IntegrationFormDefinition | undefined;
  readonly missing?: ReadonlySet<string>;
}): ReactElement | null {
  const { t } = useTranslation(INTEGRATIONS_NS);
  if (!purposes || purposes.length === 0) return null;
  return (
    <div className='flex shrink-0 flex-wrap justify-end gap-1'>
      {purposes.map((purpose) =>
        missing?.has(purpose) ? (
          <span
            key={purpose}
            title={t('capabilities.missingTag')}
            className='inline-flex h-6 items-center gap-1 rounded-md bg-destructive/10 px-2 text-xs whitespace-nowrap text-destructive dark:bg-destructive/20'
          >
            <TriangleAlertIcon aria-hidden className='size-3' />
            {purposeLabel(t, purpose, form)}
            <span className='sr-only'>{t('capabilities.missingTag')}</span>
          </span>
        ) : (
          <span
            key={purpose}
            className='inline-flex h-6 items-center rounded-md bg-muted px-2 text-xs whitespace-nowrap text-muted-foreground'
          >
            {purposeLabel(t, purpose, form)}
          </span>
        ),
      )}
    </div>
  );
}

function StateCell({
  connection,
}: {
  readonly connection: ConnectionView;
}): ReactElement {
  const { t, i18n } = useTranslation(INTEGRATIONS_NS);
  // The server clears it on the next success; a pause that has just run out still shows until the list reloads.
  const paused = connection.state === 'error' ? connection.pausedUntil : null;
  return (
    <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
      <StateBadge connection={connection} t={t} />
      {paused ? (
        <span className='text-xs text-muted-foreground'>
          {t('state.pausedUntil', { time: formatTime(paused, i18n.language) })}
        </span>
      ) : null}
      {connection.failures > 0 ? (
        <span className='text-xs text-muted-foreground'>
          {t('state.failures', { count: connection.failures })}
        </span>
      ) : null}
    </div>
  );
}

/** Tests a connection against its integration and says how it went. */
function useConnectionTest(
  connection: ConnectionView,
  onChanged: () => void,
): { readonly testing: boolean; readonly test: () => Promise<void> } {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const api = useApiClient();
  const toaster = useToaster();
  const form = useService(integrationFormsToken).get(connection.integration);
  const [testing, setTesting] = useState(false);
  async function test(): Promise<void> {
    setTesting(true);
    try {
      const { data } = await api.request<{
        data: {
          state: string;
          error: string | null;
          connection?: ConnectionView;
        };
      }>({
        path: `integrations/connections/${encodeURIComponent(connection.id)}/test`,
        method: 'POST',
      });
      const missing = data.connection
        ? missingOf(data.connection)
        : new Set<string>();
      if (data.state === 'succeeded' && missing.size > 0)
        toaster.show({
          type: 'warning',
          title: t('test.capabilitiesMissing'),
          description: [...missing]
            .map((id) => purposeLabel(t, id, form))
            .join(t('capabilities.separator')),
        });
      else if (data.state === 'succeeded')
        toaster.show({ type: 'success', title: t('test.succeeded') });
      else
        toaster.show({
          type: 'error',
          title:
            data.state === 'skipped' ? t('test.skipped') : t('test.failed'),
          ...(data.error ? { description: data.error } : {}),
        });
    } catch {
      toaster.show({ type: 'error', title: t('test.failed') });
    } finally {
      setTesting(false);
      onChanged();
    }
  }
  return { testing, test };
}

function TestButton({
  connection,
  unsaved = false,
  onChanged,
}: {
  readonly connection: ConnectionView;
  /** The form has changes not saved yet: a test checks what is saved, so it waits for them. */
  readonly unsaved?: boolean;
  readonly onChanged: () => void;
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const { testing, test } = useConnectionTest(connection, onChanged);
  return (
    <Button
      type='button'
      variant='ghost'
      // Text-only, so its padding goes: the gap before it then measures text to text, as it does after it.
      className='ms-3 px-0 hover:bg-transparent hover:text-foreground/70'
      disabled={testing || unsaved || !connection.integrationRegistered}
      onClick={() => void test()}
    >
      {testing ? (
        <Loader2Icon data-icon='inline-start' className='animate-spin' />
      ) : (
        <RefreshCwIcon data-icon='inline-start' />
      )}
      {t('actions.testConnection')}
    </Button>
  );
}

function ConnectionCard({
  connection,
  form,
  declared,
  integrationTitle,
  editable,
  to,
}: {
  readonly connection: ConnectionView;
  readonly form: IntegrationFormDefinition | undefined;
  /** What its integration's server side declares it can be switched on for. */
  readonly declared: readonly ConnectionCapabilityView[] | undefined;
  readonly integrationTitle: string;
  readonly editable: boolean;
  /** The connection's page, relative to this one. */
  readonly to: string;
}): ReactElement {
  const { t, i18n } = useTranslation(INTEGRATIONS_NS);
  // Every card has the same lines, even where one repeats another, so cards line up and read alike.
  const account = accountOf(connection, form, t);

  return (
    <IntegrationsPageCard
      icon={markOf(form, integrationTitle)}
      title={
        <>
          {integrationTitle}
          {connection.integrationRegistered ? null : (
            <span className='ml-2 text-xs font-normal text-muted-foreground'>
              {t('page.integrationMissing')}
            </span>
          )}
        </>
      }
      aside={
        <PurposeTags
          purposes={tagsOf(connection, form, declared)}
          form={form}
          missing={missingOf(connection)}
        />
      }
    >
      <dl className='grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm'>
        <dt className='flex h-6 items-center text-muted-foreground'>
          {t('columns.state')}
        </dt>
        <dd>
          <StateCell connection={connection} />
        </dd>
        <dt className='text-muted-foreground'>{accountLabel(form, t)}</dt>
        <dd className='min-w-0 truncate' title={account ?? undefined}>
          {account ?? '—'}
        </dd>
        <dt className='text-muted-foreground'>{t('columns.checkedAt')}</dt>
        <dd>{formatTime(connection.checkedAt, i18n.language)}</dd>
        {connection.lastError ? (
          <>
            <dt className='text-muted-foreground'>{t('columns.lastError')}</dt>
            <dd
              className='line-clamp-2 min-w-0 break-words text-destructive'
              title={connection.lastError}
            >
              {connection.lastError}
            </dd>
          </>
        ) : null}
      </dl>
      {/* The one way in, laid out as an unconnected integration's Connect: the connection's page is where it is tested,
          edited and disconnected. */}
      <Button
        variant='outline'
        className='mt-auto w-full'
        // Every card has one: the integration tells them apart to a screen reader.
        aria-label={`${editable ? t('actions.manage') : t('actions.view')} ${integrationTitle}`}
        nativeButton={false}
        render={<Link to={to} />}
      >
        {editable ? t('actions.manage') : t('actions.view')}
      </Button>
    </IntegrationsPageCard>
  );
}

/** An integration whose plugin is enabled but which has no connection yet: the same card, with a button to connect it. */
function IntegrationCard({
  form,
  integrationTitle,
  editable,
  to,
}: {
  readonly form: IntegrationFormDefinition;
  readonly integrationTitle: string;
  readonly editable: boolean;
  /** The integration's connect page, relative to this one. */
  readonly to: string;
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  return (
    <IntegrationsPageCard
      dashed
      icon={markOf(form, integrationTitle)}
      title={integrationTitle}
      aside={<PurposeTags purposes={form.purposes} form={form} />}
    >
      <dl className='grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm'>
        <dt className='flex h-6 items-center text-muted-foreground'>
          {t('columns.state')}
        </dt>
        <dd>
          <StatusTag tone='none'>{t('state.notConnected')}</StatusTag>
        </dd>
      </dl>
      <p className='text-sm text-muted-foreground'>{t('page.connectHint')}</p>
      {editable ? (
        <Button
          variant='outline'
          className='mt-auto w-full'
          aria-label={`${t('actions.connect')} ${integrationTitle}`}
          nativeButton={false}
          render={<Link to={to} />}
        >
          {t('actions.connect')}
        </Button>
      ) : null}
    </IntegrationsPageCard>
  );
}

/**
 * The integrations of one family not yet connected, such as a chat service's bot and a channel's webhook: one card named
 * for the service, with every purpose its ways serve, whose Connect asks which way before opening that integration's
 * connect page. Each way in the menu says what it is for, so the choice reads without knowing the integrations.
 */
function FamilyCard({
  forms,
  titleOf,
  editable,
}: {
  /** Two or more, the first giving the card its icon. */
  readonly forms: readonly IntegrationFormDefinition[];
  readonly titleOf: (integration: string) => string;
  readonly editable: boolean;
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const navigate = useNavigate();
  const [first] = forms;
  const family = first.family;
  const title = family ? t(family.title.key, { ns: family.title.ns }) : '';
  const purposes = [...new Set(forms.flatMap((form) => form.purposes ?? []))];
  return (
    <IntegrationsPageCard
      dashed
      icon={markOf(first, title)}
      title={title}
      aside={<PurposeTags purposes={purposes} form={first} />}
    >
      <dl className='grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm'>
        <dt className='flex h-6 items-center text-muted-foreground'>
          {t('columns.state')}
        </dt>
        <dd>
          <StatusTag tone='none'>{t('state.notConnected')}</StatusTag>
        </dd>
      </dl>
      <p className='text-sm text-muted-foreground'>{t('page.connectHint')}</p>
      {editable ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant='outline'
                className='mt-auto w-full'
                aria-label={`${t('actions.connect')} ${title}`}
              />
            }
          >
            {t('actions.connect')}
            <ChevronDownIcon data-icon='inline-end' />
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {forms.map((form) => (
              <DropdownMenuItem
                key={form.id}
                className='flex-col items-start gap-0.5 py-1.5'
                onClick={() =>
                  void navigate(`connect/${encodeURIComponent(form.id)}`)
                }
              >
                <span className='font-medium'>{titleOf(form.id)}</span>
                <span className='text-xs text-muted-foreground'>
                  {(form.purposes ?? [])
                    .map((purpose) => purposeLabel(t, purpose, form))
                    .join(t('page.purposeSeparator'))}
                </span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </IntegrationsPageCard>
  );
}

/** What the connections page hands the pages that cover it. */
interface ConnectionsOutlet {
  /** Reads the connections again, after a page changed one. */
  readonly reload: () => void;
}

// A connection's page and an integration's connect page: in the middle, as wide as the application's pages (`max-w-page`,
// 1440px in the template's theme), with the list's padding.
const PAGE = 'mx-auto flex w-full max-w-page flex-col gap-6 p-4 md:p-6';

/** Route `/settings/integrations/connect/:integration`: connecting an integration through its form. */
export function IntegrationConnectPage(): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const { integration = '' } = useParams();
  const forms = useService(integrationFormsToken);
  const navigate = useNavigate();
  const outlet = useOutletContext<ConnectionsOutlet | undefined>();
  const [enabled, setEnabled] = useState(true);
  const api = useApiClient();
  const loadIntegrations = useCallback(
    () =>
      api.request<{ data: IntegrationView[] }>({
        path: 'integrations',
      }),
    [api],
  );
  const integrations = useLoad(loadIntegrations);
  const form = forms.get(integration);
  const declared =
    integrations.data?.data.find((item) => item.id === integration)
      ?.capabilities ?? [];
  // The tabs the connection's page will have once it is saved: a section for each purpose switched on by default, in
  // the order of the switches, then Runs.
  const defaults = declared.length
    ? declared.filter((item) => item.default).map((item) => item.id)
    : (form?.purposes ?? []);
  const sections = useService(integrationTabsToken).for(form);
  const laterTabs = [
    ...sections
      .map((tab) => ({
        tab,
        rank: Math.min(
          ...tab.purposes
            .map((purpose) => defaults.indexOf(purpose))
            .filter((index) => index >= 0),
        ),
      }))
      .filter(({ rank }) => Number.isFinite(rank))
      .sort((a, b) => a.rank - b.rank)
      .map(({ tab }) => ({
        id: tab.id,
        title: t(tab.title.key, { ns: tab.title.ns }),
      })),
    ...(form && form.runs !== false
      ? [{ id: RUNS_TAB, title: t('detail.runs') }]
      : []),
  ];
  const integrationTitle = form ? nameOf(form, t) : null;
  useIntegrationCrumb(
    useResolvedPath('../..', { relative: 'path' }).pathname,
    integrationTitle,
  );
  if (!form)
    return (
      <div className={PAGE}>
        <PageMessage>{t('detail.unknownIntegration')}</PageMessage>
      </div>
    );
  return (
    <div className={PAGE}>
      <IntegrationHeader
        form={form}
        integrationTitle={integrationTitle ?? integration}
      />
      {/* A new connection starts with what the integration switches on by default, so the form waits for the integration. */}
      {!integrations.data ? (
        integrations.error ? (
          <PageMessage>
            <span>{t('page.loadFailed')}</span>
            <Button variant='outline' size='sm' onClick={integrations.reload}>
              {t('actions.retry')}
            </Button>
          </PageMessage>
        ) : (
          <div className='flex items-center gap-2 text-sm text-muted-foreground'>
            <Loader2Icon className='size-4 animate-spin' />
            {t('page.loading')}
          </div>
        )
      ) : (
        <ConnectionEditor
          mode='create'
          enabled={enabled}
          connection={null}
          form={form}
          declared={declared}
          // Laid out as a saved connection's page is: its state and the switch above the tabs, the form under the
          // Connection tab, and the tabs a saved connection gains shown but not yet open.
          frame={(content, actions) => (
            <div className='flex flex-col gap-4'>
              <div className='flex flex-wrap items-center gap-x-3 gap-y-1 text-sm'>
                <StatusTag tone='none'>{t('state.notConnected')}</StatusTag>
                <div className='ms-auto'>
                  <EnabledSwitch
                    checked={enabled}
                    onCheckedChange={setEnabled}
                  />
                </div>
              </div>
              <Tabs value={CONNECTION_TAB} className='gap-4'>
                <TabsList
                  variant='line'
                  className='h-auto max-w-full flex-wrap justify-start border-b pb-1'
                >
                  <TabsTrigger
                    value={CONNECTION_TAB}
                    className='flex-none px-2'
                  >
                    {t('detail.connection')}
                  </TabsTrigger>
                  {laterTabs.map((tab) => (
                    <TabsTrigger
                      key={tab.id}
                      value={tab.id}
                      disabled
                      className='flex-none px-2'
                    >
                      {tab.title}
                    </TabsTrigger>
                  ))}
                </TabsList>
                <TabsContent value={CONNECTION_TAB}>
                  <DetailCard footer={actions}>{content}</DetailCard>
                </TabsContent>
              </Tabs>
            </div>
          )}
          onCancel={() => void navigate('../..', { relative: 'path' })}
          // Once connected, the connection's own page shows how it stands and its runs.
          onSaved={(id) => {
            outlet?.reload();
            void navigate(`../../${encodeURIComponent(id)}`, {
              relative: 'path',
              replace: true,
            });
          }}
        />
      )}
    </div>
  );
}

/** Route `/settings/integrations/:connectionId`: one connection, how it stands, its form and its runs. */
export function ConnectionDetailPage(): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const { connectionId = '' } = useParams();
  const api = useApiClient();
  const forms = useService(integrationFormsToken);
  const navigate = useNavigate();
  const outlet = useOutletContext<ConnectionsOutlet | undefined>();
  const manage = useCan({
    resource: { type: 'settings', id: INTEGRATIONS_SETTINGS },
    action: 'manage',
  });
  const loadConnection = useCallback(
    () =>
      api.request<{ data: ConnectionView }>({
        path: `integrations/connections/${encodeURIComponent(connectionId)}`,
      }),
    [api, connectionId],
  );
  const loadIntegrations = useCallback(
    () =>
      api.request<{ data: IntegrationView[] }>({
        path: 'integrations',
      }),
    [api],
  );
  const detail = useLoad(loadConnection);
  const reloadDetail = detail.reload;
  const integrations = useLoad(loadIntegrations);
  const [deleting, setDeleting] = useState(false);
  const [runsVersion, setRunsVersion] = useState(0);
  // A test or a save changes the connection and records a run, so both are read again, and the list beneath.
  const refresh = useCallback(() => {
    reloadDetail();
    outlet?.reload();
    setRunsVersion((value) => value + 1);
  }, [reloadDetail, outlet]);

  const connection = detail.data?.data;
  const form = connection ? forms.get(connection.integration) : undefined;
  const integrationView = connection
    ? integrations.data?.data.find(
        (integration) => integration.id === connection.integration,
      )
    : undefined;
  const declared = integrationView?.capabilities;
  const integrationTitle = connection
    ? form
      ? nameOf(form, t)
      : connection.integration
    : null;
  useIntegrationCrumb(
    useResolvedPath('..', { relative: 'path' }).pathname,
    integrationTitle,
  );
  if (!connection)
    return (
      <div className={PAGE}>
        {detail.error ? (
          statusOf(detail.error) === 404 ? (
            <PageMessage>{t('detail.notFound')}</PageMessage>
          ) : (
            <PageMessage>
              <span>{t('page.loadFailed')}</span>
              <Button variant='outline' size='sm' onClick={detail.reload}>
                {t('actions.retry')}
              </Button>
            </PageMessage>
          )
        ) : (
          <div className='flex items-center gap-2 text-sm text-muted-foreground'>
            <Loader2Icon className='size-4 animate-spin' />
            {t('page.loading')}
          </div>
        )}
      </div>
    );
  return (
    <div className={PAGE}>
      <IntegrationHeader
        form={form}
        integrationTitle={integrationTitle ?? connection.integration}
        purposes={tagsOf(connection, form, declared)}
        missing={missingOf(connection)}
      />
      <ConnectionBody
        moreActions={(unsaved) => (
          <>
            <TestButton
              connection={connection}
              unsaved={unsaved}
              onChanged={refresh}
            />
            <Button
              type='button'
              variant='ghost'
              className='ms-3 px-0 text-destructive hover:bg-transparent hover:text-destructive/70'
              onClick={() => setDeleting(true)}
            >
              <UnplugIcon data-icon='inline-start' />
              {t('actions.delete')}
            </Button>
          </>
        )}
        connection={connection}
        form={form}
        declared={declared ?? []}
        takesWebhooks={Boolean(integrationView?.webhook)}
        editable={manage.can}
        runsVersion={runsVersion}
        onChanged={refresh}
      />
      {deleting ? (
        <DeleteDialog
          connection={connection}
          form={form}
          integrationTitle={integrationTitle ?? connection.integration}
          onClose={() => setDeleting(false)}
          // The connection is gone, so its page is too.
          onDeleted={() => {
            outlet?.reload();
            void navigate('..', { relative: 'path', replace: true });
          }}
        />
      ) : null}
    </div>
  );
}

/**
 * The header's trail on a connection's page and an integration's connect page: the connections list, then the integration by
 * name in place of the route's generic title. Until the integration is known the route's own trail shows.
 */
function useIntegrationCrumb(
  listPath: string,
  integrationTitle: string | null,
): void {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const listLabel = t('navigation.connections');
  const levels = useMemo(
    () =>
      integrationTitle
        ? [{ label: listLabel, to: listPath }, { label: integrationTitle }]
        : null,
    [listLabel, listPath, integrationTitle],
  );
  usePageBreadcrumb(levels);
}

/** The connection page's own tabs, around those other plugins register: the connection itself first, its runs last. */
const CONNECTION_TAB = 'connection';
const RUNS_TAB = 'runs';

/**
 * A connection's page below its header: where the connection stands, then tabs. Connection holds its form (and, where
 * the integration takes them, its webhook); a tab for each section a plugin registers for a switched-on purpose, in the
 * order of the capability switches, such as Chats and Notifications; then Runs. The open tab is the address's `tab`, so
 * a link can open one. Every panel stays mounted, so a typed change survives a look at another tab, and a tab whose
 * section reports failures shows how many on its trigger.
 */
function ConnectionBody({
  connection,
  form,
  declared,
  takesWebhooks,
  editable,
  runsVersion,
  moreActions,
  onChanged,
}: {
  readonly connection: ConnectionView;
  readonly form: IntegrationFormDefinition | undefined;
  /** What the integration declares a connection can be switched on for. */
  readonly declared: readonly ConnectionCapabilityView[];
  readonly takesWebhooks: boolean;
  readonly editable: boolean;
  /** Shown after an editor's Save connection: Test connection and Disconnect, told whether the form has unsaved changes. */
  readonly moreActions: (unsaved: boolean) => ReactNode;
  /** Changes whenever the runs are to be read again. */
  readonly runsVersion: number;
  readonly onChanged: () => void;
}): ReactElement {
  const { t, i18n } = useTranslation(INTEGRATIONS_NS);
  // What other plugins show for an integration of this purpose, such as its chats: a card each, between the form and the runs.
  // Where the integration declares capabilities, only for those the saved connection is switched on for: a connection with
  // chat off shows no chats.
  const switchedOn = tagsOf(connection, form, declared) ?? [];
  const rank = (purposes: readonly string[]) => {
    const found = purposes
      .map((purpose) => switchedOn.indexOf(purpose))
      .filter((index) => index >= 0);
    return found.length ? Math.min(...found) : switchedOn.length;
  };
  const tabs = useService(integrationTabsToken)
    .for(form)
    .filter((tab) =>
      tab.purposes.some((purpose) => switchedOn.includes(purpose)),
    )
    // As the capability switches are ordered, the order they were registered in where two share one.
    .map((tab, index) => ({ tab, index }))
    .sort(
      (a, b) =>
        rank(a.tab.purposes) - rank(b.tab.purposes) || a.index - b.index,
    )
    .map(({ tab }) => tab);
  const [alerts, setAlerts] = useState<Readonly<Record<string, number>>>({});
  const reportAlerts = useCallback(
    (id: string) => (count: number) =>
      setAlerts((current) =>
        current[id] === count ? current : { ...current, [id]: count },
      ),
    [],
  );
  const [params, setParams] = useSearchParams();
  const [enabled, setEnabled] = useState(connection.enabled);
  const paused = connection.state === 'error' ? connection.pausedUntil : null;
  const account = accountOf(connection, form, t);
  // Where the connection stands in one line, above the tabs; failures and a pause show only when there are any. When it
  // was last checked is the newest run, on the Runs tab.
  const status = (
    <div className='flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm'>
      <StateBadge connection={connection} t={t} />
      {account ? (
        <span
          className='min-w-0 truncate text-muted-foreground'
          title={account}
        >
          {t('detail.signedInAs', {
            label: accountLabel(form, t),
            account,
          })}
        </span>
      ) : null}
      {connection.failures > 0 ? (
        <span className='text-muted-foreground'>
          {t('detail.failures')} {connection.failures}
        </span>
      ) : null}
      {paused ? (
        <span className='text-muted-foreground'>
          {t('detail.pausedUntil')} {formatTime(paused, i18n.language)}
        </span>
      ) : null}
      {/* On every tab, and saved with the form, on the Connection tab, like any other change. */}
      {editable ? (
        <div className='ms-auto'>
          <EnabledSwitch checked={enabled} onCheckedChange={setEnabled} />
        </div>
      ) : null}
    </div>
  );
  const lastError = connection.lastError ? (
    <p
      role='alert'
      className='rounded-md bg-destructive/10 px-3 py-2 text-sm break-words text-destructive'
    >
      {connection.lastError}
    </p>
  ) : null;
  const webhook = takesWebhooks ? (
    <IntegrationWebhookSection connection={connection} />
  ) : null;
  // A form that places the webhook itself, beside its secrets, gets no second one below it.
  const editorWebhook = form?.webhookInForm ? null : webhook;
  // An integration with nothing scheduled says so, and its page has no Runs card.
  const showsRuns = form?.runs !== false;
  const editor = editable ? (
    <ConnectionEditor
      mode='edit'
      enabled={enabled}
      connection={connection}
      form={form}
      declared={declared}
      frame={(content, actions) => (
        <DetailCard footer={actions}>
          {lastError}
          {content}
          {editorWebhook}
        </DetailCard>
      )}
      moreActions={moreActions}
      onSaved={onChanged}
    />
  ) : (
    <DetailCard>
      {lastError}
      <CapabilityList connection={connection} form={form} declared={declared} />
      {webhook}
    </DetailCard>
  );
  const runs = showsRuns ? (
    <DetailCard description={t('runs.description')}>
      {takesWebhooks ? (
        <WebhookReceipts key={runsVersion} connection={connection} />
      ) : null}
      <RunsList key={runsVersion} connection={connection} />
    </DetailCard>
  ) : null;
  const ids = [
    CONNECTION_TAB,
    ...tabs.map((tab) => tab.id),
    ...(showsRuns ? [RUNS_TAB] : []),
  ];
  // Nothing beside the connection itself: no tabs to choose between.
  if (ids.length === 1)
    return (
      <div className='flex flex-col gap-4'>
        {status}
        {editor}
      </div>
    );
  const requested = params.get('tab');
  const open =
    requested && ids.includes(requested) ? requested : CONNECTION_TAB;
  const select = (value: unknown) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value === CONNECTION_TAB || typeof value !== 'string')
          next.delete('tab');
        else next.set('tab', value);
        return next;
      },
      { replace: true },
    );
  const trigger = (id: string, title: string, count: number) => (
    <TabsTrigger
      key={id}
      value={id}
      className='flex-none px-2'
      // The count is read out with what it counts.
      aria-label={
        count > 0
          ? `${title}, ${t('detail.tabFailures', { count })}`
          : undefined
      }
    >
      {title}
      {count > 0 ? (
        <span className='rounded-full bg-destructive/10 px-1.5 text-xs text-destructive'>
          {count}
        </span>
      ) : null}
    </TabsTrigger>
  );
  return (
    <div className='flex flex-col gap-4'>
      {status}
      <Tabs value={open} onValueChange={select} className='gap-4'>
        <TabsList
          variant='line'
          className='h-auto max-w-full flex-wrap justify-start border-b pb-1'
        >
          {trigger(CONNECTION_TAB, t('detail.connection'), 0)}
          {tabs.map((tab) =>
            trigger(
              tab.id,
              t(tab.title.key, { ns: tab.title.ns }),
              alerts[tab.id] ?? 0,
            ),
          )}
          {showsRuns
            ? trigger(RUNS_TAB, t('detail.runs'), connection.failures)
            : null}
        </TabsList>
        <TabsContent value={CONNECTION_TAB} keepMounted>
          {editor}
        </TabsContent>
        {tabs.map((tab) => (
          <TabsContent key={tab.id} value={tab.id} keepMounted>
            <DetailCard>
              <tab.Component
                connection={connection}
                editable={editable}
                onAlerts={reportAlerts(tab.id)}
              />
            </DetailCard>
          </TabsContent>
        ))}
        {runs ? (
          <TabsContent value={RUNS_TAB} keepMounted>
            {runs}
          </TabsContent>
        ) : null}
      </Tabs>
    </div>
  );
}

/** A message in place of a page's content, such as a connection that is gone. */
function PageMessage({
  children,
}: {
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div
      role='alert'
      className='flex flex-wrap items-center gap-3 rounded-lg border p-4 text-sm'
    >
      {children}
    </div>
  );
}

/**
 * A card on a connection's page: a header line (its title, where the connection stands, the enabled switch) over its
 * content, and a footer for its actions, each set apart by a rule.
 */
function DetailCard({
  title,
  description,
  aside,
  end,
  footer,
  children,
}: {
  /** The card's name, at the start of its first line. */
  readonly title?: string;
  readonly description?: string;
  /** Shown on the title's line, such as where the connection stands. */
  readonly aside?: ReactNode;
  /** Shown at the end of the title's line, such as the enabled switch. */
  readonly end?: ReactNode;
  /** The card's actions, on a muted strip at its foot. */
  readonly footer?: ReactNode;
  readonly children: ReactNode;
}): ReactElement {
  const header = title || aside || end;
  const titleId = useId();
  return (
    <section
      aria-labelledby={title ? titleId : undefined}
      className='flex flex-col overflow-hidden rounded-lg border bg-card text-card-foreground'
    >
      {header ? (
        <div className='flex min-h-14 flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-3'>
          {title ? (
            <h2 id={titleId} className='text-sm font-medium'>
              {title}
            </h2>
          ) : null}
          {aside}
          {end ? <div className='ms-auto'>{end}</div> : null}
        </div>
      ) : null}
      <div className='flex flex-col gap-4 p-4'>
        {description ? (
          <p className='text-xs text-muted-foreground'>{description}</p>
        ) : null}
        {children}
      </div>
      {footer ? (
        <div className='border-t bg-muted/40 px-4 py-3'>{footer}</div>
      ) : null}
    </section>
  );
}

/** A connection page's header: the integration's mark beside its name and purposes, what the integration is on the line below, from the page's edge. */
function IntegrationHeader({
  form,
  integrationTitle,
  purposes = form?.purposes,
  missing,
}: {
  readonly form: IntegrationFormDefinition | undefined;
  readonly integrationTitle: string;
  /** The tags after the name: a connection's switched-on capabilities, or what the integration is for. */
  readonly purposes?: readonly string[] | undefined;
  readonly missing?: ReadonlySet<string>;
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const description = form?.description
    ? t(form.description.key, { ns: form.description.ns })
    : null;
  return (
    <header className='flex flex-col gap-2'>
      <div className='flex flex-wrap items-center gap-x-3 gap-y-2'>
        <IntegrationMark definition={form} title={integrationTitle} />
        <div className='flex min-h-9 min-w-0 flex-1 flex-wrap items-center gap-2'>
          <h1 className='min-w-0 truncate text-xl font-semibold'>
            {integrationTitle}
          </h1>
          <PurposeTags purposes={purposes} form={form} missing={missing} />
        </div>
      </div>
      {/* What the integration is, from the page's edge rather than under the name. */}
      {description ? (
        <p className='text-sm text-muted-foreground'>{description}</p>
      ) : null}
    </header>
  );
}

/** Whether the connection is enabled, on its card's title line; it is saved with the form. */
function EnabledSwitch({
  checked,
  onCheckedChange,
}: {
  readonly checked: boolean;
  readonly onCheckedChange: (checked: boolean) => void;
}): ReactElement {
  const id = useId();
  const { t } = useTranslation(INTEGRATIONS_NS);
  return (
    <div className='flex shrink-0 items-center gap-2'>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
      <Label htmlFor={id} className='text-sm font-normal'>
        {t('form.enabled')}
      </Label>
    </div>
  );
}

/** A connection's form, for a new one or an existing one, with its Save button for the page to frame. */
function ConnectionEditor({
  mode,
  connection,
  form,
  declared,
  enabled,
  frame,
  moreActions,
  onCancel,
  onSaved,
}: {
  readonly mode: 'create' | 'edit';
  readonly connection: ConnectionView | null;
  readonly form: IntegrationFormDefinition | undefined;
  /** What the integration declares a connection can be switched on for; empty when it declares nothing. */
  readonly declared: readonly ConnectionCapabilityView[];
  /** Whether the connection is enabled; the page shows the switch on its card's title line. */
  readonly enabled: boolean;
  /** Puts the form and its buttons in a card, with the connection's state above them. */
  readonly frame: (form: ReactElement, actions: ReactElement) => ReactNode;
  /** Shown after Save connection, such as Test connection and Disconnect, told whether the form has unsaved changes. */
  readonly moreActions?: (unsaved: boolean) => ReactNode;
  /** Cancel, where the page offers one. */
  readonly onCancel?: () => void;
  readonly onSaved: (id: string) => void;
}): ReactElement {
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const { t } = useTranslation(INTEGRATIONS_NS);
  const api = useApiClient();
  const toaster = useToaster();
  const integration = connection?.integration ?? form?.id;
  const [settings, setSettings] = useState<Readonly<Record<string, unknown>>>(
    connection?.settings ?? form?.defaultSettings ?? {},
  );
  const [secrets, setSecrets] = useState<IntegrationSecretsDraft>({});
  const [capabilities, setCapabilities] = useState<readonly string[]>(
    () =>
      connection?.capabilities ??
      declared
        .filter((capability) => capability.default)
        .map((capability) => capability.id),
  );
  // What was last saved, so a change is told apart from what the server already holds; it is what was sent rather than
  // what the server answers, which may put the same settings in another order or add their defaults.
  const [saved, setSaved] = useState(() => ({
    settings: connection?.settings ?? {},
    enabled: connection?.enabled ?? enabled,
    capabilities: connection?.capabilities ?? [],
  }));
  const unsaved =
    mode === 'edit' &&
    (Object.keys(secrets).length > 0 ||
      enabled !== saved.enabled ||
      !sameList(capabilities, saved.capabilities) ||
      !sameSettings(settings, saved.settings));
  const [errors, setErrors] = useState<Readonly<Record<string, string>>>({});
  const [busy, setBusy] = useState(false);

  async function save(): Promise<void> {
    setErrors({});
    setBusy(true);
    // Tells a host's leave guard that a save runs, so the navigation it ends with, such as from a new connection to its
    // page, does not ask to discard what was typed. The end waits one task, for that navigation.
    const formElement = formRef.current;
    announceSubmit(formElement, 'start');
    try {
      const body = {
        enabled,
        ...(declared.length > 0 ? { capabilities } : {}),
        ...(form ? { settings } : {}),
        ...(Object.keys(secrets).length > 0 ? { secrets } : {}),
      };
      const saved =
        mode === 'create'
          ? await api.request<{ data: { id: string } }>({
              path: 'integrations/connections',
              method: 'POST',
              json: { integration, ...body },
            })
          : await api.request<{ data: { id: string } }>({
              path: `integrations/connections/${encodeURIComponent(connection!.id)}`,
              method: 'PATCH',
              json: body,
            });
      // An enabled connection is checked as soon as it is saved, so it shows connected or its error, not "not checked".
      if (enabled) {
        const outcome = await api
          .request<{
            data: {
              state: string;
              error: string | null;
              connection?: ConnectionView;
            };
          }>({
            path: `integrations/connections/${encodeURIComponent(saved.data.id)}/test`,
            method: 'POST',
          })
          .then(({ data }) => data)
          .catch(() => ({
            state: 'failed',
            error: null,
            connection: undefined,
          }));
        const missing = outcome.connection
          ? missingOf(outcome.connection)
          : new Set<string>();
        if (outcome.state === 'succeeded' && missing.size > 0)
          toaster.show({
            type: 'warning',
            title: t('form.savedCapabilitiesMissing'),
            description: [...missing]
              .map((id) => purposeLabel(t, id, form))
              .join(t('capabilities.separator')),
          });
        else if (outcome.state === 'succeeded')
          toaster.show({ type: 'success', title: t('form.savedConnected') });
        else
          toaster.show({
            type: 'error',
            title: t('form.savedTestFailed'),
            ...(outcome.error ? { description: outcome.error } : {}),
          });
      } else toaster.show({ type: 'success', title: t('form.saved') });
      // An edited connection's page stays open, so typed secrets are cleared once they are stored.
      setSecrets({});
      setSaved({ settings, enabled, capabilities });
      // Tells a host's leave guard that what is typed here is saved now, before any navigation the save makes.
      formRef.current?.dispatchEvent(
        new CustomEvent(FORM_SAVED_EVENT, { bubbles: true }),
      );
      onSaved(saved.data.id);
    } catch (failure: unknown) {
      const reason = reasonOf(failure);
      setErrors(
        reason === 'INVALID_SETTINGS'
          ? fieldErrors(failure, t('form.invalidSettings'))
          : {
              root:
                reason === 'SECRETS_NOT_CONFIGURED'
                  ? t('form.secretsNotConfigured')
                  : reason === 'SECRET_UNAVAILABLE'
                    ? t('form.secretUnavailable')
                    : statusOf(failure) === 403
                      ? t('form.forbidden')
                      : t('form.saveFailed'),
            },
      );
    } finally {
      setTimeout(() => announceSubmit(formElement, 'end'), 0);
      setBusy(false);
    }
  }

  const IntegrationForm = form?.Form;
  const formElement = (
    <form
      ref={formRef}
      id={formId}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        // A required field left empty says so itself (its `invalid` event); the first one takes the focus.
        const element = event.currentTarget;
        if (!element.checkValidity()) {
          element.querySelector<HTMLElement>(':invalid')?.focus();
          return;
        }
        void save();
      }}
    >
      <CapabilitySwitches
        declared={declared}
        form={form}
        value={capabilities}
        onChange={setCapabilities}
        connection={connection}
        saved={saved.capabilities}
        disabled={busy}
      />
      {/* An integration's form is its own field group: on a page as wide as this one its fields go two to a row, its
          setup steps across both. */}
      <FieldGroup className='md:*:data-[slot=field-group]:grid md:*:data-[slot=field-group]:grid-cols-2 md:*:data-[slot=field-group]:gap-x-6 [&>[data-slot=field-group]>details]:col-span-full'>
        {IntegrationForm ? (
          <IntegrationForm
            mode={mode}
            connection={connection}
            settings={settings}
            onSettingsChange={setSettings}
            secrets={secrets}
            onSecretsChange={setSecrets}
            secretsSet={connection?.secretsSet ?? []}
            capabilities={capabilities}
            errors={errors}
            disabled={busy}
          />
        ) : mode === 'edit' ? (
          <p className='text-sm text-muted-foreground'>{t('form.noForm')}</p>
        ) : null}
        {errors.root ? (
          <FieldError errors={[{ message: errors.root }]} />
        ) : null}
      </FieldGroup>
    </form>
  );
  // At the card's foot, from its start: Save connection, then what the page adds (Test connection, Disconnect), then
  // Cancel where there is one.
  const actions = (
    <div className='flex flex-wrap items-center gap-2'>
      <Button type='submit' form={formId} disabled={busy}>
        {busy ? (
          <Loader2Icon data-icon='inline-start' className='animate-spin' />
        ) : null}
        {t('actions.saveConnection')}
      </Button>
      {moreActions?.(unsaved)}
      {unsaved && moreActions ? (
        <span className='text-sm text-muted-foreground'>
          {t('form.saveBeforeTest')}
        </span>
      ) : null}
      {onCancel ? (
        <Button variant='outline' onClick={onCancel} disabled={busy}>
          {t('actions.cancel')}
        </Button>
      ) : null}
    </div>
  );
  return <>{frame(formElement, actions)}</>;
}

function sameList(left: readonly string[], right: readonly string[]): boolean {
  return [...left].sort().join() === [...right].sort().join();
}

/** What the last test found of one switched-on capability, in a short line under it. */
function CapabilityCheck({
  check,
}: {
  readonly check: ConnectionCapabilityCheckView | undefined;
}): ReactElement | null {
  const { t } = useTranslation(INTEGRATIONS_NS);
  // Not tested since it was switched on: nothing to say yet.
  if (!check) return null;
  if (check.state === 'ok')
    return (
      <span className='inline-flex items-center gap-1 text-xs text-[var(--status-success,var(--color-foreground))]'>
        <CircleCheckIcon aria-hidden className='size-3.5' />
        {t('capabilities.ok')}
      </span>
    );
  if (check.state === 'missing')
    return (
      <span className='inline-flex items-start gap-1 text-xs text-destructive'>
        <TriangleAlertIcon aria-hidden className='mt-px size-3.5 shrink-0' />
        {check.missing && check.missing.length > 0
          ? t('capabilities.missing', {
              permissions: check.missing.join(t('capabilities.separator')),
            })
          : t('capabilities.missingUnnamed')}
      </span>
    );
  return (
    <span className='inline-flex items-center gap-1 text-xs text-muted-foreground'>
      <CircleMinusIcon aria-hidden className='size-3.5' />
      {t('capabilities.unverified')}
    </span>
  );
}

/**
 * What a connection is switched on for, as switches at the top of its form: each with what it lets the application do
 * and, once saved and tested, whether the credentials have the permissions it needs.
 */
function CapabilitySwitches({
  declared,
  form,
  value,
  onChange,
  connection,
  saved,
  disabled,
}: {
  readonly declared: readonly ConnectionCapabilityView[];
  readonly form: IntegrationFormDefinition | undefined;
  readonly value: readonly string[];
  readonly onChange: (value: readonly string[]) => void;
  readonly connection: ConnectionView | null;
  /** What is saved: a check is shown only for a capability that is saved on, since the test checked what is saved. */
  readonly saved: readonly string[];
  readonly disabled: boolean;
}): ReactElement | null {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const baseId = useId();
  if (declared.length === 0)
    return (
      <div className='mb-4'>
        <FixedCapabilities form={form} switches />
      </div>
    );
  return (
    <div
      role='group'
      aria-labelledby={`${baseId}-title`}
      // As far below as the form's fields are apart, so the setup steps under it sit like any other field.
      className='mb-4 flex flex-col gap-3'
    >
      <h3 id={`${baseId}-title`} className='text-sm font-medium'>
        {t('capabilities.title')}
      </h3>
      <ul className='grid gap-2 md:grid-cols-2 xl:grid-cols-3'>
        {declared.map(({ id }) => {
          const switchId = `${baseId}-${id}`;
          const on = value.includes(id);
          const description = form?.capabilityDescriptions?.[id];
          return (
            <li
              key={id}
              className={cn(
                'flex flex-col gap-1 rounded-md border p-3',
                on ? 'bg-background' : 'bg-muted/40',
              )}
            >
              {/* The name and its switch on one line, the switch at the end where a settings row puts it. */}
              <div className='flex items-center justify-between gap-3'>
                <Label htmlFor={switchId} className='text-sm'>
                  {purposeLabel(t, id, form)}
                </Label>
                <Switch
                  id={switchId}
                  checked={on}
                  disabled={disabled}
                  onCheckedChange={(checked) =>
                    onChange(
                      declared
                        .map((capability) => capability.id)
                        .filter((item) =>
                          item === id ? checked : value.includes(item),
                        ),
                    )
                  }
                />
              </div>
              <div className='flex min-w-0 flex-col gap-1'>
                {description ? (
                  <p className='text-xs text-muted-foreground'>
                    {t(description.key, { ns: description.ns })}
                  </p>
                ) : null}
                {connection && on && saved.includes(id) ? (
                  <CapabilityCheck check={connection.capabilityChecks?.[id]} />
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * What an integration that declares no capabilities is for, such as a channel webhook that can only post: its form's
 * purposes, shown like capabilities that are always on, so every connection's page says what it does. An editor sees
 * each with its switch on and locked, as the switchable ones look; nothing a test checks.
 */
function FixedCapabilities({
  form,
  switches = false,
}: {
  readonly form: IntegrationFormDefinition | undefined;
  readonly switches?: boolean;
}): ReactElement | null {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const purposes = form?.purposes ?? [];
  if (purposes.length === 0) return null;
  return (
    <section
      aria-label={t('capabilities.title')}
      className='flex flex-col gap-3'
    >
      <h3 className='text-sm font-medium'>{t('capabilities.title')}</h3>
      <ul className='grid gap-2 md:grid-cols-2 xl:grid-cols-3'>
        {purposes.map((id) => {
          const description = form?.capabilityDescriptions?.[id];
          return (
            <li
              key={id}
              className='flex flex-col gap-1 rounded-md border bg-background p-3'
            >
              <div className='flex items-center justify-between gap-3'>
                <span className='text-sm font-medium'>
                  {purposeLabel(t, id, form)}
                </span>
                {switches ? (
                  <Switch
                    checked
                    disabled
                    aria-label={purposeLabel(t, id, form)}
                  />
                ) : null}
              </div>
              {description ? (
                <span className='text-xs text-muted-foreground'>
                  {t(description.key, { ns: description.ns })}
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** For a reader: what the connection is switched on for, and what its last test found of each. */
function CapabilityList({
  connection,
  form,
  declared,
}: {
  readonly connection: ConnectionView;
  readonly form: IntegrationFormDefinition | undefined;
  readonly declared: readonly ConnectionCapabilityView[];
}): ReactElement | null {
  const { t } = useTranslation(INTEGRATIONS_NS);
  if (declared.length === 0) return <FixedCapabilities form={form} />;
  return (
    <section
      aria-label={t('capabilities.title')}
      className='flex flex-col gap-2'
    >
      <h3 className='text-sm font-medium'>{t('capabilities.title')}</h3>
      {connection.capabilities.length === 0 ? (
        <p className='text-sm text-muted-foreground'>
          {t('capabilities.none')}
        </p>
      ) : (
        <ul className='grid gap-2 md:grid-cols-2 xl:grid-cols-3'>
          {connection.capabilities.map((id) => {
            const description = form?.capabilityDescriptions?.[id];
            return (
              <li
                key={id}
                className='flex flex-col gap-1 rounded-md border p-3'
              >
                <span className='text-sm font-medium'>
                  {purposeLabel(t, id, form)}
                </span>
                {description ? (
                  <span className='text-xs text-muted-foreground'>
                    {t(description.key, { ns: description.ns })}
                  </span>
                ) : null}
                <CapabilityCheck check={connection.capabilityChecks?.[id]} />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** An integration's icon, or its initial when it brings none. */
function IntegrationMark({
  definition,
  title,
}: {
  readonly definition: IntegrationFormDefinition | undefined;
  readonly title: string;
}): ReactElement {
  return (
    <span
      aria-hidden
      className='flex size-9 shrink-0 items-center justify-center rounded-md border bg-background text-sm font-medium text-foreground'
    >
      {markOf(definition, title)}
    </span>
  );
}

/** An integration's mark inside its square: its icon, or the first letter of its title without one. */
function markOf(
  definition: IntegrationFormDefinition | undefined,
  title: string,
): ReactNode {
  const Icon = definition?.icon;
  return Icon ? <Icon className='size-5' /> : title.slice(0, 1).toUpperCase();
}

/** The settings issues the server answered, keyed `settings.<path>`, with a summary for the form. */
function fieldErrors(
  failure: unknown,
  summary: string,
): Record<string, string> {
  const payload =
    failure instanceof ApiClientError
      ? (failure.payload as
          | {
              readonly error?: {
                readonly metadata?: {
                  readonly issues?: readonly {
                    readonly path?: string;
                    readonly message?: string;
                  }[];
                };
              };
            }
          | undefined)
      : undefined;
  const errors: Record<string, string> = { root: summary };
  for (const issue of payload?.error?.metadata?.issues ?? []) {
    if (issue.path && issue.message)
      errors[`settings.${issue.path}`] = issue.message;
  }
  return errors;
}

interface ConnectionWebhookView {
  readonly supported: boolean;
  readonly path: string;
  readonly lastReceivedAt: string | null;
  readonly pending: number;
  readonly failed: number;
  readonly lastError: string | null;
}

/**
 * Where the integration sends its webhooks; what its inbox holds shows with the runs. An integration form whose definition sets `webhookInForm` places it itself, with the secrets the webhook is signed or
 * verified with as its children, so the address and its secrets read as one; before the connection is saved it says
 * the address follows.
 */
export function IntegrationWebhookSection({
  connection,
  children,
  description,
  className,
}: {
  /** The saved connection; absent while one is being connected, when there is no address yet. */
  readonly connection?: ConnectionView | null;
  /** The webhook's own fields, such as its signing secret. */
  readonly children?: ReactNode;
  /**
   * What this integration's webhook brings, in place of the general line, such as what arrives faster with it and what
   * happens without it. How to add it on the integration belongs in the form's setup steps.
   */
  readonly description?: ReactNode;
  readonly className?: string;
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  // Set apart from the fields above by a rule, unless it opens the card.
  return (
    <section
      className={cn(
        'flex flex-col gap-4 border-t pt-5 first:border-t-0 first:pt-0',
        className,
      )}
    >
      <div className='flex flex-col gap-1'>
        <h3 className='text-base font-medium'>{t('webhook.title')}</h3>
        <p className='text-sm text-muted-foreground'>
          {description ?? t('webhook.description')}
        </p>
      </div>
      {connection ? (
        <WebhookInbox connection={connection}>{children}</WebhookInbox>
      ) : (
        <div className={WEBHOOK_FIELDS}>
          <div className='flex flex-col gap-2'>
            <span className='text-sm font-medium'>{t('webhook.address')}</span>
            <p className='text-sm text-muted-foreground'>
              {t('webhook.addressLater')}
            </p>
          </div>
          {children}
        </div>
      )}
    </section>
  );
}

/** The address and the webhook's own fields, two to a row on a wide screen, like the form's fields above. */
const WEBHOOK_FIELDS = 'grid items-start gap-x-6 gap-y-4 md:grid-cols-2';

/** A saved connection's webhook address beside its fields. */
function WebhookInbox({
  connection,
  children,
}: {
  readonly connection: ConnectionView;
  readonly children: ReactNode;
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const api = useApiClient();
  const load = useCallback(
    () =>
      api.request<{ data: ConnectionWebhookView }>({
        path: `integrations/connections/${encodeURIComponent(connection.id)}/webhook`,
      }),
    [api, connection.id],
  );
  const webhook = useLoad(load);
  const data = webhook.data?.data;
  const address = data ? `${window.location.origin}${data.path}` : '';
  // The secrets stay editable whatever happens to the address beside them.
  return (
    <div className={WEBHOOK_FIELDS}>
      <div className='flex min-w-0 flex-col gap-2'>
        <span className='text-sm font-medium'>{t('webhook.address')}</span>
        {webhook.error ? (
          <div role='alert' className='flex items-center gap-3 text-sm'>
            {t('webhook.loadFailed')}
            <Button variant='outline' size='sm' onClick={webhook.reload}>
              {t('actions.retry')}
            </Button>
          </div>
        ) : !data ? (
          <Loader2Icon className='size-4 animate-spin' />
        ) : (
          <IntegrationCopyField value={address} label={t('webhook.address')} />
        )}
      </div>
      {children}
    </div>
  );
}

/** The kinds of run this plugin and the integration plugins it ships with record, each translated. */
const RUN_KINDS: ReadonlySet<string> = new Set([
  'test',
  'sync',
  'pull',
  'templates',
  'gateway',
]);

/** A run's outcome as an icon, its name kept for screen readers and on hover. */
function RunStateIcon({
  state,
  label,
}: {
  readonly state: string;
  readonly label: string;
}): ReactElement {
  const Icon =
    state === 'succeeded'
      ? CircleCheckIcon
      : state === 'failed'
        ? CircleXIcon
        : state === 'running'
          ? Loader2Icon
          : CircleMinusIcon;
  return (
    <span className='inline-flex shrink-0' title={label}>
      <Icon
        aria-hidden
        className={cn(
          'size-4',
          state === 'succeeded' &&
            'text-[var(--status-success,var(--color-foreground))]',
          state === 'failed' && 'text-destructive',
          state === 'running' && 'animate-spin text-muted-foreground',
          state === 'skipped' && 'text-muted-foreground',
        )}
      />
      <span className='sr-only'>{label}</span>
    </span>
  );
}

/**
 * What a connection's webhook inbox holds, above its runs: when a delivery last arrived, how many wait or failed, and
 * why the last one failed. Deliveries are not runs, so they are summed up here rather than listed. Shown once a
 * delivery has arrived, so an integration whose webhook is not set up shows only its runs.
 */
function WebhookReceipts({
  connection,
}: {
  readonly connection: ConnectionView;
}): ReactElement | null {
  const { t, i18n } = useTranslation(INTEGRATIONS_NS);
  const api = useApiClient();
  const load = useCallback(
    () =>
      api.request<{ data: ConnectionWebhookView }>({
        path: `integrations/connections/${encodeURIComponent(connection.id)}/webhook`,
      }),
    [api, connection.id],
  );
  const webhook = useLoad(load);
  const data = webhook.data?.data;
  if (webhook.error)
    return (
      <div role='alert' className='flex items-center gap-3 text-sm'>
        {t('webhook.loadFailed')}
        <Button variant='outline' size='sm' onClick={webhook.reload}>
          {t('actions.retry')}
        </Button>
      </div>
    );
  if (!data) return <Loader2Icon className='size-4 animate-spin' />;
  // Nothing has arrived: the webhook is not set up on the integration yet, and a row of zeros would say nothing.
  if (!data.lastReceivedAt && !data.pending && !data.failed) return null;
  return (
    <section
      aria-label={t('webhook.title')}
      className='flex flex-col gap-3 rounded-lg border px-3 py-3 text-sm'
    >
      <h3 className='font-medium'>{t('webhook.title')}</h3>
      <dl className='grid grid-cols-1 gap-3 sm:grid-cols-3'>
        <div className='flex flex-col gap-0.5'>
          <dt className='text-xs text-muted-foreground'>
            {t('webhook.lastReceivedAt')}
          </dt>
          <dd>
            {data.lastReceivedAt
              ? formatTime(data.lastReceivedAt, i18n.language)
              : t('webhook.never')}
          </dd>
        </div>
        <div className='flex flex-col gap-0.5'>
          <dt className='text-xs text-muted-foreground'>
            {t('webhook.pending')}
          </dt>
          <dd>{data.pending}</dd>
        </div>
        <div className='flex flex-col gap-0.5'>
          <dt className='text-xs text-muted-foreground'>
            {t('webhook.failed')}
          </dt>
          <dd className={data.failed > 0 ? 'text-destructive' : undefined}>
            {data.failed}
          </dd>
        </div>
        {data.lastError ? (
          <div className='flex flex-col gap-0.5 sm:col-span-3'>
            <dt className='text-xs text-muted-foreground'>
              {t('webhook.lastError')}
            </dt>
            <dd className='min-w-0 break-words whitespace-pre-wrap text-destructive'>
              {data.lastError}
            </dd>
          </div>
        ) : null}
      </dl>
    </section>
  );
}

/**
 * What a run counted, by the keys this plugin and the integration plugins it ships with record, each translated: the links
 * an issue sync read and those it lost, and the templates a pull found. Any other key shows as it is named.
 */
const RUN_COUNTS: ReadonlySet<string> = new Set(['read', 'lost', 'templates']);

/** Counts that say nothing at zero, such as no link lost. */
const HIDDEN_AT_ZERO: ReadonlySet<string> = new Set(['lost']);

// Ten to a page: the runs are a card under the form, not a page of their own.
const RUNS_PAGE = 10;

/** A connection's runs, the newest first, a page at a time. */
function RunsList({
  connection,
}: {
  readonly connection: ConnectionView;
}): ReactElement {
  const { t, i18n } = useTranslation(INTEGRATIONS_NS);
  const api = useApiClient();
  const [page, setPage] = useState(1);
  const load = useCallback(
    () =>
      api.request<{
        data: ConnectionRunView[];
        meta: { page: number; pageSize: number; total: number };
      }>({
        path: `integrations/connections/${encodeURIComponent(connection.id)}/runs`,
        query: { page: String(page), pageSize: String(RUNS_PAGE) },
      }),
    [api, connection.id, page],
  );
  const runs = useLoad(load);
  if (runs.error)
    return (
      <div role='alert' className='flex items-center gap-3 text-sm'>
        {t('runs.loadFailed')}
        <Button variant='outline' size='sm' onClick={runs.reload}>
          {t('actions.retry')}
        </Button>
      </div>
    );
  if (!runs.data) return <Loader2Icon className='size-4 animate-spin' />;
  const { total } = runs.data.meta;
  if (total === 0)
    return <p className='text-sm text-muted-foreground'>{t('runs.empty')}</p>;
  const shown = runs.data.data;
  const pageCount = Math.max(Math.ceil(total / RUNS_PAGE), 1);
  return (
    <div className='flex flex-col gap-3'>
      <ul className='flex flex-col divide-y rounded-lg border'>
        {shown.map((run) => {
          const counts = run.counts
            ? Object.entries(run.counts)
                .filter(
                  ([key, value]) => value !== 0 || !HIDDEN_AT_ZERO.has(key),
                )
                .map(([key, value]) =>
                  RUN_COUNTS.has(key)
                    ? t(`runs.counts.${key}`, { value })
                    : `${key}: ${value}`,
                )
                .join(t('runs.countsSeparator'))
            : '';
          return (
            <li key={run.id} className='flex flex-col gap-1 px-3 py-2 text-sm'>
              <div className='flex flex-wrap items-center gap-2'>
                <RunStateIcon
                  state={run.state}
                  label={t(`runs.states.${run.state}`)}
                />
                {/* An integration's own kind of run shows as it is named. */}
                <span className='font-medium'>
                  {RUN_KINDS.has(run.kind)
                    ? t(`runs.kinds.${run.kind}`)
                    : run.kind}
                </span>
                <span className='ml-auto text-xs whitespace-nowrap text-muted-foreground'>
                  {formatTime(run.startedAt, i18n.language)}
                </span>
              </div>
              {run.error ? (
                <p className='break-words whitespace-pre-wrap text-destructive'>
                  {run.error}
                </p>
              ) : null}
              {counts ? (
                <p className='text-xs text-muted-foreground'>{counts}</p>
              ) : null}
            </li>
          );
        })}
      </ul>
      <div className='flex flex-wrap items-center justify-between gap-3 text-sm'>
        <span className='text-muted-foreground'>
          {t('runs.total', { total })}
        </span>
        {pageCount > 1 ? (
          <div className='flex items-center gap-2'>
            <span className='font-medium whitespace-nowrap tabular-nums'>
              {t('runs.pageOf', { page, pageCount })}
            </span>
            <Button
              variant='outline'
              size='icon-sm'
              aria-label={t('runs.previousPage')}
              disabled={page <= 1}
              onClick={() => setPage((value) => Math.max(value - 1, 1))}
            >
              <ChevronLeftIcon />
            </Button>
            <Button
              variant='outline'
              size='icon-sm'
              aria-label={t('runs.nextPage')}
              disabled={page >= pageCount}
              onClick={() => setPage((value) => Math.min(value + 1, pageCount))}
            >
              <ChevronRightIcon />
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function DeleteDialog({
  connection,
  form,
  integrationTitle,
  onClose,
  onDeleted,
}: {
  readonly connection: ConnectionView;
  readonly form: IntegrationFormDefinition | undefined;
  readonly integrationTitle: string;
  readonly onClose: () => void;
  readonly onDeleted: () => void;
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const api = useApiClient();
  const toaster = useToaster();
  const [busy, setBusy] = useState(false);
  async function remove(): Promise<void> {
    setBusy(true);
    try {
      await api.request({
        path: `integrations/connections/${encodeURIComponent(connection.id)}`,
        method: 'DELETE',
      });
      toaster.show({ type: 'success', title: t('delete.done') });
      onDeleted();
    } catch {
      toaster.show({ type: 'error', title: t('delete.failed') });
      setBusy(false);
    }
  }
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t('delete.title', {
              name: labelOf(connection, integrationTitle, form, t),
            })}
          </DialogTitle>
          <DialogDescription>{t('delete.description')}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant='outline' onClick={onClose} disabled={busy}>
            {t('actions.cancel')}
          </Button>
          <Button
            variant='destructive'
            disabled={busy}
            onClick={() => void remove()}
          >
            {t('actions.delete')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
