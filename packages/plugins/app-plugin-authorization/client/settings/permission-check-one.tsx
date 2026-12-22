import { useTranslation } from '@nocobase/i18n/client';
import { CheckIcon, XIcon } from 'lucide-react';
import { useMemo, type ReactElement, type ReactNode } from 'react';
import { Link, useResolvedPath } from 'react-router';

import { Button } from '#components/ui/button';
import { Label } from '#components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';
import { AUTHORIZATION_NAMESPACE } from '../../shared.js';
import type {
  AuthorizationDecision,
  AuthorizationSubject,
  ConfiguredAccess,
  ConfiguredCredential,
} from '../authorization-client.js';
import { useAuthorizationClient } from '../use-authorization-client.js';
import type { DataRuleKind } from './data-rule-kinds.js';
import { useLocalizedText } from './localized-text.js';
import {
  RULE_KINDS,
  type CheckContext,
  type LoadedRules,
} from './permission-check-context.js';
import { useLoad, useOperatorNames } from './permission-check-load.js';
import {
  checkTargets,
  matchedSources,
  matchingRules,
  scopeDetails,
  type CheckTarget,
} from './permission-check-model.js';
import { ScopeChain } from './permission-check-scope.js';
import { usePermissionEditorLabels } from './permission-editor-labels.js';
import { SettingsError, SettingsLoading } from './shared.js';

/** Why a refusal came, in words, for the reasons the core gives most often. */
const DENIAL_TEXTS: Readonly<Record<string, string>> = {
  NO_MATCHING_GRANT: 'noGrant',
  KEY_HUMAN_ONLY: 'humanOnly',
  KEY_HIGH_RISK: 'highRisk',
  NO_RECORD_ACCESS: 'noRecords',
  EMPTY_RECORD_ACCESS: 'noRecords',
  KEY_DISABLED: 'keyDisabled',
  KEY_EXPIRED: 'keyExpired',
  KEY_SCOPE: 'keyScope',
  UNKNOWN_RESOURCE_ACTION: 'unknown',
};

/** Refusals a key gives before any role or data rule is read. */
const KEY_REFUSALS: ReadonlySet<string> = new Set([
  'KEY_HUMAN_ONLY',
  'KEY_HIGH_RISK',
  'KEY_SCOPE',
  'KEY_DISABLED',
  'KEY_EXPIRED',
]);

/**
 * Check one page or operation: pick it as the role editor lists it, under its tab, and read whether the subject may,
 * and why, step by step — the key, the roles, then the three kinds of data rule for an operation on records.
 */
