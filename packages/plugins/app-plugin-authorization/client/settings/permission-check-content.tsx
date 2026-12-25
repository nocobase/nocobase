import {
  ApiClientError,
  useApiClient,
  useClientApplication,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  Suspense,
  createElement,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ReactElement,
} from 'react';
import { useSearchParams } from 'react-router';

import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import { Input } from '#components/ui/input';
import { Label } from '#components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '#components/ui/tabs';
import { AUTHORIZATION_NAMESPACE } from '../../shared.js';
import type {
  AuthorizationSubject,
  ConfiguredCredential,
  LocalizedText,
  SubjectOption,
} from '../authorization-client.js';
import { useAuthorizationClient } from '../use-authorization-client.js';
import { RefreshButton } from '#components/refresh-button';
import { AuthorizationPage } from './authorization-page.js';
import type { DataRule } from './default-access-model.js';
import {
  tabOwnsSurface,
  type AuthorizationCheckSubject,
  type AuthorizationCheckSubjectPickerProps,
} from './extensions.js';
import { useLocalizedText } from './localized-text.js';
import { CheckOne } from './permission-check-one.js';
import { decideAll, useLoad } from './permission-check-load.js';
import { ConfigurationHealth } from './permission-check-health.js';
import {
  overviewChecks,
  type CheckTabResource,
} from './permission-check-model.js';
import {
  RULE_KINDS,
  type CheckContext,
  type CheckExtensionTab,
  type DataRules,
  type LoadedRules,
} from './permission-check-context.js';
import { PermissionOverview } from './permission-check-overview.js';
import { permissionWorkspace } from './permission-workspace.js';
import { LoadMoreButton, SettingsError, SettingsLoading } from './shared.js';
import { tabOwnership, tabsFor } from './tab-grants.js';
import { PERMISSION_CHECK_TAB } from './tab-keys.js';
import { useAuthorizationSettings } from './use-authorization-settings.js';
import { useSubjectPages } from './use-subject-pages.js';

/** The surface whose catalog and user directory the page reads; it answers only an unrestricted viewer. */
const SURFACE = 'inspector';
/**
 * Why someone can or cannot see or change something: pick a user or an API key, then read everything it may do laid
 * out as the role editor lays out a role, or check one page or operation step by step; or check the configuration
 * itself for grants and pages that no longer hold together. It only reads; nothing is changed.
 */
