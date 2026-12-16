import { authorizationToken } from '@nocobase/app-plugin-authorization';
import {
  defineServerPlugin,
  type AppPluginApplication,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import { ApiError } from '@nocobase/app-server/router';
import { databaseManagerToken, type DatabaseConnection } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import { z } from 'zod';
import {
  organizationServiceToken,
  type OrganizationCommit,
  type OrganizationStorage,
} from '../../server/index.js';
import type { Department, OrganizationModel } from '../../shared/index.js';

interface Marker {
  id: string;
  label: string;
  departmentId: string | null;
  positionId: string | null;
}

export const planId = 'ddf0453a-1c84-4dd1-8db3-ab698ed07cdc';
export const commits: OrganizationCommit[] = [];
const table = 'organizationFixtureMarkers';

class OrganizationFixture extends ServiceProvider<AppPluginApplication> {
  readonly name = 'organization-fixture';
  private draft: OrganizationModel = {
    departments: [],
    positions: [],
    assignments: [],
    markers: [],
  };

  override boot(): Promise<void> {
    const service = this.app.container.resolve(organizationServiceToken);
    const connection = this.app.container
      .resolve(databaseManagerToken)
      .connection();
    this.app.container.resolve(authorizationToken).resources.define({
      id: 'organization.plans',
      surface: 'settings',
      title: 'Organization plans',
      actions: { read: { title: 'Read' }, manage: { title: 'Manage' } },
    });
    service.registerCollection<Marker>({
      name: 'markers',
      id: (record) => record.id,
      fields: ['label', 'departmentId', 'positionId'],
      references: ({ departmentId, positionId }) => ({
        departmentIds: departmentId ? [departmentId] : [],
        positionIds: positionId ? [positionId] : [],
      }),
      async load(session) {
        return session.repository<Marker>(table).findMany();
      },
      async write(session, changes) {
        const repository = session.repository<Marker>(table);
        for (const change of changes) {
          if (change.op === 'create')
            await repository.createOne({ values: change.record });
          if (change.op === 'remove')
            await repository.deleteOne({ filter: { id: change.id } });
          if (change.op === 'update')
            await repository.updateOne({
              filter: { id: change.id },
              values: { label: String(change.to) },
            });
        }
      },
    });
    service.registerValidator((model) =>
      (model.markers as Marker[]).flatMap((row) =>
        row.label === 'Invalid'
          ? [
              {
                category: 'fixture',
                key: row.id,
                message: 'Invalid marker.',
                severity: 'error' as const,
              },
            ]
          : [],
      ),
    );
    service.registerValidator((_model, { removed, before }) => {
      const protectedDepartments = new Set(
        (before.markers as Marker[])
          .filter(({ label }) => label === 'Keep history')
          .map(({ departmentId }) => departmentId),
      );
      const formerPositions = new Set(
        before.assignments.map(({ positionId }) => positionId),
      );
      return removed.departments.flatMap(({ id }) =>
        protectedDepartments.has(id) &&
        removed.positions.some(
          (position) =>
            position.departmentId === id && formerPositions.has(position.id),
        )
          ? [
              {
                category: 'fixture',
                key: id,
                reason: 'DEPARTMENT_HAS_HISTORY',
                message: 'The department has assignment history.',
                severity: 'error' as const,
              },
            ]
          : [],
      );
    });
    service.registerCommitHook(async (commit) => {
      if (
        commit.after.departments.some(({ name }) => name === 'Reject in hook')
      ) {
        throw new ApiError({
          status: 'INVALID_ARGUMENT',
          domain: 'organization',
          reason: 'FIXTURE_REJECTED',
          message: 'Fixture hook rejected the change.',
        });
      }
      await commit.connection.repository(table).count();
      commit.connection.afterCommit(() => {
        commits.push(commit);
      });
    });
    const load = (): Promise<OrganizationModel> =>
      Promise.resolve(structuredClone(this.draft));
    const storage: OrganizationStorage = {
      read: (run) => run({ connection, load }),
      transaction: (run) =>
        connection.transaction((session: DatabaseConnection) =>
          run({
            connection: session,
            load,
            save: (model) => {
              session.afterCommit(() => {
                this.draft = model;
              });
              return Promise.resolve();
            },
          }),
        ),
    };
    service.registerStorage({
      name: 'fixture-draft',
      select: (context) =>
        context.req.param('planId') === planId ? storage : undefined,
    });
    service.registerApiFields({
      operation: 'CreateDepartment',
      fields: {
        label: z
          .string()
          .max(100)
          .optional()
          .meta({ description: 'A fixture marker.' }),
      },
      apply({ label }, model, { result }) {
        if (label !== undefined) {
          const departmentId = (result as Department).id;
          model.markers?.push({
            id: departmentId,
            label,
            departmentId,
            positionId: null,
          });
        }
      },
    });
    service.registerApiFields({
      operation: 'RenameDepartment',
      response: {
        changed: z.boolean().meta({
          description:
            'A fixture response marker: whether the write changed the organization.',
        }),
        storage: z
          .string()
          .meta({ description: 'The storage the route wrote.' }),
      },
      respond: ({ changed, storage }) => ({ changed, storage }),
    });
    service.registerRoutes('/plans/:planId', ({ createRoutes }) =>
      createRoutes({
        plan: true,
        storage: 'fixture-draft',
        settings: 'organization.plans',
      }),
    );
    return Promise.resolve();
  }
}

export const extension: AppServerPlugin = defineServerPlugin({
  baseDir: import.meta.dirname,
  packageName: '@nocobase-test/organization-fixture',
  serviceProviders: [OrganizationFixture],
  database: { migrations: './migrations' },
});
