/**
 * The condition types and requests the people picker uses for a step of an approval. The Users plugin's picker reads
 * people and roles from user management; whoever only configures approvals may not, so here it reads them from the
 * approval plugin. The applicant is a condition of approvals, which the Users plugin does not know either.
 */
import {
  apiClientToken,
  ClientApplicationContext,
  useApiClient,
  useClientApplication,
  type ClientApplication,
} from '@nocobase/app-client';
import {
  roleScopeType,
  UserScopeChoiceField,
  USERS_NAMESPACE,
  userScopeTypesToken,
  UserScopeTypeRegistry,
  useUserScopeTypeRegistry,
  type RoleParams,
  type UserScopeParamsEditorProps,
  type UserScopeTypeDefinition,
} from '@nocobase/app-plugin-users/client';
import { useTranslation } from '@nocobase/i18n/client';
import type { ServiceResolver, ServiceToken } from '@nocobase/service-provider';
import { useQuery } from '@tanstack/react-query';
import { useMemo, type ReactElement, type ReactNode } from 'react';

import { useManagementApi } from '../hooks/use-management-api.js';
import { useApprovalFlowsTranslation } from '../lib/i18n.js';
import { ROLES_KEY } from '../lib/management-api.js';
import { PACKAGE_NAME } from '../../shared/names.js';
import { previewingEnvironment } from './environment-api.js';

/** The role scope of the application's permission sets, the roles approvals list. */
const APP_ROLE_SCOPE = 'app';
function ApprovalRoleEditor({
  value,
  onChange,
  disabled,
  error,
  errorId,
  label,
}: UserScopeParamsEditorProps<RoleParams>): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const { t: tGlobal } = useTranslation();
  const api = useManagementApi();
  const roles = useQuery({ queryKey: ROLES_KEY, queryFn: () => api.roles() });
  // Undefined until the roles arrive, so a saved role shows as it is rather than as deleted.
  const choices = useMemo(
    () =>
      roles.data?.map(({ key, title }) => ({
        value: key,
        label: !title
          ? key
          : typeof title === 'string'
            ? title
            : tGlobal(title.key, { ns: title.ns, defaultValue: key }),
      })),
    [roles.data, tGlobal],
  );
  const otherScope = value.scope !== APP_ROLE_SCOPE;
  return (
    <div className='flex min-w-0 flex-1 flex-col gap-1.5'>
      <UserScopeChoiceField
        options={otherScope ? undefined : choices}
        value={value.roles}
        multiple={
          value.multiple === true ||
          (value.multiple === undefined && value.roles.length > 1)
        }
        disabled={disabled || otherScope}
        searchLabel={t('userScopes.searchRolesFor', { label })}
        placeholder={t('userScopes.searchRoles')}
        emptyText={t('userScopes.noRolesFound')}
        multipleLabel={t('userScopes.multipleRoles')}
        missingLabel={(role) => t('userScopes.missingRole', { role })}
        error={error}
        errorId={errorId}
        onChange={(next, multiple) =>
          onChange({
            scope: value.scope,
            roles: next,
            ...(multiple ? { multiple: true } : {}),
          })
        }
      />
      {!roles.data && roles.isError ? (
        <p role='alert' className='text-sm text-destructive'>
          {t('userScopes.loadRolesFailed')}
        </p>
      ) : null}
      {otherScope ? (
        <p className='text-sm text-destructive'>
          {t('userScopes.missingRoleScope', { scope: value.scope })}
        </p>
      ) : null}
    </div>
  );
}

const approvalRoleType = {
  ...roleScopeType,
  defaultParams: () => ({ scope: APP_ROLE_SCOPE, roles: [] }),
  Editor: ApprovalRoleEditor,
} as unknown as UserScopeTypeDefinition;

function ApplicantNote(): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  return (
    <p className='text-xs text-muted-foreground'>
      {t('admin.environmentPeople.applicantNote')}
    </p>
  );
}

const applicantType: UserScopeTypeDefinition = {
  key: 'applicant',
  title: 'Applicant',
  titleI18nKey: 'admin.flowView.people.applicant',
  titleI18nNs: PACKAGE_NAME,
  order: -30,
  explicitOnly: true,
  requires: { subject: true },
  defaultParams: () => ({}),
  Editor: ApplicantNote,
};

/** The application's condition types as a step of an approval offers them, those of other plugins included. */
class ApprovalScopeTypes extends UserScopeTypeRegistry {
  private source: readonly UserScopeTypeDefinition[] | undefined;
  private types: readonly UserScopeTypeDefinition[] = [];

  public constructor(private readonly base: UserScopeTypeRegistry) {
    super();
  }

  public override add<TParams>(
    definition: UserScopeTypeDefinition<TParams>,
  ): () => void {
    return this.base.add(definition);
  }

  public override get(key: string): UserScopeTypeDefinition | undefined {
    return this.list().find((type) => type.key === key);
  }

  public override list(): readonly UserScopeTypeDefinition[] {
    const source = this.base.list();
    if (source !== this.source) {
      this.source = source;
      this.types = [
        ...(this.base.get(applicantType.key) ? [] : [applicantType]),
        ...source.map((type) =>
          type.key === roleScopeType.key ? approvalRoleType : type,
        ),
      ];
    }
    return this.types;
  }

  public override subscribe(listener: () => void): () => void {
    return this.base.subscribe(listener);
  }
}

/** Renders its children with the condition types and the API client a step's people picker needs. */
export function EnvironmentScopes({
  children,
}: {
  readonly children: ReactNode;
}): ReactElement {
  const app = useClientApplication();
  const base = useUserScopeTypeRegistry();
  const api = useApiClient();
  const scoped = useMemo(() => {
    const services = new Map<ServiceToken<unknown>, unknown>([
      [userScopeTypesToken, new ApprovalScopeTypes(base)],
      [apiClientToken, previewingEnvironment(api)],
    ]);
    const resolver: ServiceResolver = {
      has: (token) => services.has(token) || app.services.has(token),
      resolve: <T,>(token: ServiceToken<T>): T =>
        services.has(token)
          ? (services.get(token) as T)
          : app.services.resolve(token),
      resolveIfCreated: <T,>(token: ServiceToken<T>): T | undefined =>
        services.has(token)
          ? (services.get(token) as T)
          : app.services.resolveIfCreated(token),
    };
    return Object.create(app, {
      services: { value: resolver },
    }) as ClientApplication;
  }, [app, api, base]);
  return (
    <ClientApplicationContext.Provider value={scoped}>
      {children}
    </ClientApplicationContext.Provider>
  );
}
