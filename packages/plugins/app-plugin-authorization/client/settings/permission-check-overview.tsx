import { useTranslation } from '@nocobase/i18n/client';
import { CheckIcon, TriangleAlertIcon, XIcon } from 'lucide-react';
import {
  createElement,
  useCallback,
  useMemo,
  useState,
  type ReactElement,
} from 'react';

import {
  PermissionEditor,
  type PermissionEditorExtraTab,
  type PermissionObject,
} from '#components/permission-editor';
import { menuLeaves } from '#components/permission-editor-model';
import { Button } from '#components/ui/button';
import { AUTHORIZATION_NAMESPACE } from '../../shared.js';
import type {
  AuthorizationDecision,
  AuthorizationSubject,
} from '../authorization-client.js';
import { useAuthorizationClient } from '../use-authorization-client.js';
import { useLocalizedText } from './localized-text.js';
import type { CheckContext } from './permission-check-context.js';
import {
  decideAll,
  useLoad,
  useOperatorNames,
  type Loaded,
} from './permission-check-load.js';
import {
  checkObject,
  consistencyIssues,
  decidedGrants,
  decisionKey,
  effectiveValue,
  isAllowed,
  matchedSources,
  scopeDetails,
  unlimitedReach,
  type ConsistencyIssue,
} from './permission-check-model.js';
import { ScopeBadge } from './permission-check-scope.js';
import { usePermissionEditorLabels } from './permission-editor-labels.js';
import type { PermissionWorkspace } from './permissions-model.js';
import { forgetFailedRoleTabModule, roleTabModule } from './role-tab-module.js';
import { SettingsError, SettingsLoading } from './shared.js';

/**
 * Everything a subject may do now, laid out exactly as the role editor lays out a role: the same tabs (Page access,
 * Business operations, System settings and the extension tabs, without Page access for an API key), the same groups
 * and rows, read-only. Each row shows what the server decides for this subject, not what one role stores, with the
 * roles it comes from and, for an operation within a data scope, where its records come from.
 */
