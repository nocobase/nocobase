import { useClientApplication } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { CircleCheckIcon, TriangleAlertIcon } from 'lucide-react';
import { useCallback, useMemo, type ReactElement, type ReactNode } from 'react';
import { Link, useResolvedPath } from 'react-router';

import { AUTHORIZATION_NAMESPACE } from '../../shared.js';
import type { StoredGrantIssueCode } from '../authorization-client.js';
import { useAuthorizationClient } from '../use-authorization-client.js';
import { grantProblemText } from './decision-reason.js';
import { useLocalizedText } from './localized-text.js';
import type { CheckContext } from './permission-check-context.js';
import { useLoad } from './permission-check-load.js';
import { untitledPages, unexposedResources } from './permission-check-model.js';
import { SettingsError, SettingsLoading } from './shared.js';
import { useAuthorizationSettings } from './use-authorization-settings.js';

const PROBLEM_TEXTS: Readonly<Record<StoredGrantIssueCode, string>> = {
  UNKNOWN_ACTION: 'unknownAction',
  INVALID_POLICY: 'invalidPolicy',
  INVALID_WRITE_GRANT: 'invalidWriteGrant',
};

/**
 * Whether the authorization configuration still holds together, for the person who maintains it: stored grants that
 * no longer apply, registered resources no tab of the role editor lists, and pages the editor can only name by their
 * path. Each comes with what it means and where to fix it.
 */
export function ConfigurationHealth({
  context,
}: {
  readonly context: CheckContext;
}): ReactElement {
  const { t } = useTranslation(AUTHORIZATION_NAMESPACE);
  const text = useLocalizedText();
  const authz = useAuthorizationClient();
  const app = useClientApplication();
  const settings = useAuthorizationSettings();
  const rolesPath = useResolvedPath('../roles').pathname;
  const health = useLoad(useCallback(() => authz.inspectHealth(), [authz]));
  const { catalog, workspace, tabs } = context;
  const owned = useMemo(() => {
    const keys = new Set(
      tabs.flatMap((tab) =>
        tab.resources.map((resource) => `${resource.type}:${resource.id}`),
      ),
    );
    return (resource: { readonly type: string; readonly id: string }) =>
      keys.has(`${resource.type}:${resource.id}`);
  }, [tabs]);
  const pages = useMemo(
    () => untitledPages(app.runtime.routes, settings.pageTitles),
    [app, settings],
  );
  const titleOf = useMemo(() => {
    const titles = new Map(
      catalog.sections
        .flatMap((section) => section.subsections)
        .flatMap((sub) => sub.resources)
        .map((resource) => [`${resource.type}:${resource.id}`, resource.title]),
    );
    return (resource: { readonly type: string; readonly id: string }) => {
      const title = titles.get(`${resource.type}:${resource.id}`);
      return title === undefined ? resource.id : text(title);
    };
  }, [catalog, text]);
  const hidden = useMemo(() => {
    const found = new Map(
      unexposedResources(catalog, workspace, owned).map((resource) => [
        `${resource.type}:${resource.id}`,
        { type: resource.type, id: resource.id },
      ]),
    );
    // A resource placed in no section is still listed under Other, unless no tab shows it at all.
    const shown = new Set(
      [...workspace.bindings.values()].map(
        (binding) => `${binding.resource.type}:${binding.resource.id}`,
      ),
    );
    for (const resource of health.data?.unplaced ?? [])
      if (!owned(resource) && !shown.has(`${resource.type}:${resource.id}`))
        found.set(`${resource.type}:${resource.id}`, resource);
    return [...found.values()];
  }, [catalog, workspace, owned, health.data]);

  if (health.error)
    return <SettingsError error={health.error} retry={health.retry} />;
  if (!health.data) return <SettingsLoading />;
  const grants = health.data.storedGrants;
  const total = grants.length + hidden.length + pages.length;
  return (
    <div className='flex flex-col gap-4' data-slot='permission-health'>
      <p
        role='status'
        className={
          total
            ? 'flex items-center gap-2 rounded-lg border border-amber-600/30 bg-amber-500/10 px-4 py-3 text-sm font-medium text-amber-700 dark:text-amber-400'
            : 'flex items-center gap-2 rounded-lg border border-emerald-600/30 bg-emerald-600/10 px-4 py-3 text-sm font-medium'
        }
      >
        {total ? (
          <TriangleAlertIcon aria-hidden className='size-4 shrink-0' />
        ) : (
          <CircleCheckIcon aria-hidden className='size-4 shrink-0' />
        )}
        {total
          ? t('settings.permissionCheck.health.issues', { count: total })
          : t('settings.permissionCheck.health.fine')}
      </p>
      <HealthSection
        slot='stored-grants'
        title={t('settings.permissionCheck.health.storedGrants')}
        hint={t('settings.permissionCheck.health.storedGrantsHint')}
        count={grants.length}
      >
        {grants.map((grant, index) => (
          <li
            key={`${grant.permissionSet}:${grant.resource?.type ?? ''}:${grant.resource?.id ?? grant.field ?? ''}:${grant.action ?? String(index)}`}
            className='flex flex-col gap-0.5 px-4 py-2.5'
          >
            <span className='flex flex-wrap items-baseline gap-x-1.5'>
              <Link
                className='font-medium underline underline-offset-4'
                to={{
                  pathname: `${rolesPath}/${encodeURIComponent(grant.permissionSet)}/edit`,
                }}
              >
                {grant.title === undefined
                  ? grant.permissionSet
                  : text(grant.title)}
              </Link>
              <span className='min-w-0 break-words'>
                {grant.resource
                  ? t('settings.permissionCheck.health.grants', {
                      object: titleOf(grant.resource),
                      action: grant.action ?? '',
                    })
                  : t('settings.permissionCheck.health.writeGrant', {
                      field: grant.field ?? '',
                    })}
              </span>
            </span>
            {grant.code && !malformedWriteGrant(grant) && (
              <span className='text-xs text-muted-foreground'>
                {t(
                  `settings.permissionCheck.health.problems.${PROBLEM_TEXTS[grant.code]}`,
                )}
              </span>
            )}
            {/* The sentence above says all there is to an operation that is gone; the others name a detail. */}
            {grant.code !== 'UNKNOWN_ACTION' && (
              <span className='text-xs break-words text-muted-foreground'>
                {grantProblemText(grant.problem, grant.reason, t)}
              </span>
            )}
            {grant.resource && (
              <code className='text-xs break-all text-muted-foreground'>
                {`${grant.resource.type}:${grant.resource.id}${grant.action ? `.${grant.action}` : ''}`}
              </code>
            )}
          </li>
        ))}
      </HealthSection>
      <HealthSection
        slot='hidden-resources'
        title={t('settings.permissionCheck.health.hidden')}
        hint={t('settings.permissionCheck.health.hiddenHint')}
        count={hidden.length}
      >
        {hidden.map((resource) => (
          <li
            key={`${resource.type}:${resource.id}`}
            className='flex flex-wrap items-baseline gap-x-2 px-4 py-2.5'
          >
            <span className='font-medium'>{titleOf(resource)}</span>
            <code className='text-xs text-muted-foreground'>
              {resource.type}:{resource.id}
            </code>
          </li>
        ))}
      </HealthSection>
      <HealthSection
        slot='untitled-pages'
        title={t('settings.permissionCheck.health.untitled')}
        hint={t('settings.permissionCheck.health.untitledHint')}
        count={pages.length}
      >
        {pages.map((page) => (
          <li
            key={page.page}
            className='flex flex-wrap items-baseline gap-x-2 px-4 py-2.5'
          >
            <span className='font-medium'>
              {t('settings.unnamedPage', { path: page.path })}
            </span>
            <code className='text-xs text-muted-foreground'>
              page:{page.page}
            </code>
          </li>
        ))}
      </HealthSection>
    </div>
  );
}

