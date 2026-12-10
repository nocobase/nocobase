import {
  ApiClientError,
  useApiClient,
  useService,
  useToaster,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleCheckIcon,
  CircleMinusIcon,
  CircleXIcon,
  Loader2Icon,
  TriangleAlertIcon,
  RefreshCwIcon,
  Trash2Icon,
  UnplugIcon,
} from 'lucide-react';
import {
  type ReactElement,
  type ReactNode,
  Suspense,
  useCallback,
  useId,
  useRef,
  useState,
} from 'react';
import { useSearchParams } from 'react-router';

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
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '../components/ui/field.js';
import { Input } from '../components/ui/input.js';
import { Label } from '../components/ui/label.js';
import { Switch } from '../components/ui/switch.js';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '../components/ui/tabs.js';

import { IntegrationCopyField } from '../components/copy-field.js';
import { IntegrationRequiredMark } from '../components/required-mark.js';
import { INTEGRATIONS_NS } from '../constants.js';
import {
  integrationFormsToken,
  integrationTabsToken,
  type IntegrationActionProps,
  type IntegrationFormDefinition,
  type IntegrationSecretsDraft,
} from '../registry.js';
import type {
  ConnectionCapabilityCheckView,
  ConnectionCapabilityView,
  ConnectionRunView,
  ConnectionView,
  IntegrationView,
} from '../types.js';
import {
  accountLabel,
  accountOf,
  displayStateOf,
  formatTime,
  labelOf,
  lockedFieldsOf,
  missingOf,
  purposeLabel,
  reasonOf,
  statusOf,
  tagsOf,
  useLoad,
  useUsageWarning,
  actionKeyOf,
  removeLabelOf,
  saveLabelOf,
  type DisplayState,
  type T,
} from './connection-utils.js';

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
 * The DOM event the connection form dispatches on itself, bubbling, once a save succeeds. A host application whose leave
 * guard asks about any changed `<form>` (NocoBase templates' "Discard changes?", `discard-guard`) takes what the form
 * shows then as saved until the next change, so a saved connection is not taken for unsaved input; an application
 * without such a guard ignores it.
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

export function StateBadge({
  connection,
  testable = true,
  t,
}: {
  readonly connection: Pick<ConnectionView, 'enabled' | 'state' | 'checkedAt'>;
  readonly testable?: boolean;
  readonly t: T;
}): ReactElement {
  return <DisplayStateTag state={displayStateOf(connection, testable)} t={t} />;
}

/** A display state as its tag. */
export function DisplayStateTag({
  state,
  t,
}: {
  readonly state: DisplayState | 'notConnected' | 'notEnabled';
  readonly t: T;
}): ReactElement {
  if (state === 'notConnected' || state === 'notEnabled')
    return <StatusTag tone='none'>{t(`state.${state}`)}</StatusTag>;
  if (state === 'configured')
    return <StatusTag tone='ok'>{t('state.configured')}</StatusTag>;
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

export function StatusTag({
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

/** What an integration's connection is for, as quiet tags at the top right of its card; one lacking a permission is marked. */
export function PurposeTags({
  purposes,
  form,
  missing,
  inactive,
}: {
  readonly purposes: readonly string[] | undefined;
  /** The integration's form, for its own names of the purposes. */
  readonly form: IntegrationFormDefinition | undefined;
  readonly missing?: ReadonlySet<string>;
  /** Purposes only a plugin not registered yet brings, drawn muted. */
  readonly inactive?: ReadonlySet<string>;
}): ReactElement | null {
  const { t } = useTranslation(INTEGRATIONS_NS);
  if (!purposes || purposes.length === 0) return null;
  return (
    <div className='flex shrink-0 flex-wrap justify-end gap-1'>
      {purposes.map((purpose) =>
        inactive?.has(purpose) ? (
          <span
            key={purpose}
            title={t('state.notEnabled')}
            className='inline-flex h-6 items-center rounded-md border border-dashed px-2 text-xs whitespace-nowrap text-muted-foreground/70'
          >
            {purposeLabel(t, purpose, form)}
            <span className='sr-only'>{` (${t('state.notEnabled')})`}</span>
          </span>
        ) : missing?.has(purpose) ? (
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

export function StateCell({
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

export function TestButton({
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

/** The connection page's own tabs, around those other plugins register: the connection itself first, its runs last. */
export const CONNECTION_TAB = 'connection';
export const RUNS_TAB = 'runs';
/** The address's parameter for a connection's own tabs inside a tab of the page's own, which has `tab`. */
export const SECTION_PARAM = 'section';

/** How a connection's page is laid out where it is shown: see `ConnectionBody`. */
export type ConnectionBodyLayout = 'page' | 'flat' | 'nested';

/**
 * A connection's page below its header: where the connection stands, then tabs. Connection holds its form (and, where
 * the integration takes them, its webhook); a tab for each section a plugin registers for a switched-on purpose, in the
 * order of the capability switches, such as Chats and Notifications; then Runs. The open tab is the address's `tab`, so
 * a link can open one; inside a tab of the page's own (`nested`) they are a segmented control below the state line and
 * the address's `section`, so the page never shows two tab bars alike. Every panel stays mounted, so a typed change
 * survives a look at another tab, and a tab whose section reports failures shows how many on its trigger.
 */
export function ConnectionBody({
  connection,
  connections = [connection],
  integration,
  form,
  definition,
  editable,
  runsVersion,
  moreActions,
  onRemove,
  onChanged,
  layout = 'page',
}: {
  readonly connection: ConnectionView;
  /** Every saved connection of the integration's card, for the tabs other plugins add. */
  readonly connections?: readonly ConnectionView[];
  /** The integration's id on the page: its family's for a family. */
  readonly integration: string;
  readonly form: IntegrationFormDefinition | undefined;
  /** The integration's server side: what a connection can be switched on for, whether it takes webhooks and tests. */
  readonly definition: IntegrationView | undefined;
  readonly editable: boolean;
  /** Shown after an editor's Save: Test connection, told whether the form has unsaved changes. */
  readonly moreActions: (unsaved: boolean) => ReactNode;
  /** Asks and deletes the connection, from an editor's Delete. */
  readonly onRemove?: () => void;
  /** Changes whenever the runs are to be read again. */
  readonly runsVersion: number;
  readonly onChanged: () => void;
  /**
   * `page` when it is the page below the header. `flat` for one of several on a page, in a tab of its own: no tabs of
   * its own then, the runs under the form and the tabs other plugins add left to the page. `nested` for the only one,
   * in the tab of what it is for: its own tabs one level down.
   */
  readonly layout?: ConnectionBodyLayout;
}): ReactElement {
  const { t, i18n } = useTranslation(INTEGRATIONS_NS);
  const declared = definition?.capabilities ?? [];
  const takesWebhooks = Boolean(definition?.webhook);
  const testable = definition?.testable !== false;
  const usageWarning = useUsageWarning(form, connection.usage);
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
  const named = [integration, connection.integration];
  const tabs = useService(integrationTabsToken)
    .for(form, named)
    .filter(
      (tab) =>
        layout !== 'flat' &&
        ((tab.integrations ?? []).some((id) => named.includes(id)) ||
          (tab.purposes ?? []).some((purpose) => switchedOn.includes(purpose))),
    )
    // As the capability switches are ordered, the order they were registered in where two share one.
    .map((tab, index) => ({ tab, index }))
    .sort(
      (a, b) =>
        rank(a.tab.purposes ?? []) - rank(b.tab.purposes ?? []) ||
        a.index - b.index,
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
  const paused = connection.state === 'error' ? connection.pausedUntil : null;
  const account = accountOf(connection, form, t);
  // Where the connection stands in one line, above the tabs; failures and a pause show only when there are any. When it
  // was last checked is the newest run, on the Runs tab.
  const status = (
    <div className='flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm'>
      <StateBadge connection={connection} testable={testable} t={t} />
      {definition?.config?.entries === 'named' ? (
        <span className='font-medium'>{connection.name}</span>
      ) : null}
      {definition?.config ? (
        <span className='text-muted-foreground'>{t('source.page')}</span>
      ) : null}
      <UsageLine form={form} usage={connection.usage} />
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
      {/* On every tab, and saved as soon as it is switched, on its own: not part of the form below. */}
      {editable ? (
        <div className='ms-auto'>
          <SavedEnabledSwitch
            connection={connection}
            form={form}
            testable={testable}
            warning={usageWarning}
            onChanged={onChanged}
          />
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
      connection={connection}
      form={form}
      definition={definition}
      frame={(content, actions) => (
        <DetailCard footer={actions}>
          {lastError}
          {content}
          {editorWebhook}
        </DetailCard>
      )}
      moreActions={moreActions}
      onRemove={onRemove}
      onSaved={onChanged}
    />
  ) : (
    <DetailCard
      footer={
        <ExtraActions
          form={form}
          props={{
            mode: 'view',
            integration: connection.integration,
            connection,
            entry: null,
            name: connection.name,
            saved: true,
            enabled: connection.enabled,
            editable: false,
            unsaved: false,
            busy: false,
            save: null,
            remove: null,
          }}
        />
      }
    >
      {lastError}
      <CapabilityList
        connection={connection}
        form={form}
        declared={declared}
        configured={Boolean(definition?.config)}
      />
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
  // One of several in a tab of the page's own: the runs follow the form.
  if (layout === 'flat')
    return (
      <div className='flex flex-col gap-4'>
        {status}
        {editor}
        {runs}
      </div>
    );
  // Nothing beside the connection itself: no tabs to choose between.
  if (ids.length === 1)
    return (
      <div className='flex flex-col gap-4'>
        {status}
        {editor}
      </div>
    );
  const nested = layout === 'nested';
  const param = nested ? SECTION_PARAM : 'tab';
  const requested = params.get(param);
  const open =
    requested && ids.includes(requested) ? requested : CONNECTION_TAB;
  const select = (value: unknown) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value === CONNECTION_TAB || typeof value !== 'string')
          next.delete(param);
        else next.set(param, value);
        return next;
      },
      { replace: true },
    );
  const trigger = (id: string, title: string, count: number) => (
    <TabsTrigger
      key={id}
      value={id}
      className={nested ? 'flex-none px-3' : 'flex-none px-2'}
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
          variant={nested ? 'default' : 'line'}
          className={
            nested
              ? 'h-auto max-w-full flex-wrap justify-start'
              : 'h-auto max-w-full flex-wrap justify-start border-b pb-1'
          }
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
                connections={connections}
                integration={integration}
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

/** The line that says how many records depend on a connection, as its integration's form names them. */
export function UsageLine({
  form,
  usage,
}: {
  readonly form: IntegrationFormDefinition | undefined;
  readonly usage: number | null;
}): ReactElement | null {
  const { t } = useTranslation(INTEGRATIONS_NS);
  if (usage === null || !form?.usage) return null;
  return (
    <span className='text-muted-foreground'>
      {t(form.usage.count.key, { ns: form.usage.count.ns, count: usage })}
    </span>
  );
}

/** A message in place of a page's content, such as a connection that is gone. */
export function PageMessage({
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
export function DetailCard({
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
        // Left out when what it holds draws nothing, such as actions that each return null.
        <div className='flex flex-wrap items-center gap-2 border-t bg-muted/40 px-4 py-3 empty:hidden'>
          {footer}
        </div>
      ) : null}
    </section>
  );
}

/** A connection page's header: the integration's mark beside its name and purposes, what the integration is on the line below, from the page's edge. */
export function IntegrationHeader({
  form,
  mark,
  integrationTitle,
  description,
  purposes = form?.purposes,
  missing,
  inactive,
}: {
  /** The integration's form, for its own names of the purposes. */
  readonly form: IntegrationFormDefinition | undefined;
  /** What `markOf` draws for it. */
  readonly mark: ReactNode;
  readonly integrationTitle: string;
  readonly description: string | null;
  /** The tags after the name: a connection's switched-on capabilities, or what the integration is for. */
  readonly purposes?: readonly string[] | undefined;
  readonly missing?: ReadonlySet<string>;
  readonly inactive?: ReadonlySet<string>;
}): ReactElement {
  return (
    <header className='flex flex-col gap-2'>
      <div className='flex flex-wrap items-center gap-x-3 gap-y-2'>
        <span
          aria-hidden
          className='flex size-9 shrink-0 items-center justify-center rounded-md border bg-background text-sm font-medium text-foreground'
        >
          {mark}
        </span>
        <div className='flex min-h-9 min-w-0 flex-1 flex-wrap items-center gap-2'>
          <h1 className='min-w-0 truncate text-xl font-semibold'>
            {integrationTitle}
          </h1>
          <PurposeTags
            purposes={purposes}
            form={form}
            missing={missing}
            inactive={inactive}
          />
        </div>
      </div>
      {/* What the integration is, from the page's edge rather than under the name. */}
      {description ? (
        <p className='text-sm text-muted-foreground'>{description}</p>
      ) : null}
    </header>
  );
}

/**
 * Whether the connection is enabled, on its state line: a new connection's is saved with its form, a saved one's by
 * `SavedEnabledSwitch` as soon as it is switched.
 */
export function EnabledSwitch({
  checked,
  onCheckedChange,
  disabled = false,
}: {
  readonly checked: boolean;
  readonly onCheckedChange: (checked: boolean) => void;
  readonly disabled?: boolean;
}): ReactElement {
  const id = useId();
  const { t } = useTranslation(INTEGRATIONS_NS);
  return (
    <div className='flex shrink-0 items-center gap-2'>
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
      />
      <Label htmlFor={id} className='text-sm font-normal'>
        {t('form.enabled')}
      </Label>
    </div>
  );
}

/**
 * Tests a connection just saved enabled, so it shows connected or its error rather than not checked, and says how it
 * went; `saved` is what to say when nothing is tested.
 */
function useCheckSaved(
  form: IntegrationFormDefinition | undefined,
): (id: string, test: boolean, saved: string) => Promise<void> {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const api = useApiClient();
  const toaster = useToaster();
  return async (id, test, saved) => {
    if (!test) {
      toaster.show({ type: 'success', title: saved });
      return;
    }
    const outcome = await api
      .request<{
        data: {
          state: string;
          error: string | null;
          connection?: ConnectionView;
        };
      }>({
        path: `integrations/connections/${encodeURIComponent(id)}/test`,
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
          .map((capability) => purposeLabel(t, capability, form))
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
  };
}

/**
 * A saved connection's Enabled switch, which saves itself: switching it sends whether the connection is enabled and
 * nothing else, so what is typed in the form stays unsaved and is not sent. Disabling one that records depend on asks
 * first. While it saves it cannot be switched again; a refusal puts it back and says why.
 */
export function SavedEnabledSwitch({
  connection,
  form,
  testable,
  warning,
  onChanged,
}: {
  readonly connection: ConnectionView;
  readonly form: IntegrationFormDefinition | undefined;
  readonly testable: boolean;
  /** Asked before disabling a connection something depends on; null when nothing does. */
  readonly warning: string | null;
  readonly onChanged: () => void;
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const api = useApiClient();
  const toaster = useToaster();
  const checkSaved = useCheckSaved(form);
  // What it shows: what was switched, until the page reads the connection again and says otherwise.
  const [checked, setChecked] = useState(connection.enabled);
  const [read, setRead] = useState(connection.enabled);
  if (read !== connection.enabled) {
    setRead(connection.enabled);
    setChecked(connection.enabled);
  }
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  async function save(enabled: boolean): Promise<void> {
    setChecked(enabled);
    setBusy(true);
    try {
      await api.request({
        path: `integrations/connections/${encodeURIComponent(connection.id)}`,
        method: 'PATCH',
        json: { enabled },
      });
      await checkSaved(
        connection.id,
        enabled && testable,
        t(enabled ? 'form.enabledSaved' : 'form.disabledSaved'),
      );
      onChanged();
    } catch (failure: unknown) {
      setChecked(!enabled);
      const reason = reasonOf(failure);
      toaster.show({
        type: 'error',
        title: t(enabled ? 'form.enableFailed' : 'form.disableFailed'),
        description:
          reason === 'INVALID_SETTINGS' || reason === 'INVALID_CONFIG'
            ? t('form.invalidSettings')
            : reason === 'SECRET_UNAVAILABLE'
              ? t('form.secretUnavailable')
              : statusOf(failure) === 403
                ? t('form.forbidden')
                : t('form.saveFailed'),
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <EnabledSwitch
        checked={checked}
        disabled={busy}
        onCheckedChange={(enabled) => {
          if (!enabled && warning !== null) setConfirming(true);
          else void save(enabled);
        }}
      />
      {confirming ? (
        <Dialog
          open
          onOpenChange={(open) => (open ? undefined : setConfirming(false))}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t('disable.title')}</DialogTitle>
              <DialogDescription>{warning}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                type='button'
                variant='outline'
                onClick={() => setConfirming(false)}
              >
                {t('actions.cancel')}
              </Button>
              <Button
                type='button'
                variant='destructive'
                onClick={() => {
                  setConfirming(false);
                  void save(false);
                }}
              >
                {t('disable.confirm')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  );
}

/** The actions a form adds after the page's buttons, in the order it lists them; each may draw nothing. */
export function ExtraActions({
  form,
  props,
}: {
  readonly form: IntegrationFormDefinition | undefined;
  readonly props: IntegrationActionProps;
}): ReactElement | null {
  const extra = form?.actions?.extra ?? [];
  if (extra.length === 0) return null;
  // Keyed by the component, and by how many times it came before where a form lists one twice.
  const seen = new Map<object, number>();
  return (
    <>
      {extra.map((Action) => {
        const count = seen.get(Action) ?? 0;
        seen.set(Action, count + 1);
        return <Action key={`${actionKeyOf(Action)}:${count}`} {...props} />;
      })}
    </>
  );
}

/** A connection's form, for a new one or an existing one, with its Save button for the page to frame. */
export function ConnectionEditor({
  mode,
  connection,
  form,
  definition,
  integrationId,
  enabled = true,
  frame,
  moreActions,
  onRemove,
  onCancel,
  onSaved,
  defaultName,
}: {
  readonly mode: 'create' | 'edit';
  readonly connection: ConnectionView | null;
  readonly form: IntegrationFormDefinition | undefined;
  /** The integration's server side: its capabilities, whether it tests, and where it keeps its configuration. */
  readonly definition: IntegrationView | undefined;
  /** The integration a new connection is of, when there is no form to say. */
  readonly integrationId?: string;
  /**
   * Whether a new connection is enabled, sent with its first save; the page shows the switch on its state line. A saved
   * connection's switch saves itself (`SavedEnabledSwitch`), so the form never sends it.
   */
  readonly enabled?: boolean;
  /** Puts the form and its buttons in a card, with the connection's state above them. */
  readonly frame: (form: ReactElement, actions: ReactElement) => ReactNode;
  /** Shown after Save, such as Test connection, told whether the form has unsaved changes. */
  readonly moreActions?: (unsaved: boolean) => ReactNode;
  /** Asks and deletes the saved connection; Delete is shown only with it. */
  readonly onRemove?: () => void;
  /** Cancel, where the page offers one. */
  readonly onCancel?: () => void;
  readonly onSaved: (id: string) => void;
  /** The name a new entry of an integration with named entries is offered. */
  readonly defaultName?: string;
}): ReactElement {
  const formId = useId();
  const nameId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const { t } = useTranslation(INTEGRATIONS_NS);
  const api = useApiClient();
  const declared = definition?.capabilities ?? [];
  const testable = definition?.testable !== false;
  const named = definition?.config?.entries === 'named';
  const integration = connection?.integration ?? integrationId ?? form?.id;
  const [name, setName] = useState(
    connection?.name ?? defaultName ?? definition?.config?.defaultName ?? '',
  );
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
  // Whether the connection is enabled is not among them: a saved one's switch saves itself.
  const [saved, setSaved] = useState(() => ({
    settings: connection?.settings ?? {},
    capabilities: connection?.capabilities ?? [],
  }));
  const unsaved =
    mode === 'edit' &&
    (Object.keys(secrets).length > 0 ||
      !sameList(capabilities, saved.capabilities) ||
      !sameSettings(settings, saved.settings));
  const [errors, setErrors] = useState<Readonly<Record<string, string>>>({});
  const [busy, setBusy] = useState(false);
  const checkSaved = useCheckSaved(form);
  const lockedFields = lockedFieldsOf(definition, named ? name : null);

  async function save(): Promise<void> {
    setErrors({});
    setBusy(true);
    // Tells a host's leave guard that a save runs, so the navigation it ends with, such as from a new connection to its
    // page, does not ask to discard what was typed. The end waits one task, for that navigation.
    const formElement = formRef.current;
    announceSubmit(formElement, 'start');
    try {
      const body = {
        // A new connection's switch is part of its form; a saved one's saves itself and is not sent again.
        ...(mode === 'create' ? { enabled } : {}),
        ...(declared.length > 0 ? { capabilities } : {}),
        ...(form ? { settings } : {}),
        ...(Object.keys(secrets).length > 0 ? { secrets } : {}),
      };
      const saved =
        mode === 'create'
          ? await api.request<{ data: { id: string } }>({
              path: 'integrations/connections',
              method: 'POST',
              json: { integration, ...(named ? { name } : {}), ...body },
            })
          : await api.request<{ data: { id: string } }>({
              path: `integrations/connections/${encodeURIComponent(connection!.id)}`,
              method: 'PATCH',
              json: body,
            });
      // An enabled connection is checked as soon as it is saved, so it shows connected or its error, not "not checked".
      // An integration with nothing to test is configured once saved. A saved connection is as enabled as it was.
      await checkSaved(
        saved.data.id,
        (mode === 'create' ? enabled : connection!.enabled) && testable,
        t('form.saved'),
      );
      // An edited connection's page stays open, so typed secrets are cleared once they are stored.
      setSecrets({});
      setSaved({ settings, capabilities });
      // Tells a host's leave guard that what is typed here is saved now, before any navigation the save makes.
      formRef.current?.dispatchEvent(
        new CustomEvent(FORM_SAVED_EVENT, { bubbles: true }),
      );
      onSaved(saved.data.id);
    } catch (failure: unknown) {
      const reason = reasonOf(failure);
      setErrors(
        reason === 'INVALID_SETTINGS' || reason === 'INVALID_CONFIG'
          ? fieldErrors(failure, t('form.invalidSettings'))
          : reason === 'NAME_TAKEN' || reason === 'INVALID_NAME'
            ? {
                name:
                  reason === 'NAME_TAKEN'
                    ? t('form.nameTaken', { name })
                    : t('form.nameInvalid'),
              }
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
        configured={Boolean(definition?.config)}
      />
      {/* An integration's form is its own field group: on a page as wide as this one its fields go two to a row, its
          setup steps across both. */}
      <FieldGroup className='md:*:data-[slot=field-group]:grid md:*:data-[slot=field-group]:grid-cols-2 md:*:data-[slot=field-group]:gap-x-6 [&>[data-slot=field-group]>details]:col-span-full'>
        {named && mode === 'create' ? (
          <Field data-invalid={errors.name ? true : undefined}>
            <FieldLabel htmlFor={nameId}>
              {t('form.name')}
              <IntegrationRequiredMark />
            </FieldLabel>
            <Input
              id={nameId}
              required
              pattern='[A-Za-z0-9][A-Za-z0-9_\-]{0,63}'
              value={name}
              disabled={busy}
              aria-invalid={errors.name ? true : undefined}
              onChange={(event) => setName(event.target.value)}
            />
            <FieldDescription>{t('form.nameHint')}</FieldDescription>
            {errors.name ? (
              <FieldError errors={[{ message: errors.name }]} />
            ) : null}
          </Field>
        ) : null}
        {Object.keys(lockedFields).length > 0 ? (
          <p className='rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground'>
            {t('form.environmentLocked', {
              fields: Object.entries(lockedFields)
                .map(([field, variable]) => `${field} (${variable})`)
                .join(t('capabilities.separator')),
            })}
          </p>
        ) : null}
        {IntegrationForm ? (
          // A form may be lazy, loaded with the page rather than the application.
          <Suspense fallback={<Loader2Icon className='size-4 animate-spin' />}>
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
              name={named ? name : null}
              lockedFields={lockedFields}
              context={definition?.context ?? {}}
            />
          </Suspense>
        ) : mode === 'edit' ? (
          <p className='text-sm text-muted-foreground'>{t('form.noForm')}</p>
        ) : null}
        {errors.root ? (
          <FieldError errors={[{ message: errors.root }]} />
        ) : null}
      </FieldGroup>
    </form>
  );
  // What the actions at the card's foot are told; a custom Save submits the form as the page's own does.
  const actionProps: IntegrationActionProps = {
    mode,
    integration: integration ?? '',
    connection,
    entry: null,
    name: connection?.name ?? null,
    saved: connection !== null,
    enabled: connection?.enabled ?? false,
    editable: true,
    unsaved,
    busy,
    save: () => formRef.current?.requestSubmit(),
    remove: onRemove ?? null,
  };
  const custom = form?.actions;
  const CustomSave =
    custom?.save && 'Component' in custom.save ? custom.save.Component : null;
  const CustomRemove =
    custom?.remove && 'Component' in custom.remove
      ? custom.remove.Component
      : null;
  const RemoveIcon = definition?.config ? Trash2Icon : UnplugIcon;
  // At the card's foot, from its start: Save, then what the page adds (Test connection), Delete, the form's own actions,
  // and Cancel where there is one.
  const actions = (
    <div className='flex flex-wrap items-center gap-2'>
      {CustomSave ? (
        <CustomSave {...actionProps} />
      ) : (
        <Button type='submit' form={formId} disabled={busy}>
          {busy ? (
            <Loader2Icon data-icon='inline-start' className='animate-spin' />
          ) : null}
          {saveLabelOf(form, definition, t)}
        </Button>
      )}
      {moreActions?.(unsaved)}
      {onRemove && custom?.remove !== false ? (
        CustomRemove ? (
          <CustomRemove {...actionProps} />
        ) : (
          <Button
            type='button'
            variant='ghost'
            className='ms-3 px-0 text-destructive hover:bg-transparent hover:text-destructive/70'
            onClick={onRemove}
          >
            <RemoveIcon data-icon='inline-start' />
            {removeLabelOf(form, definition, t)}
          </Button>
        )
      ) : null}
      <ExtraActions form={form} props={actionProps} />
      {unsaved && moreActions && testable ? (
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
  configured,
}: {
  readonly declared: readonly ConnectionCapabilityView[];
  readonly form: IntegrationFormDefinition | undefined;
  readonly value: readonly string[];
  readonly onChange: (value: readonly string[]) => void;
  readonly connection: ConnectionView | null;
  /** What is saved: a check is shown only for a capability that is saved on, since the test checked what is saved. */
  readonly saved: readonly string[];
  readonly disabled: boolean;
  /** Whether the integration keeps its connections in the configuration, whose tab already says what they are for. */
  readonly configured: boolean;
}): ReactElement | null {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const baseId = useId();
  if (declared.length === 0)
    return configured || !form?.purposes?.length ? null : (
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
 * each with its switch on and locked, as the switchable ones look; nothing a test checks. Not for an integration kept in
 * the configuration: the tab it is on says what it is for, and its Enabled switch whether it is on.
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
  configured,
}: {
  readonly connection: ConnectionView;
  readonly form: IntegrationFormDefinition | undefined;
  readonly declared: readonly ConnectionCapabilityView[];
  /** Whether the integration keeps its connections in the configuration, whose tab already says what they are for. */
  readonly configured: boolean;
}): ReactElement | null {
  const { t } = useTranslation(INTEGRATIONS_NS);
  if (declared.length === 0)
    return configured ? null : <FixedCapabilities form={form} />;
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

export function DeleteDialog({
  connection,
  form,
  integrationTitle,
  entryName = null,
  configured = false,
  confirmLabel,
  onClose,
  onDeleted,
}: {
  readonly connection: ConnectionView;
  readonly form: IntegrationFormDefinition | undefined;
  readonly integrationTitle: string;
  /** Whether it is a configuration entry, which deleting removes, rather than a connection, which it disconnects. */
  readonly configured?: boolean;
  /** The confirming button's name, the Delete button's. */
  readonly confirmLabel?: string;
  /** The name of a named configuration entry, which tells it apart from the others of its kind. */
  readonly entryName?: string | null;
  readonly onClose: () => void;
  readonly onDeleted: () => void;
}): ReactElement {
  const { t } = useTranslation(INTEGRATIONS_NS);
  const api = useApiClient();
  const toaster = useToaster();
  const [busy, setBusy] = useState(false);
  const usageWarning = useUsageWarning(form, connection.usage);
  async function remove(): Promise<void> {
    setBusy(true);
    try {
      await api.request({
        path: `integrations/connections/${encodeURIComponent(connection.id)}`,
        method: 'DELETE',
      });
      toaster.show({
        type: 'success',
        title: t(configured ? 'delete.entryDone' : 'delete.done'),
      });
      onDeleted();
    } catch {
      toaster.show({
        type: 'error',
        title: t(configured ? 'delete.entryFailed' : 'delete.failed'),
      });
      setBusy(false);
    }
  }
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t(configured ? 'delete.entryTitle' : 'delete.title', {
              name: entryName
                ? `${integrationTitle} · ${entryName}`
                : labelOf(connection, integrationTitle, form, t),
            })}
          </DialogTitle>
          <DialogDescription>
            {t(configured ? 'delete.entryDescription' : 'delete.description')}
          </DialogDescription>
        </DialogHeader>
        {usageWarning ? (
          <p
            role='alert'
            className='rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive'
          >
            {usageWarning}
          </p>
        ) : null}
        <DialogFooter>
          <Button variant='outline' onClick={onClose} disabled={busy}>
            {t('actions.cancel')}
          </Button>
          <Button
            variant='destructive'
            disabled={busy}
            onClick={() => void remove()}
          >
            {confirmLabel ??
              t(configured ? 'actions.remove' : 'actions.delete')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