export function PermissionOverview({
  subject,
  credential,
  decided,
  context,
  roleTitle,
  onPick,
}: {
  readonly subject: AuthorizationSubject;
  readonly credential: boolean;
  /** Every check the overview makes (`overviewChecks`), decided for the subject; read by the caller, kept per subject. */
  readonly decided: Loaded<ReadonlyMap<string, AuthorizationDecision>>;
  readonly context: CheckContext;
  readonly roleTitle: (key: string) => string;
  readonly onPick: (resource: string, action: string) => void;
}): ReactElement {
  const { t, i18n } = useTranslation(AUTHORIZATION_NAMESPACE);
  const labels = usePermissionEditorLabels();
  const { workspace, tabs } = context;
  const decisions = decided.data;
  const value = useMemo(
    () =>
      decisions
        ? effectiveValue(workspace, decisions)
        : { menus: [], grants: {} },
    [workspace, decisions],
  );
  const decisionOf = useCallback(
    (actionId: string) => {
      const binding = workspace.bindings.get(actionId);
      return binding
        ? decisions?.get(decisionKey(binding.resource, binding.action))
        : undefined;
    },
    [workspace, decisions],
  );
  // The objects shown in one row, with one line under the last for the row as a whole: the roles its operations
  // come from and where the records of each one within a data scope come from. A row with nothing allowed has none.
  const shownRow = useCallback(
    (row: readonly PermissionObject[]): PermissionObject[] => {
      const shown = row.map((object) =>
        checkObject(object, workspace, credential),
      );
      const last = shown.length - 1;
      const allowed = shown.some((object) =>
        object.actions.some((action) => isAllowed(decisionOf(action.id))),
      );
      return shown.map((object, index) =>
        index === last && allowed
          ? {
              ...object,
              footnote: (
                <ObjectFootnote
                  objects={shown}
                  workspace={workspace}
                  decisionOf={decisionOf}
                  context={context}
                  roleTitle={roleTitle}
                  onPick={onPick}
                />
              ),
            }
          : object,
      );
    },
    [workspace, credential, decisionOf, context, roleTitle, onPick],
  );
  const objects = useMemo(
    () => workspace.objects.flatMap((object) => shownRow([object])),
    [workspace, shownRow],
  );
  const settings = useMemo(
    () =>
      workspace.settings.map((page) => ({
        ...page,
        objects: shownRow(page.objects),
      })),
    [workspace, shownRow],
  );
  const extraTabs = useMemo<readonly PermissionEditorExtraTab[]>(
    () =>
      tabs.map((tab) => ({
        value: `extension:${tab.key}`,
        label: tab.label,
        ...(tab.icon ? { icon: tab.icon } : {}),
        content: (
          <div className='flex flex-col gap-4'>
            {decisions && (
              <ExtensionTabView
                tab={tab}
                decisions={decisions}
                credential={credential}
              />
            )}
            <ExtensionTabDecisions
              tab={tab}
              decisions={decisions}
              context={context}
              roleTitle={roleTitle}
              onPick={onPick}
            />
          </div>
        ),
      })),
    [tabs, decisions, credential, context, roleTitle, onPick],
  );
  // The editor's words for a role, said of whoever is checked.
  const checkLabels = useMemo(() => {
    const format = new Intl.ListFormat(i18n.language, { type: 'conjunction' });
    const list = (items: readonly string[]): string => format.format(items);
    return {
      ...labels,
      readOnly: t('settings.permissionCheck.overviewHint'),
      objectsHint: t('settings.permissionCheck.editor.objectsHint'),
      missingPage: (pages: readonly string[]) =>
        t('settings.permissionCheck.editor.missingPage', {
          pages: list(
            pages.map((text) =>
              t('settings.permissionEditor.quoted', { text }),
            ),
          ),
        }),
      settingsVisible: (pages: readonly string[]) =>
        t('settings.permissionCheck.editor.settingsVisible', {
          pages: list(pages),
        }),
      settingsNoneVisible: t(
        'settings.permissionCheck.editor.settingsNoneVisible',
      ),
      pageOpens: t('settings.permissionCheck.editor.pageOpens'),
      pageClosed: t('settings.permissionCheck.editor.pageClosed'),
      pageNotOpen: t('settings.permissionCheck.editor.pageNotOpen'),
      pageMissingView: t('settings.permissionCheck.editor.pageMissingView'),
    };
  }, [labels, t, i18n.language]);
  const issues = useMemo(
    () => (credential ? [] : consistencyIssues(workspace, value)),
    [credential, workspace, value],
  );

  if (decided.error)
    return <SettingsError error={decided.error} retry={decided.retry} />;
  if (!decisions) return <SettingsLoading />;
  // Several settings pages may list one action; it is still one permission.
  const allowed = (actions: readonly string[]): number =>
    new Set(actions.filter((id) => Boolean(value.grants[id]))).size;
  const summary = [
    ...(credential
      ? []
      : [
          {
            key: 'menus',
            label: labels.menusTab,
            count: menuLeaves(workspace.menus).filter(
              (menu) => !menu.public && value.menus.includes(menu.id),
            ).length,
          },
        ]),
    {
      key: 'objects',
      label: labels.objectsTab,
      count: allowed(
        objects.flatMap((object) => object.actions.map((action) => action.id)),
      ),
    },
    {
      key: 'settings',
      label: labels.settingsTab,
      count: allowed(
        settings.flatMap((page) =>
          page.objects.flatMap((object) =>
            object.actions.map((action) => action.id),
          ),
        ),
      ),
    },
    ...tabs.map((tab) => ({
      key: `extension:${tab.key}`,
      label: tab.label,
      count: tab.resources
        .flatMap((resource) =>
          resource.actions.map((action) =>
            decisions.get(decisionKey(resource, action.name)),
          ),
        )
        .filter(isAllowed).length,
    })),
  ];
  return (
    <div className='flex flex-col gap-4'>
      <section
        aria-label={t('settings.permissionCheck.summary')}
        data-slot='permission-check-summary'
        className='grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5'
      >
        {summary.map((entry) => (
          <div
            key={entry.key}
            data-slot='permission-check-summary-tab'
            data-tab={entry.key}
            className='rounded-lg border bg-muted/40 px-3 py-2'
          >
            <div className='truncate text-xs text-muted-foreground'>
              {entry.label}
            </div>
            <div className='text-sm'>
              <span className='text-base font-semibold'>{entry.count}</span>{' '}
              <span className='text-muted-foreground'>
                {t('settings.permissionCheck.allowedCount')}
              </span>
            </div>
          </div>
        ))}
      </section>
      {credential ? null : <ConsistencyList issues={issues} onPick={onPick} />}
      <PermissionEditor
        tabVariant='line'
        className='rounded-lg'
        menus={credential ? [] : workspace.menus}
        objects={objects}
        settings={settings}
        value={value}
        onChange={() => undefined}
        readOnly
        credential={credential}
        {...(credential
          ? { builtInTabs: ['objects', 'settings'] as const }
          : {})}
        defaultTab={credential ? 'objects' : 'menus'}
        tabs={extraTabs}
        labels={checkLabels}
      />
      <LowLevelView subject={subject} context={context} roleTitle={roleTitle} />
    </div>
  );
}