/** A write grant whose stored shape is broken names no field or relation, so only its own problem describes it. */
function malformedWriteGrant(grant: {
  readonly code?: StoredGrantIssueCode;
  readonly problem?: unknown;
}): boolean {
  return (
    grant.code === 'INVALID_WRITE_GRANT' &&
    typeof grant.problem === 'object' &&
    grant.problem !== null &&
    'code' in grant.problem &&
    grant.problem.code === 'INVALID_POLICY'
  );
}

function HealthSection({
  slot,
  title,
  hint,
  count,
  children,
}: {
  readonly slot: string;
  readonly title: string;
  readonly hint: string;
  readonly count: number;
  readonly children: ReactNode;
}): ReactElement {
  const { t } = useTranslation(AUTHORIZATION_NAMESPACE);
  return (
    <section
      data-slot={`permission-health-${slot}`}
      className='flex flex-col gap-2'
    >
      <div className='flex flex-wrap items-center gap-2'>
        <h3 className='text-sm font-medium'>{title}</h3>
        <span
          className={
            count
              ? 'rounded-4xl border border-amber-600/30 bg-amber-500/10 px-2 text-xs leading-5 text-amber-700 dark:text-amber-400'
              : 'rounded-4xl border px-2 text-xs leading-5 text-muted-foreground'
          }
        >
          {count}
        </span>
      </div>
      <p className='text-sm text-muted-foreground'>{hint}</p>
      {count ? (
        <ul className='divide-y rounded-lg border text-sm'>{children}</ul>
      ) : (
        <p className='rounded-lg border px-4 py-2.5 text-sm text-muted-foreground'>
          {t('settings.permissionCheck.health.none')}
        </p>
      )}
    </section>
  );
}