export function CheckOne({
  subject,
  credential,
  context,
  configured,
  roleTitle,
  resource: resourceValue,
  action,
  onPick,
}: {
  readonly subject: AuthorizationSubject;
  readonly credential: boolean;
  readonly context: CheckContext;
  readonly configured: ConfiguredAccess;
  readonly roleTitle: (key: string) => string;
  readonly resource: string;
  readonly action: string;
  readonly onPick: (resource: string, action: string) => void;
}): ReactElement {
  const { t } = useTranslation(AUTHORIZATION_NAMESPACE);
  const text = useLocalizedText();
  const authz = useAuthorizationClient();
  const labels = usePermissionEditorLabels();
  const { workspace, tabs } = context;
  const groups = useMemo(
    () =>
      checkTargets(workspace, {
        credential,
        labels: {
          menus: labels.menusTab,
          objects: labels.objectsTab,
          settings: labels.settingsTab,
          access: t('settings.permissionCheck.openPage'),
        },
        tabs,
        text,
      }),
    [workspace, credential, labels, tabs, text, t],
  );
  const target = useMemo(
    () =>
      groups
        .flatMap((group) => group.targets)
        .find((entry) => entry.key === resourceValue),
    [groups, resourceValue],
  );
  const actionEntry = target?.actions.find((entry) => entry.name === action);
  const decided = useLoad(
    useMemo(
      () =>
        target && actionEntry
          ? async () => {
              // A menu opening several pages opens when one of them does: the first that opens answers, else the first.
              // The answer keeps the page it is about, so the steps and the debug view name that page.
              const answers = await Promise.all(
                [target.resource, ...(target.alternatives ?? [])].map(
                  async (resource) => ({
                    resource,
                    decision: await authz.inspect({
                      subject,
                      resource: { type: resource.type, id: resource.id },
                      action: actionEntry.name,
                    }),
                  }),
                ),
              );
              return (
                answers.find((answer) => answer.decision.effect !== 'deny') ??
                answers[0]
              );
            }
          : undefined,
      [authz, subject, target, actionEntry],
    ),
  );
  const answered = decided.data;
  // The target as the answering page sees it: a menu's other page when that one opens.
  const shown = useMemo(
    () =>
      target && answered && answered.resource !== target.resource
        ? { ...target, resource: answered.resource }
        : target,
    [target, answered],
  );
  const actionItems = (target?.actions ?? []).map((entry) => ({
    value: entry.name,
    label: entry.label,
  }));
  // A credential's data rules are the ones of the subject it acts as.
  const holders = [
    configured.credential?.holder ?? subject,
    ...(configured.identity?.subjects ?? []),
  ];
  return (
    <section className='flex flex-col gap-4'>
      <div className='grid gap-3 sm:grid-cols-2'>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='permission-check-resource'>
            {t('settings.permissionCheck.object')}
          </Label>
          <Select
            value={target ? resourceValue : null}
            items={groups.flatMap((group) =>
              group.targets.map((entry) => ({
                value: entry.key,
                label: entry.label,
              })),
            )}
            onValueChange={(next) => {
              if (typeof next !== 'string') return;
              const picked = groups
                .flatMap((group) => group.targets)
                .find((entry) => entry.key === next);
              onPick(next, picked?.actions[0]?.name ?? '');
            }}
          >
            <SelectTrigger id='permission-check-resource' className='w-full'>
              <SelectValue
                placeholder={t('settings.permissionCheck.chooseObject')}
              />
            </SelectTrigger>
            <SelectContent>
              {groups.map((group) => (
                <SelectGroup key={group.key}>
                  <SelectLabel>{group.label}</SelectLabel>
                  {group.targets.map((entry) => (
                    <SelectItem key={entry.key} value={entry.key}>
                      {entry.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className='flex flex-col gap-1.5'>
          <Label htmlFor='permission-check-action'>
            {t('settings.permissionCheck.action')}
          </Label>
          <Select
            value={actionEntry ? action : null}
            items={actionItems}
            disabled={!target}
            onValueChange={(next) => {
              if (typeof next === 'string') onPick(resourceValue, next);
            }}
          >
            <SelectTrigger id='permission-check-action' className='w-full'>
              <SelectValue
                placeholder={t('settings.permissionCheck.chooseAction')}
              />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {actionItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>
      <SettingsError error={decided.error} retry={decided.retry} />
      {target && actionEntry ? (
        answered && shown ? (
          <Verdict
            decision={answered.decision}
            target={shown}
            action={actionEntry.name}
            actionTitle={actionEntry.label}
            roleTitle={roleTitle}
            holders={holders}
            credential={configured.credential}
            keyed={credential}
            unrestricted={configured.unrestricted}
            subject={subject}
            context={context}
          />
        ) : decided.error ? null : (
          <SettingsLoading />
        )
      ) : null}
    </section>
  );
}

function Verdict({
  decision,
  target,
  action,
  actionTitle,
  roleTitle,
  holders,
  credential,
  keyed,
  unrestricted,
  subject,
  context,
}: {
  readonly subject: AuthorizationSubject;
  readonly decision: AuthorizationDecision;
  readonly target: CheckTarget;
  readonly action: string;
  readonly actionTitle: string;
  readonly roleTitle: (key: string) => string;
  readonly holders: readonly AuthorizationSubject[];
  readonly credential?: ConfiguredCredential | undefined;
  readonly keyed: boolean;
  readonly unrestricted: boolean;
  readonly context: CheckContext;
}): ReactElement {
  const { t } = useTranslation(AUTHORIZATION_NAMESPACE);
  const operatorNames = useOperatorNames();
  const allowed = decision.effect !== 'deny';
  const page = target.resource.type === 'page';
  // An operation on records takes part in data rules; a page or a plain switch does not.
  const scoped =
    !page &&
    (decision.effect === 'conditional' ||
      target.resource.type === 'database.collection' ||
      context.catalog.sections
        .flatMap((section) => section.subsections)
        .flatMap((sub) => sub.resources)
        .some(
          (item) =>
            item.type === target.resource.type &&
            item.id === target.resource.id &&
            Boolean(item.dataScopes?.[action]?.length),
        ));
  // A credential's own step comes first: it narrows whatever the roles and rules then give.
  const first = credential ? 2 : 1;
  const roles = matchedSources(decision).filter(
    (source) => source.plugin === 'permission-sets',
  );
  const names = { action: actionTitle, object: target.label };
  const rolesPath = useResolvedPath('../roles').pathname;
  const denial = allowed
    ? undefined
    : decision.reasons.find((reason) => DENIAL_TEXTS[reason.code]);
  const details = scopeDetails(decision, operatorNames);
  // A key that refuses first leaves the roles and the data rules unread: their steps say so rather than "none allows".
  const refusal = allowed
    ? undefined
    : decision.reasons.find((reason) => KEY_REFUSALS.has(reason.code))?.code;
  const skipped = t('settings.permissionCheck.key.stepSkipped');
  return (
    <div className='flex flex-col gap-4'>
      <div
        role='status'
        data-slot='permission-verdict'
        data-effect={decision.effect}
        className={
          allowed
            ? 'flex flex-col gap-1 rounded-lg border border-emerald-600/30 bg-emerald-600/10 px-4 py-3'
            : 'flex flex-col gap-1 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-destructive'
        }
      >
        <span className='flex items-center gap-2 font-medium'>
          {allowed ? (
            <CheckIcon className='size-4' />
          ) : (
            <XIcon className='size-4' />
          )}
          {page
            ? allowed
              ? t('settings.permissionCheck.canOpen', names)
              : t('settings.permissionCheck.cannotOpen', names)
            : decision.effect === 'permit'
              ? t('settings.permissionCheck.can', names)
              : decision.effect === 'conditional'
                ? t('settings.permissionCheck.canWithin', names)
                : t('settings.permissionCheck.cannot', names)}
        </span>
        {!allowed && (
          <span className='text-sm' data-slot='permission-denial'>
            {denial
              ? t(
                  `settings.permissionCheck.denial.${DENIAL_TEXTS[denial.code]}`,
                )
              : t('settings.permissionCheck.denial.other')}
          </span>
        )}
      </div>
      <ol className='flex flex-col gap-3'>
        {credential ? (
          <Step index={1} title={t('settings.permissionCheck.key.step')}>
            <CredentialStep
              credential={credential}
              subject={subject}
              target={target}
              action={action}
              refusal={refusal}
            />
          </Step>
        ) : null}
        <Step index={first} title={t('settings.permissionCheck.stepRole')}>
          {refusal ? (
            <span data-slot='permission-step-skipped'>{skipped}</span>
          ) : roles.length ? (
            // Each role opens in Roles, where the permission it gives can be read and changed.
            <span className='flex flex-wrap items-center gap-1.5'>
              {t('settings.permissionCheck.stepRoleBy')}{' '}
              {roles.map((source) => (
                <Link
                  key={source.id}
                  data-slot='permission-step-role'
                  className='rounded bg-muted px-1.5 text-xs leading-5 text-foreground underline-offset-4 hover:underline'
                  title={t('settings.permissionCheck.openRole')}
                  to={{
                    pathname: `${rolesPath}/${encodeURIComponent(source.id)}/edit`,
                  }}
                >
                  {roleTitle(source.id)}
                </Link>
              ))}
            </span>
          ) : allowed && unrestricted ? (
            t('settings.permissionCheck.stepUnrestricted')
          ) : keyed ? (
            t('settings.permissionCheck.key.stepRoleNone')
          ) : (
            t('settings.permissionCheck.stepRoleNone')
          )}
        </Step>
        {scoped && refusal ? (
          RULE_KINDS.map((kind, index) => (
            <Step
              key={kind.key}
              index={index + first + 1}
              title={t(`settings.permissionCheck.step.${kind.texts}`)}
            >
              <span data-slot='permission-step-skipped'>{skipped}</span>
            </Step>
          ))
        ) : scoped ? (
          RULE_KINDS.map((kind, index) => (
            <RuleStep
              key={kind.key}
              index={index + first + 1}
              kind={kind}
              rules={context.rules.kinds?.find((entry) => entry.kind === kind)}
              retry={context.rules.retry}
              target={target}
              action={action}
              holders={holders}
            />
          ))
        ) : (
          <Step
            index={first + 1}
            title={t('settings.permissionCheck.stepScope')}
          >
            {page
              ? t('settings.permissionCheck.pageNoScope')
              : t('settings.permissionCheck.switchNoScope')}
          </Step>
        )}
      </ol>
      {details.length > 0 && (
        <section className='flex flex-col gap-2 rounded-lg border px-4 py-3 text-sm'>
          <h3 className='font-medium'>
            {t('settings.permissionCheck.scopeTitle')}
          </h3>
          <ScopeChain
            decision={decision}
            context={context}
            resource={target.resource}
            action={action}
            roleTitle={roleTitle}
          />
        </section>
      )}
      <details
        className='rounded-lg border px-4 py-3 text-sm'
        data-slot='permission-check-low-level'
      >
        <summary className='cursor-pointer text-muted-foreground'>
          {t('settings.permissionCheck.lowLevel.title')}
        </summary>
        <div className='mt-3 flex flex-col gap-3'>
          <code className='text-xs text-muted-foreground'>
            {target.resource.type}:{target.resource.id} · {action}
          </code>
          {details.map((detail) => (
            <div key={detail.collection} className='flex flex-col gap-0.5'>
              <code className='text-xs'>
                database.collection:{detail.collection}
              </code>
              {detail.conditions && (
                <code className='text-xs break-all text-muted-foreground'>
                  {detail.conditions}
                </code>
              )}
            </div>
          ))}
          <ul className='flex list-disc flex-col gap-1 ps-5 text-muted-foreground'>
            {decision.reasons.map((reason, index) => (
              <li key={`${reason.code}:${String(index)}`}>
                <code>{reason.code}</code> {reason.message}
              </li>
            ))}
          </ul>
        </div>
      </details>
    </div>
  );
}

/**
 * A credential's part in one decision: whether it covers the operation, the records it keeps as configured, and — for
 * chosen records — which of them it reaches now, the others being left out by the roles and data rules below.
 */
function CredentialStep({
  credential,
  subject,
  target,
  action,
  refusal,
}: {
  readonly credential: ConfiguredCredential;
  readonly subject: AuthorizationSubject;
  readonly target: CheckTarget;
  readonly action: string;
  /** The key's own refusal, when it refused before any role was read. */
  readonly refusal: string | undefined;
}): ReactElement {
  const { t } = useTranslation(AUTHORIZATION_NAMESPACE);
  if (refusal === 'KEY_HUMAN_ONLY')
    return <>{t('settings.permissionCheck.key.stepHumanOnly')}</>;
  if (refusal === 'KEY_HIGH_RISK')
    return <>{t('settings.permissionCheck.key.stepHighRisk')}</>;
  if (refusal === 'KEY_SCOPE')
    return <>{t('settings.permissionCheck.key.stepMissing')}</>;
  if (credential.state !== 'active')
    return <>{t(`settings.permissionCheck.key.${credential.state}`)}</>;
  if (credential.permissions === null)
    return <>{t('settings.permissionCheck.key.stepUnbounded')}</>;
  const entry = credential.permissions
    .find(
      (grant) =>
        grant.resource.type === target.resource.type &&
        grant.resource.id === target.resource.id,
    )
    ?.actions.find((item) => item.action === action);
  if (!entry) return <>{t('settings.permissionCheck.key.stepMissing')}</>;
  const scopes: unknown = entry.policy?.scopes;
  const records =
    scopes && typeof scopes === 'object'
      ? Object.entries(scopes as Record<string, unknown>)
      : [];
  return (
    <span className='flex flex-col gap-1'>
      <span>{t('settings.permissionCheck.key.stepCovers')}</span>
      {records.map(([scope, value]) => (
        <ScopeRecords
          key={scope}
          subject={subject}
          target={target}
          action={action}
          scope={scope}
          value={value}
        />
      ))}
    </span>
  );
}

/** One data scope of a key: what it is configured to keep, and for chosen records which of them it reaches now. */
function ScopeRecords({
  subject,
  target,
  action,
  scope,
  value,
}: {
  readonly subject: AuthorizationSubject;
  readonly target: CheckTarget;
  readonly action: string;
  readonly scope: string;
  readonly value: unknown;
}): ReactElement {
  const { t } = useTranslation(AUTHORIZATION_NAMESPACE);
  const authz = useAuthorizationClient();
  const ids = useMemo(() => {
    if (!value || typeof value !== 'object') return undefined;
    const chosen: unknown = Reflect.get(value, 'ids');
    return Reflect.get(value, 'type') === 'records' && Array.isArray(chosen)
      ? chosen.filter((id): id is string => typeof id === 'string')
      : undefined;
  }, [value]);
  const { type, id } = target.resource;
  const reached = useLoad(
    useMemo(
      () =>
        ids?.length
          ? () =>
              authz.inspectRecords(subject, {
                resource: { type, id },
                action,
                scope,
                ids,
              })
          : undefined,
      [authz, subject, type, id, action, scope, ids],
    ),
  );
  const list = (values: readonly string[]) =>
    values.length
      ? values.join(', ')
      : t('settings.permissionCheck.key.noRecords');
  return (
    <span className='flex flex-col' data-slot='credential-records'>
      <span>
        {t('settings.permissionCheck.key.configured', {
          scope,
          records: scopeLabel(value, t),
        })}
      </span>
      {ids?.length ? (
        // A failed read is not a refusal: it says so, with a way to read again, rather than listing every record as left out.
        reached.error ? (
          <span
            role='alert'
            className='flex flex-wrap items-center gap-2 text-destructive'
          >
            {t('settings.permissionCheck.key.recordsFailed')}
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={reached.retry}
            >
              {t('settings.retry')}
            </Button>
          </span>
        ) : !reached.data ? (
          <span>…</span>
        ) : (
          <>
            <span data-slot='credential-reached'>
              {t('settings.permissionCheck.key.reached', {
                records: list(reached.data.reached),
              })}
            </span>
            {ids.some((item) => !reached.data!.reached.includes(item)) ? (
              <span data-slot='credential-left-out'>
                {t('settings.permissionCheck.key.leftOut', {
                  records: list(
                    ids.filter((item) => !reached.data!.reached.includes(item)),
                  ),
                })}
              </span>
            ) : null}
          </>
        )
      ) : (
        <span>{t('settings.permissionCheck.key.intersection')}</span>
      )}
    </span>
  );
}

/** How a key's data scope value reads: every record, the records chosen, a named record access, or none. */
function scopeLabel(
  value: unknown,
  t: (key: string, options?: Record<string, unknown>) => string,
): string {
  if (value === '' || value === null || value === undefined)
    return t('settings.permissionCheck.key.noRecords');
  if (typeof value === 'string')
    return value === 'allRecords'
      ? t('settings.permissionCheck.key.allRecords')
      : value;
  if (typeof value === 'object') {
    const type: unknown = Reflect.get(value, 'type');
    const ids: unknown = Reflect.get(value, 'ids');
    if (type === 'all') return t('settings.permissionCheck.key.allRecords');
    if (type === 'records' && Array.isArray(ids))
      return t('settings.permissionCheck.key.chosen', {
        count: ids.length,
        ids: ids.slice(0, 5).join(', '),
      });
    const key: unknown = Reflect.get(value, 'key');
    if (type === 'recordAccess' && typeof key === 'string')
      return key === 'allRecords'
        ? t('settings.permissionCheck.key.allRecords')
        : key;
  }
  return t('settings.permissionCheck.key.noRecords');
}

function Step({
  index,
  title,
  children,
}: {
  readonly index: number;
  readonly title: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <li className='flex gap-3' data-slot='permission-step'>
      <span
        aria-hidden
        className='flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary'
      >
        {index}
      </span>
      <div className='min-w-0 text-sm'>
        <div className='font-medium'>{title}</div>
        <div className='text-muted-foreground'>{children}</div>
      </div>
    </li>
  );
}

/**
 * One kind of data rule's part in the decision: the rules that name the object, the operation and the subject. A
 * plugin that is not installed says so; a rule list that failed to load says that, with a way to read again, and is
 * never shown as "no rule applies".
 */
function RuleStep({
  index,
  kind,
  rules,
  retry,
  target,
  action,
  holders,
}: {
  readonly index: number;
  readonly kind: DataRuleKind;
  /** Absent while the rules are read. */
  readonly rules: LoadedRules | undefined;
  readonly retry: () => void;
  readonly target: CheckTarget;
  readonly action: string;
  readonly holders: readonly AuthorizationSubject[];
}): ReactElement {
  const { t } = useTranslation(AUTHORIZATION_NAMESPACE);
  const text = useLocalizedText();
  const rulesPath = useResolvedPath('../default-access').pathname;
  const title = t(`settings.permissionCheck.step.${kind.texts}`);
  if (!rules)
    return (
      <Step index={index} title={title}>
        …
      </Step>
    );
  if (rules.error)
    return (
      <Step index={index} title={title}>
        <span data-slot='permission-rule-error'>
          <SettingsError error={rules.error} retry={retry} inline />
        </span>
      </Step>
    );
  if (rules.rules === null || rules.rules === undefined)
    return (
      <Step index={index} title={title}>
        {t('settings.permissionCheck.notInstalled')}
      </Step>
    );
  const found = matchingRules(
    kind,
    rules.rules,
    target.resource,
    action,
    holders,
  );
  return (
    <Step index={index} title={title}>
      {found.length === 0 ? (
        t('settings.permissionCheck.noRules')
      ) : (
        <ul className='flex flex-wrap gap-x-3'>
          {found.map((rule) => (
            <li key={rule.key}>
              <Link
                className='underline underline-offset-4'
                to={{
                  pathname: rulesPath,
                  search: `?${new URLSearchParams({ rule: kind.key, edit: rule.key })}`,
                }}
              >
                {rule.title === undefined ? rule.key : text(rule.title)}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Step>
  );
}
