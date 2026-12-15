import {
  beforeUserRemovalToken,
  userAdministrationServiceToken,
  type AdministratedUser,
  type UserRemovalHook,
} from '@nocobase/app-plugin-authentication/server';
import {
  authorizationToken,
  type AppAuthorization,
} from '@nocobase/app-plugin-authorization';
import { setPrimaryDepartmentToken } from '@nocobase/app-plugin-users/server/tokens';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { databaseManagerToken, type DatabaseConnection } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import {
  endUserAssignments,
  ORGANIZATION_NAMESPACE,
} from '../../shared/index.js';
import { summariesFor } from '../locales.js';
import { serverBusinessDate } from '../route-kit.js';
import { businessDepartmentsToken } from '../business.js';
import { createBusinessDepartments } from '../services/business-departments.js';
import { registerDepartmentScopes } from '../services/data-scope.js';
import {
  registerDepartmentSubject,
  refreshDepartmentGrants,
} from '../services/department-subject.js';
import { DefaultOrganizationService } from '../services/pipeline.js';
import { createOrganizationQueries } from '../services/query-service.js';
import {
  organizationQueryServiceToken,
  organizationServiceToken,
} from '../tokens.js';

/**
 * Departments and members as one settings resource. Each page opens with its own page access; `read` shows the data
 * and `manage` changes it. Grants of the former `organization` settings item keep their meaning through the alias.
 */
export function registerOrganizationAccess(authz: AppAuthorization): void {
  // The role page translates these on the client, from `permissions` in the client locales.
  const text = (key: string) => ({
    ns: ORGANIZATION_NAMESPACE,
    key: `permissions.${key}`,
  });
  authz.resources.define({
    // A literal, so `nocobase authorization check` can read it; `ORGANIZATION_SETTINGS` in shared/access.ts.
    id: 'organization',
    surface: 'settings',
    title: text('organization'),
    usedOn: [
      'settings.organization.departments',
      'settings.organization.members',
    ],
    legacyAliases: [{ type: 'settings', id: 'organization' }],
    actions: {
      read: { title: text('actions.read') },
      manage: {
        title: text('actions.manage'),
        risk: 'high',
      },
    },
  });
}

/**
 * Ends every active assignment of a deleted person and clears the departments they headed, inside the account
 * removal transaction, so a failure later in the removal rolls the organization back too.
 */
export async function removeUserFromOrganization(
  organization: DefaultOrganizationService,
  {
    connection,
    user,
    actorId,
    locale,
  }: {
    connection: DatabaseConnection;
    user: Pick<AdministratedUser, 'id' | 'name' | 'kind'>;
    actorId: string;
    locale?: string;
  },
): Promise<void> {
  if (user.kind !== 'person') return;
  await organization.mutateDuringUserRemoval(
    connection,
    { actorId, locale, summary: summariesFor(locale).removeUser(user.name) },
    (model, { now }) =>
      endUserAssignments(model, user.id, serverBusinessDate(now)),
  );
}

export class OrganizationProvider extends ServiceProvider<AppPluginApplication> {
  readonly name: string = ORGANIZATION_NAMESPACE;
  private unregisterDepartment?: () => void;
  private unregisterRemoval?: () => void;
  override shutdown(): Promise<void> {
    this.unregisterDepartment?.();
    this.unregisterRemoval?.();
    return Promise.resolve();
  }

  override register(): void {
    this.app.container.singleton(
      organizationServiceToken,
      (container) =>
        new DefaultOrganizationService(
          container.resolve(databaseManagerToken).connection(),
        ),
    );
    this.app.container.singleton(businessDepartmentsToken, (container) => {
      const service = container.resolve(
        organizationServiceToken,
      ) as DefaultOrganizationService;
      return createBusinessDepartments(service.snapshots);
    });
    this.app.container.singleton(organizationQueryServiceToken, (container) => {
      const service = container.resolve(
        organizationServiceToken,
      ) as DefaultOrganizationService;
      return createOrganizationQueries(
        service.snapshots,
        container.resolve(userAdministrationServiceToken),
      );
    });
  }

  override start(): Promise<void> {
    const service = this.app.container.resolve(
      organizationServiceToken,
    ) as DefaultOrganizationService;
    service.snapshots.start();
    return Promise.resolve();
  }

  override boot(): Promise<void> {
    const authz = this.app.container.resolve(authorizationToken);
    const service = this.app.container.resolve(
      organizationServiceToken,
    ) as DefaultOrganizationService;
    registerDepartmentScopes(authz, service.snapshots.scopes);
    this.unregisterDepartment = registerDepartmentSubject(
      authz,
      this.app.container.resolve(organizationQueryServiceToken),
      service.snapshots,
    );
    const setPrimaryDepartment = this.app.container.has(
      setPrimaryDepartmentToken,
    )
      ? this.app.container.resolve(setPrimaryDepartmentToken)
      : undefined;
    service.registerCommitHook((commit) =>
      refreshDepartmentGrants(authz, commit, setPrimaryDepartment),
    );
    registerOrganizationAccess(authz);
    if (this.app.container.has(beforeUserRemovalToken)) {
      const hooks = this.app.container.resolve(beforeUserRemovalToken);
      const hook: UserRemovalHook = (removal) =>
        removeUserFromOrganization(service, removal);
      hooks.add(hook);
      this.unregisterRemoval = () => hooks.delete(hook);
    }
    return Promise.resolve();
  }
}