/** The roles an object's operations come from, and for each one within a data scope, where its records come from. */
function ObjectFootnote({
  objects,
  workspace,
  decisionOf,
  context,
  roleTitle,
  onPick,
}: {
  readonly objects: readonly PermissionObject[];
  readonly workspace: PermissionWorkspace;
  readonly decisionOf: (actionId: string) => AuthorizationDecision | undefined;
  readonly context: CheckContext;
  readonly roleTitle: (key: string) => string;
  readonly onPick: (resource: string, action: string) => void;
}): ReactElement {
  const { t } = useTranslation(AUTHORIZATION_NAMESPACE);
  const operatorNames = useOperatorNames();
  const decided = objects
    .flatMap((object) => object.actions)
    .flatMap((action) => {
      const decision = decisionOf(action.id);
      const binding = workspace.bindings.get(action.id);
      return decision && binding ? [{ action, decision, binding }] : [];
    });
  const roles = [
    ...new Set(
      decided.flatMap(({ decision }) =>
        isAllowed(decision)
          ? matchedSources(decision)
              .filter((source) => source.plugin === 'permission-sets')
              .map((source) => roleTitle(source.id))
          : [],
      ),
    ),
  ];
  const scoped = decided.filter(
    ({ decision }) =>
      decision.effect === 'conditional' &&
      scopeDetails(decision, operatorNames).length > 0,
  );
  const first =
    decided.find(({ decision }) => isAllowed(decision)) ?? decided[0];
  return (
    <span
      className='flex flex-wrap items-center gap-x-2 gap-y-1'
      data-slot='permission-check-sources'
    >
      <span>
        {roles.length
          ? t('settings.permissionCheck.fromRoles', { roles: roles.join(', ') })
          : t('settings.permissionCheck.fromOther')}
      </span>
      {scoped.map(({ action, decision, binding }) => (
        <ScopeBadge
          key={action.id}
          label={t('settings.permissionCheck.scopeOf', {
            action: action.label,
          })}
          decision={decision}
          context={context}
          resource={binding.resource}
          action={binding.action}
          roleTitle={roleTitle}
        />
      ))}
      {first && (
        <button
          type='button'
          data-slot='permission-check-why'
          className='text-foreground underline underline-offset-4'
          onClick={() =>
            onPick(
              `${first.binding.resource.type}:${first.binding.resource.id}`,
              first.binding.action,
            )
          }
        >
          {t('settings.permissionCheck.why')}
        </button>
      )}
    </span>
  );
}

/**
 * The extension's own view, such as Multi-portal's portals and their pages, read-only and filled with what the subject
 * may do there. A key's view lists no more than that, as it lists no more than a key's ceiling when one is given.
 */
function ExtensionTabView({
  tab,
  decisions,
  credential,
}: {
  readonly tab: CheckContext['tabs'][number];
  readonly decisions: ReadonlyMap<string, AuthorizationDecision>;
  readonly credential: boolean;
}): ReactElement {
  const value = useMemo(
    () => decidedGrants(tab.resources, decisions),
    [tab.resources, decisions],
  );
  const module = useLoad(useCallback(() => roleTabModule(tab.tab), [tab.tab]));
  if (module.error)
    return (
      <SettingsError
        error={module.error}
        retry={() => {
          // Only a retry asked for here loads it again; the role editor keeps showing its first failure.
          forgetFailedRoleTabModule(tab.tab);
          module.retry();
        }}
      />
    );
  if (!module.data) return <SettingsLoading />;
  return createElement(module.data.default, {
    target: credential ? 'apiKey' : 'role',
    editable: false,
    value,
    onChange: () => undefined,
    ceiling: credential ? value : null,
  });
}