export function PermissionCheckContent({
  t,
}: Pick<ReturnType<typeof useTranslation>, 't'>): ReactElement {
  const { i18n } = useTranslation();
  const authz = useAuthorizationClient();
  const api = useApiClient();
  const app = useClientApplication();
  const [params, setParams] = useSearchParams();
  const text = useLocalizedText();
  const settings = useAuthorizationSettings();
  const kinds = useSyncExternalStore(
    settings.checkSubjects.subscribe,
    settings.checkSubjects.list,
  );
  const roleTabs = useSyncExternalStore(
    settings.roleTabs.subscribe,
    settings.roleTabs.list,
  );
  // A member by default; `as` names another kind of subject a plugin added, such as an API key.
  const kind = kinds.find((entry) => entry.key === params.get('as'));
  // A kind other than a member is a credential, such as an API key: it never opens a page.
  const credential = kind !== undefined;
  const subjectType = kind?.type ?? 'user';
  const subjectId = (kind ? params.get('subject') : params.get('user')) ?? '';
  // One object per subject, so what reads it is not asked again each time the page renders.
  const subject = useMemo<AuthorizationSubject | undefined>(
    () => (subjectId ? { type: subjectType, id: subjectId } : undefined),
    [subjectType, subjectId],
  );
  const view = params.get('view') === 'health' ? 'health' : 'check';
  const mode = params.get('mode') === 'check' ? 'check' : 'all';

  const catalog = useLoad(
    useCallback(() => authz.loadOptions(SURFACE), [authz]),
  );
  const rules = useLoad(
    useCallback(
      () =>
        Promise.all(
          RULE_KINDS.map((ruleKind) =>
            api
              .request<{ data: readonly DataRule[] }>({
                path: `authorization/${ruleKind.path}`,
              })
              .then(
                (response): LoadedRules => ({
                  kind: ruleKind,
                  rules: response.data,
                }),
                // A rule plugin the application does not install has no routes; any other failure is an error.
                (error: unknown): LoadedRules =>
                  error instanceof ApiClientError && error.status === 404
                    ? { kind: ruleKind, rules: null }
                    : { kind: ruleKind, error },
              ),
          ),
        ),
      [api],
    ),
  );
  const target = credential ? 'apiKey' : 'role';
  const tabs = useMemo(() => tabsFor(roleTabs, target), [roleTabs, target]);
  const workspace = useMemo(() => {
    if (!catalog.data) return undefined;
    const words = {
      text: (value: LocalizedText) =>
        typeof value === 'string'
          ? value
          : t(value.key, {
              ns: value.ns,
              defaultValue: value.defaultValue ?? value.key,
            }),
      t: (key: string, values?: Record<string, unknown>) => t(key, values),
      language: i18n.language,
    };
    return permissionWorkspace(
      catalog.data,
      settings.pageCatalog(app.runtime.routes),
      settings.pageTitles,
      words,
      settings.workspace,
      target,
      (surface) => tabs.some((tab) => tabOwnsSurface(tab.surfaces, surface)),
    );
  }, [catalog.data, settings, app, t, i18n.language, target, tabs]);
  const extensionTabs = useMemo<readonly CheckExtensionTab[]>(() => {
    if (!catalog.data) return [];
    const resources = catalog.data.sections.flatMap((section) =>
      section.subsections.flatMap((sub) => sub.resources),
    );
    const surfaces = new Map(
      resources.flatMap((resource) =>
        resource.type === 'resource' && resource.surface
          ? [[resource.id, resource.surface] as const]
          : [],
      ),
    );
    return tabs.map((tab) => {
      const owns = tabOwnership(tab, (id) => surfaces.get(id));
      const seen = new Set<string>();
      return {
        tab,
        key: tab.key,
        label: text(tab.title),
        ...(tab.icon
          ? { icon: <tab.icon aria-hidden className='size-4' /> }
          : {}),
        resources: resources.flatMap((resource): CheckTabResource[] => {
          const key = `${resource.type}:${resource.id}`;
          if (!resource.actions.length || seen.has(key) || !owns(resource))
            return [];
          seen.add(key);
          return [
            {
              type: resource.type,
              id: resource.id,
              title: resource.title,
              actions: resource.actions.map(({ name, title }) => ({
                name,
                title,
              })),
            },
          ];
        }),
      };
    });
  }, [catalog.data, tabs, text]);
  const dataRules = useMemo<DataRules>(
    () => ({ kinds: rules.data, retry: rules.retry }),
    [rules.data, rules.retry],
  );
  const context = useMemo<CheckContext | undefined>(
    () =>
      catalog.data && workspace
        ? {
            catalog: catalog.data,
            workspace,
            tabs: extensionTabs,
            rules: dataRules,
          }
        : undefined,
    [catalog.data, workspace, extensionTabs, dataRules],
  );
  const update = (values: Record<string, string | undefined>) =>
    setParams((old) => {
      const next = new URLSearchParams(old);
      for (const [name, value] of Object.entries(values))
        if (value) next.set(name, value);
        else next.delete(name);
      return next;
    });

  return (
    <AuthorizationPage
      tab={PERMISSION_CHECK_TAB}
      description={t('settings.permissionCheck.description')}
      actions={
        <RefreshButton
          label={t('settings.refresh')}
          refreshing={catalog.loading || rules.loading}
          onRefresh={() => {
            catalog.retry();
            rules.retry();
          }}
        />
      }
    >
      <SettingsError error={catalog.error} retry={catalog.retry} />
      {!context ? (
        catalog.error ? null : (
          <SettingsLoading />
        )
      ) : (
        <div className='flex flex-col gap-6'>
          <Tabs
            value={view}
            onValueChange={(next) =>
              update({ view: next === 'health' ? 'health' : undefined })
            }
          >
            <TabsList
              variant='line'
              aria-label={t('settings.permissionCheck.view')}
            >
              <TabsTrigger value='check'>
                {t('settings.permissionCheck.checkAccess')}
              </TabsTrigger>
              <TabsTrigger value='health'>
                {t('settings.permissionCheck.health.title')}
              </TabsTrigger>
            </TabsList>
          </Tabs>
          {view === 'health' ? (
            <ConfigurationHealth context={context} />
          ) : (
            <>
              {kinds.length > 0 && (
                <Tabs
                  value={kind?.key ?? MEMBER_KIND}
                  onValueChange={(next) =>
                    update({
                      as: next === MEMBER_KIND ? undefined : String(next),
                      user: undefined,
                      subject: undefined,
                      resource: undefined,
                      action: undefined,
                    })
                  }
                >
                  <TabsList
                    aria-label={t('settings.permissionCheck.subjectKind')}
                  >
                    <TabsTrigger value={MEMBER_KIND}>
                      {t('settings.permissionCheck.member')}
                    </TabsTrigger>
                    {kinds.map((entry) => (
                      <TabsTrigger key={entry.key} value={entry.key}>
                        {text(entry.title)}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
              )}
              {kind ? (
                <Suspense fallback={<SettingsLoading />}>
                  <SubjectPicker
                    kind={kind}
                    value={subjectId}
                    onChange={(id) => update({ subject: id })}
                  />
                </Suspense>
              ) : (
                <UserPicker
                  value={subjectId}
                  onChange={(id) => update({ user: id })}
                />
              )}
              {subject ? (
                <>
                  <Tabs
                    value={mode}
                    onValueChange={(next) => {
                      if (next === 'all' || next === 'check')
                        update({
                          mode: next === 'check' ? 'check' : undefined,
                        });
                    }}
                  >
                    <TabsList aria-label={t('settings.permissionCheck.mode')}>
                      <TabsTrigger value='all'>
                        {t('settings.permissionCheck.all')}
                      </TabsTrigger>
                      <TabsTrigger value='check'>
                        {t('settings.permissionCheck.one')}
                      </TabsTrigger>
                    </TabsList>
                  </Tabs>
                  <UserAccess
                    key={`${subject.type}:${subject.id}`}
                    subject={subject}
                    credential={credential}
                    context={context}
                    mode={mode}
                    resource={params.get('resource') ?? ''}
                    action={params.get('action') ?? ''}
                    onPick={(resource, action) =>
                      update({ resource, action, mode: 'check' })
                    }
                  />
                </>
              ) : (
                <p className='text-sm text-muted-foreground'>
                  {credential
                    ? t('settings.permissionCheck.pickKey')
                    : t('settings.permissionCheck.pickUser')}
                </p>
              )}
            </>
          )}
        </div>
      )}
    </AuthorizationPage>
  );
}

const MEMBER_KIND = '$member';

const pickerModules = new WeakMap<
  AuthorizationCheckSubject['picker'],
  Promise<{
    readonly default: ComponentType<AuthorizationCheckSubjectPickerProps>;
  }>
>();

/** The picker a plugin registered for its kind of subject, loaded when it is chosen. */
function SubjectPicker({
  kind,
  value,
  onChange,
}: {
  readonly kind: AuthorizationCheckSubject;
  readonly value: string;
  readonly onChange: (id: string | undefined) => void;
}): ReactElement {
  let module = pickerModules.get(kind.picker);
  if (!module) {
    module = kind.picker();
    pickerModules.set(kind.picker, module);
  }
  return createElement(use(module).default, { value, onChange });
}

function UserPicker({
  value,
  onChange,
}: {
  readonly value: string;
  readonly onChange: (id: string | undefined) => void;
}): ReactElement {
  const { t } = useTranslation(AUTHORIZATION_NAMESPACE);
  const text = useLocalizedText();
  const authz = useAuthorizationClient();
  const [chosen, setChosen] = useState<SubjectOption>();
  const [query, setQuery] = useState('');
  const found = useSubjectPages({
    path: SURFACE,
    type: 'user',
    search: query.trim(),
    enabled: !value,
  });

  useEffect(() => {
    if (!value) return;
    if (chosen?.id === value) return;
    let active = true;
    authz.resolveSubjects(SURFACE, 'user', [value]).then(
      (list) => {
        if (active) setChosen(list[0] ?? { id: value, title: value });
      },
      () => {
        if (active) setChosen({ id: value, title: value });
      },
    );
    return () => {
      active = false;
    };
  }, [authz, chosen?.id, value]);

  if (value)
    return (
      <div className='flex flex-wrap items-center gap-3 rounded-lg border px-4 py-3'>
        <div className='min-w-0'>
          <div className='text-xs text-muted-foreground'>
            {t('settings.permissionCheck.user')}
          </div>
          <div className='truncate font-medium' data-slot='checked-user'>
            {chosen?.id === value ? text(chosen.title) : value}
          </div>
          {chosen?.id === value && chosen.description !== undefined && (
            <div className='truncate text-xs text-muted-foreground'>
              {text(chosen.description)}
            </div>
          )}
        </div>
        <Button
          type='button'
          variant='outline'
          size='sm'
          className='ms-auto'
          onClick={() => {
            setChosen(undefined);
            onChange(undefined);
          }}
        >
          {t('settings.permissionCheck.changeUser')}
        </Button>
      </div>
    );
  return (
    <div className='flex flex-col gap-2'>
      <Label htmlFor='permission-check-user'>
        {t('settings.permissionCheck.user')}
      </Label>
      <Input
        id='permission-check-user'
        type='search'
        value={query}
        placeholder={t('settings.permissionCheck.searchUser')}
        onChange={(event) => setQuery(event.target.value)}
      />
      <SettingsError error={found.error} retry={found.retry} />
      {!found.result || found.result.key !== found.key ? (
        found.error ? null : (
          <SettingsLoading />
        )
      ) : found.result.items.length === 0 ? (
        <p className='py-4 text-sm text-muted-foreground'>
          {t('settings.permissionCheck.noUsers')}
        </p>
      ) : (
        <ul className='max-h-72 divide-y overflow-y-auto rounded-lg border'>
          {found.result.items.map((item) => (
            <li key={item.id}>
              <button
                type='button'
                className='flex w-full flex-col items-start px-3 py-2 text-start hover:bg-muted'
                onClick={() => {
                  setChosen(item);
                  onChange(item.id);
                }}
              >
                <span className='text-sm font-medium'>{text(item.title)}</span>
                {item.description !== undefined && (
                  <span className='text-xs text-muted-foreground'>
                    {text(item.description)}
                  </span>
                )}
              </button>
            </li>
          ))}
          <LoadMoreButton
            shown={found.result.items.length}
            total={found.result.total}
            loading={found.loadingMore}
            onClick={found.loadMore}
          />
        </ul>
      )}
    </div>
  );
}

/** The roles a subject holds, and either every permission or one page or operation checked step by step. */
function UserAccess({
  subject,
  credential,
  context,
  mode,
  resource,
  action,
  onPick,
}: {
  readonly subject: AuthorizationSubject;
  readonly credential: boolean;
  readonly context: CheckContext;
  readonly mode: 'all' | 'check';
  readonly resource: string;
  readonly action: string;
  readonly onPick: (resource: string, action: string) => void;
}): ReactElement {
  const { t } = useTranslation(AUTHORIZATION_NAMESPACE);
  const text = useLocalizedText();
  const authz = useAuthorizationClient();
  const configured = useLoad(
    useCallback(() => authz.inspectConfigured(subject), [authz, subject]),
  );
  // A key's roles are those of the person or account it acts as.
  const keyed = credential || configured.data?.credential !== undefined;
  const sets = configured.data?.sets;
  const roleTitle = useCallback(
    (key: string): string => {
      const set = sets?.find((item) => item.key === key);
      // A hidden set is a key's own, not a role: its name is the key's, never a role's.
      if (keyed && set?.hidden) return t('settings.permissionCheck.key.ownSet');
      return set?.title === undefined ? key : text(set.title);
    },
    [keyed, sets, text, t],
  );
  // Everything the overview shows, decided once the overview is first opened and kept for this subject, so going to
  // Check one and back asks nothing again.
  const [overviewOpened, setOverviewOpened] = useState(mode === 'all');
  if (mode === 'all' && !overviewOpened) setOverviewOpened(true);
  const { workspace, tabs } = context;
  const ready = overviewOpened && configured.data !== undefined;
  const decided = useLoad(
    useMemo(
      () =>
        ready
          ? () =>
              decideAll(
                authz,
                subject,
                overviewChecks(
                  workspace,
                  tabs.flatMap((tab) => tab.resources),
                  keyed,
                ),
              )
          : undefined,
      [ready, authz, subject, workspace, tabs, keyed],
    ),
  );
  if (configured.error)
    return <SettingsError error={configured.error} retry={configured.retry} />;
  if (!configured.data) return <SettingsLoading />;
  const access = configured.data;
  const roles = access.sets?.filter((set) => !set.hidden) ?? [];
  const ownSet = keyed && access.sets?.some((set) => set.hidden);
  return (
    <div className='flex flex-col gap-6'>
      <section className='flex flex-col gap-2'>
        <h3 className='text-sm font-medium'>
          {keyed
            ? t('settings.permissionCheck.key.roles')
            : t('settings.permissionCheck.roles')}
        </h3>
        {access.unrestricted && (
          <p className='text-sm text-muted-foreground'>
            {keyed
              ? t('settings.permissionCheck.key.unrestricted')
              : t('settings.permissionCheck.unrestricted')}
          </p>
        )}
        {roles.length ? (
          <ul className='flex flex-wrap gap-1.5' data-slot='checked-roles'>
            {roles.map((set) => (
              <li key={set.key}>
                <Badge variant='secondary'>{roleTitle(set.key)}</Badge>
              </li>
            ))}
          </ul>
        ) : (
          <p className='text-sm text-muted-foreground'>
            {keyed
              ? t('settings.permissionCheck.key.noRoles')
              : t('settings.permissionCheck.noRoles')}
          </p>
        )}
      </section>
      {ownSet ? (
        <section
          className='flex flex-col gap-2 text-sm'
          data-slot='checked-key-set'
        >
          <h3 className='font-medium'>
            {t('settings.permissionCheck.key.ownSetTitle')}
          </h3>
          <p className='text-muted-foreground'>
            {t('settings.permissionCheck.key.ownSetHint')}
          </p>
        </section>
      ) : null}
      {access.credential ? (
        <CredentialSummary credential={access.credential} />
      ) : null}
      {mode === 'all' ? (
        <PermissionOverview
          subject={subject}
          credential={keyed}
          decided={decided}
          context={context}
          roleTitle={roleTitle}
          onPick={onPick}
        />
      ) : (
        <CheckOne
          subject={subject}
          credential={keyed}
          context={context}
          configured={access}
          roleTitle={roleTitle}
          resource={resource}
          action={action}
          onPick={onPick}
        />
      )}
    </div>
  );
}

/** What a credential subject, such as an API key, adds on top of its holder's roles. */
function CredentialSummary({
  credential,
}: {
  readonly credential: ConfiguredCredential;
}): ReactElement {
  const { t } = useTranslation(AUTHORIZATION_NAMESPACE);
  const actions = (credential.permissions ?? []).reduce(
    (total, grant) => total + grant.actions.length,
    0,
  );
  const limits = Object.entries(credential.objects);
  return (
    <section
      className='flex flex-col gap-2 text-sm'
      data-slot='checked-credential'
    >
      <h3 className='font-medium'>{t('settings.permissionCheck.key.title')}</h3>
      {credential.state !== 'active' ? (
        <p
          role='alert'
          className='rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-destructive'
        >
          {t(`settings.permissionCheck.key.${credential.state}`)}
        </p>
      ) : null}
      <p className='text-muted-foreground'>
        {credential.permissions === null
          ? t('settings.permissionCheck.key.unbounded')
          : t('settings.permissionCheck.key.bounded', { count: actions })}
      </p>
      {credential.personless ? (
        <p className='text-muted-foreground'>
          {t('settings.permissionCheck.key.personless')}
        </p>
      ) : null}
      {limits.length ? (
        <ul className='text-muted-foreground'>
          {limits.map(([business, ids]) => (
            <li key={business}>
              {t('settings.permissionCheck.key.objects', {
                business,
                count: ids.length,
              })}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