/** What an extension tab, such as Multi-portal, owns, decided for the subject, each with a way to check why. */
function ExtensionTabDecisions({
  tab,
  decisions,
  context,
  roleTitle,
  onPick,
}: {
  readonly tab: CheckContext['tabs'][number];
  readonly decisions: ReadonlyMap<string, AuthorizationDecision> | undefined;
  readonly context: CheckContext;
  readonly roleTitle: (key: string) => string;
  readonly onPick: (resource: string, action: string) => void;
}): ReactElement | null {
  const text = useLocalizedText();
  // The tab's own view shows what it lists; without resources in the catalog there is nothing decided to add.
  if (!tab.resources.length) return null;
  return (
    <ul
      className='divide-y rounded-lg border'
      data-slot='permission-check-extension'
    >
      {tab.resources.map((resource) => (
        <li
          key={`${resource.type}:${resource.id}`}
          className='flex flex-col gap-1.5 px-4 py-3'
        >
          <span className='text-sm font-semibold'>{text(resource.title)}</span>
          <ul className='flex flex-wrap gap-x-4 gap-y-1 text-sm'>
            {resource.actions.map((action) => {
              const decision = decisions?.get(
                decisionKey(resource, action.name),
              );
              const on = isAllowed(decision);
              return (
                <li
                  key={action.name}
                  className='inline-flex items-center gap-1.5'
                  data-effect={decision?.effect}
                >
                  {on ? (
                    <CheckIcon aria-hidden className='size-4 text-primary' />
                  ) : (
                    <XIcon
                      aria-hidden
                      className='size-4 text-muted-foreground'
                    />
                  )}
                  <button
                    type='button'
                    className={
                      on
                        ? 'underline-offset-4 hover:underline'
                        : 'text-muted-foreground underline-offset-4 hover:underline'
                    }
                    onClick={() =>
                      onPick(`${resource.type}:${resource.id}`, action.name)
                    }
                  >
                    {text(action.title)}
                  </button>
                  {decision?.effect === 'conditional' && (
                    <ScopeBadge
                      decision={decision}
                      context={context}
                      resource={resource}
                      action={action.name}
                      roleTitle={roleTitle}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ul>
  );
}

/** The two kinds of contradiction between pages and operations, each with a way to check it. */
function ConsistencyList({
  issues,
  onPick,
}: {
  readonly issues: readonly ConsistencyIssue[];
  readonly onPick: (resource: string, action: string) => void;
}): ReactElement {
  const { t, i18n } = useTranslation(AUTHORIZATION_NAMESPACE);
  return (
    <section
      className='flex flex-col gap-2 rounded-lg border px-4 py-3'
      data-slot='permission-check-consistency'
    >
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <h3 className='text-sm font-medium'>
          {t('settings.permissionCheck.consistency.title')}
        </h3>
        <span
          className={
            issues.length
              ? 'rounded-4xl border border-amber-600/30 bg-amber-500/10 px-2 text-xs leading-5 text-amber-700 dark:text-amber-400'
              : 'rounded-4xl border border-emerald-600/30 bg-emerald-600/10 px-2 text-xs leading-5 text-emerald-700 dark:text-emerald-400'
          }
        >
          {issues.length
            ? t('settings.permissionCheck.consistency.count', {
                count: issues.length,
              })
            : t('settings.permissionCheck.consistency.fine')}
        </span>
      </div>
      {issues.length === 0 ? (
        <p className='text-sm text-muted-foreground'>
          {t('settings.permissionCheck.consistency.none')}
        </p>
      ) : (
        <ul className='flex flex-col gap-1.5'>
          {issues.map((issue) => (
            <li
              key={
                issue.kind === 'empty-page'
                  ? `${issue.kind}:${issue.page}:${issue.object}`
                  : `${issue.kind}:${issue.object}`
              }
              data-slot='permission-check-issue'
              data-kind={issue.kind}
              className='flex flex-wrap items-start justify-between gap-x-3 gap-y-0.5 text-sm text-amber-700 dark:text-amber-400'
            >
              <span className='inline-flex min-w-0 items-start gap-1.5'>
                <TriangleAlertIcon
                  aria-hidden
                  className='mt-0.5 size-4 shrink-0'
                />
                <span>
                  {issue.kind === 'empty-page'
                    ? t('settings.permissionCheck.consistency.emptyPage', {
                        page: issue.page,
                        object: issue.object,
                        action: issue.action,
                      })
                    : t('settings.permissionCheck.consistency.unreachable', {
                        object: issue.object,
                        pages: new Intl.ListFormat(i18n.language, {
                          type: 'conjunction',
                        }).format(issue.pages),
                      })}
                </span>
              </span>
              {issue.target && (
                <Button
                  type='button'
                  variant='link'
                  size='sm'
                  className='h-5 px-0'
                  onClick={() =>
                    onPick(
                      `${issue.target!.resource.type}:${issue.target!.resource.id}`,
                      issue.target!.action,
                    )
                  }
                >
                  {t('settings.permissionCheck.why')}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const TABLE_ACTIONS = ['read', 'create', 'update', 'delete'] as const;

/**
 * The data tables underneath, as the database layer decides them: what an engineer reads to see the raw conditions.
 * Folded away, and read only once opened.
 */
function LowLevelView({
  subject,
  context,
  roleTitle,
}: {
  readonly subject: AuthorizationSubject;
  readonly context: CheckContext;
  readonly roleTitle: (key: string) => string;
}): ReactElement {
  const { t } = useTranslation(AUTHORIZATION_NAMESPACE);
  const [open, setOpen] = useState(false);
  return (
    <details
      className='rounded-lg border px-4 py-3 text-sm'
      data-slot='permission-check-low-level'
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className='cursor-pointer text-muted-foreground'>
        {t('settings.permissionCheck.lowLevel.title')}
      </summary>
      {open && (
        <TableDecisions
          subject={subject}
          context={context}
          roleTitle={roleTitle}
        />
      )}
    </details>
  );
}

function TableDecisions({
  subject,
  context,
  roleTitle,
}: {
  readonly subject: AuthorizationSubject;
  readonly context: CheckContext;
  readonly roleTitle: (key: string) => string;
}): ReactElement {
  const { t } = useTranslation(AUTHORIZATION_NAMESPACE);
  const text = useLocalizedText();
  const authz = useAuthorizationClient();
  const operatorNames = useOperatorNames();
  const { collections } = context.catalog;
  const checks = useMemo(
    () =>
      collections.flatMap((collection) =>
        TABLE_ACTIONS.map((action) => ({
          resource: { type: 'database.collection', id: collection.name },
          action,
        })),
      ),
    [collections],
  );
  const decided = useLoad(
    useCallback(
      () => decideAll(authz, subject, checks),
      [authz, subject, checks],
    ),
  );
  if (decided.error)
    return <SettingsError error={decided.error} retry={decided.retry} />;
  if (!decided.data) return <SettingsLoading />;
  const decisions = decided.data;
  return (
    <div className='mt-3 flex flex-col gap-2'>
      <p className='text-muted-foreground'>
        {t('settings.permissionCheck.lowLevel.hint')}
      </p>
      {collections.length === 0 ? (
        <p className='text-muted-foreground'>
          {t('settings.permissionCheck.lowLevel.none')}
        </p>
      ) : (
        <ul className='divide-y rounded-md border' data-slot='low-level-tables'>
          {collections.map((collection) => (
            <li key={collection.name} className='flex flex-col gap-1 px-3 py-2'>
              <span className='flex flex-wrap items-baseline gap-2'>
                <span className='font-medium'>
                  {collection.title === undefined
                    ? collection.name
                    : text(collection.title)}
                </span>
                <code className='text-xs text-muted-foreground'>
                  database.collection:{collection.name}
                </code>
              </span>
              <ul className='flex flex-col gap-0.5 font-mono text-xs'>
                {TABLE_ACTIONS.map((action) => {
                  const decision = decisions.get(
                    decisionKey(
                      { type: 'database.collection', id: collection.name },
                      action,
                    ),
                  );
                  const reach = decision && unlimitedReach(decision);
                  const conditions = decision
                    ? scopeDetails(decision, operatorNames)
                        .flatMap((detail) =>
                          detail.conditions ? [detail.conditions] : [],
                        )
                        .join(' ∧ ')
                    : '';
                  const roles = decision
                    ? matchedSources(decision)
                        .filter((source) => source.plugin === 'permission-sets')
                        .map((source) => roleTitle(source.id))
                    : [];
                  return (
                    <li
                      key={action}
                      data-effect={decision?.effect}
                      data-reach={reach}
                      className='break-all text-muted-foreground'
                    >
                      <span className='text-foreground'>{action}</span> →{' '}
                      {reach === 'unrestricted'
                        ? `${t('settings.permissionCheck.lowLevel.unrestricted')} · ${t('settings.permissionCheck.lowLevel.everything')}`
                        : reach === 'everything'
                          ? t('settings.permissionCheck.lowLevel.everything')
                          : (decision?.effect ?? '—')}
                      {roles.length ? ` · ${roles.join(', ')}` : ''}
                      {conditions ? ` · ${conditions}` : ''}
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
