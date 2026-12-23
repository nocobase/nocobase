import { randomUUID } from 'node:crypto';
import {
  authenticationToken,
  userAdministrationServiceToken,
  type AuthEnv,
  type UserAdministrationService,
} from '@nocobase/app-plugin-authentication';
import type { DatabaseConnection } from '@nocobase/db';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization';
import { i18nToken } from '@nocobase/app-server/i18n';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  ApiError,
  apiErrorHandler,
  apiErrorResponse,
  cliRoute,
  describeRoute,
  type DescribeRouteOptions,
} from '@nocobase/app-server/router';
import { actionAccess } from '@nocobase/authorization/core/access';
import { getRequestLocale, resolveRequestLocale } from '@nocobase/i18n/server';
import {
  Hono,
  type Context,
  type ErrorHandler,
  type MiddlewareHandler,
} from 'hono';
import { every } from 'hono/combine';
import { z } from 'zod';
import {
  ORGANIZATION_SETTINGS,
  OrganizationRuleError,
  type AssignmentDefaults,
  type OrganizationModel,
} from '../shared/index.js';
import {
  labelsFor,
  summariesFor,
  type OrganizationLabels,
  type OrganizationSummaries,
} from './locales.js';
import {
  membershipTextsFor,
  type MembershipTexts,
} from './membership-texts.js';
import type { DefaultOrganizationService } from './services/pipeline.js';
import {
  organizationServiceToken,
  type OrganizationJsonOperation,
  type OrganizationMutationContext,
  type OrganizationRouteOptions,
} from './tokens.js';

export * from './services/queries.js';
export * from './services/membership-changes.js';
export * from './routes/schemas.js';
export { listDepartmentsRoute } from './read-routes/list-departments.js';
export { listMembersRoute } from './read-routes/list-members.js';
export { listAllMembersRoute } from './read-routes/list-all-members.js';
export type { MembershipTexts } from './membership-texts.js';
export { searchRoute } from './read-routes/search.js';
export { listUserDepartmentsRoute } from './read-routes/user-departments.js';

export interface OrganizationRouteEnv {
  Variables: AuthEnv['Variables'] & AuthorizationEnv['Variables'];
}

export interface OrganizationRouteActor extends AssignmentDefaults {
  id: string;
  locale: OrganizationLabels;
  summaries: OrganizationSummaries;
  /** The membership change and warning sentences in the request's language. */
  texts: MembershipTexts;
}

export interface OrganizationRouteKit {
  router: Hono<OrganizationRouteEnv>;
  authorize(
    action: 'read' | 'manage' | 'apply',
  ): MiddlewareHandler<OrganizationRouteEnv>;
  describe(
    operation: string,
    action: 'read' | 'manage',
    spec: DescribeRouteOptions,
  ): MiddlewareHandler;
  params<T extends z.ZodRawShape>(shape: T): z.ZodObject<T>;
  body<T extends z.ZodRawShape>(
    operation: OrganizationJsonOperation,
    shape: T,
  ): z.ZodObject<T>;
  /** The operation's response object, with the fields extensions add to it (such as a version number). */
  response<T>(
    operation: OrganizationJsonOperation,
    schema: z.ZodType<T>,
  ): z.ZodType<T>;
  read<T>(
    context: Context,
    run: (
      model: OrganizationModel,
      connection: OrganizationMutationContext['connection'],
    ) => Promise<T>,
  ): Promise<T>;
  change<T>(
    context: Context<OrganizationRouteEnv>,
    run: (
      model: OrganizationModel,
      change: OrganizationMutationContext,
      actor: OrganizationRouteActor,
    ) => { data: T; summary: string } | Promise<{ data: T; summary: string }>,
    extension?: {
      operation: OrganizationJsonOperation;
      input: Record<string, unknown>;
    },
    /** `dryRun` validates and answers without saving, for a preview; registered response fields then see no change. */
    options?: { dryRun?: boolean },
  ): Promise<T>;
  preserveAssignmentHistory: boolean;
  /**
   * Whether the routes serve the live organization rather than a historical version or a plan draft. Only the live
   * routes may report anything read from the current account roster beyond the organization's own members.
   */
  live: boolean;
  /** The authentication plugin's user service on `connection`, so reads inside a change see its transaction. */
  users(connection: DatabaseConnection): UserAdministrationService;
}

export function serverBusinessDate(now: Date): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export const organizationErrorHandler: ErrorHandler = (error, context) =>
  apiErrorHandler(
    error instanceof OrganizationRuleError
      ? new ApiError({
          status:
            error.status === 404
              ? 'NOT_FOUND'
              : error.status === 409
                ? 'ALREADY_EXISTS'
                : 'INVALID_ARGUMENT',
          domain: 'organization',
          reason: error.reason,
          message: error.message,
        })
      : error,
    context,
  );

export function createOrganizationRouteKit(
  { container }: AppPluginApplication,
  options: OrganizationRouteOptions = {
    settings: ORGANIZATION_SETTINGS,
    storage: 'live',
  },
): OrganizationRouteKit {
  const service = container.resolve(
    organizationServiceToken,
  ) as DefaultOrganizationService;
  const i18n = container.has(i18nToken)
    ? container.resolve(i18nToken)
    : undefined;
  const auth = container.resolve(authenticationToken);
  const authz = container.resolve(authorizationToken);
  const users = container.resolve(userAdministrationServiceToken);
  return {
    router: new Hono<OrganizationRouteEnv>().onError(organizationErrorHandler),
    preserveAssignmentHistory: options.preserveAssignmentHistory ?? false,
    live: options.storage === 'live' && !options.plan && !options.version,
    users: (connection) => users.withConnection(connection),
    authorize(action) {
      const check = actionAccess(options.settings, action);
      const requirePermission: MiddlewareHandler<OrganizationRouteEnv> = async (
        context,
        next,
      ) => {
        await context.get('authz').require(check);
        await next();
      };
      return every(
        auth.required(options.version ? { scopedKeys: true } : undefined),
        authz.middleware(),
        requirePermission,
      );
    },
    describe(operation, action, spec) {
      const name = options.plan
        ? operation.replace(/^[A-Z][a-z]+/, '$&Plan')
        : options.version
          ? operation.replace(/^[A-Z][a-z]+/, '$&Version')
          : operation;
      return describeRoute({
        ...spec,
        responses: {
          ...spec.responses,
          ...(action === 'manage' && {
            409: apiErrorResponse(
              409,
              'The organization is busy, or the requested change conflicts with another department.',
            ),
          }),
          ...(options.version && {
            404: apiErrorResponse(
              404,
              'The organization version or record was not found.',
            ),
          }),
          ...(options.plan && {
            404: apiErrorResponse(
              404,
              'The plan or the requested organization record was not found.',
            ),
            ...(action === 'manage' && {
              400: apiErrorResponse(
                400,
                'The plan does not allow edits, or the organization change is invalid.',
              ),
            }),
          }),
        },
        tags: ['Organization'],
        ...(options.version && {
          security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }],
        }),
        operationId: `organization${name}`,
        description:
          `Requires \`resource:${options.settings}\` \`${action}\`. ${spec.description ?? ''}`.trim(),
        ...cliRoute({ action: `${options.settings}/${action}` }),
      });
    },
    params(shape) {
      return z.object({
        ...shape,
        ...(options.plan
          ? { planId: z.uuid().meta({ description: 'Plan ID.' }) }
          : {}),
        ...(options.version && {
          version: z
            .string()
            .regex(/^[1-9]\d{0,9}$/)
            .refine((input) => Number(input) <= 2147483647)
            .meta({ description: 'Sequential organization version number.' }),
        }),
      });
    },
    body(operation, shape) {
      return service.apiSchema(operation, shape);
    },
    response(operation, schema) {
      return service.apiResponseSchema(operation, schema);
    },
    async read(context, run) {
      return service.read(
        run,
        await service.storageFor(context, options.storage),
      );
    },
    async change(context, run, extension, changeOptions) {
      const storage = await service.storageFor(context, options.storage);
      const actorId = context.get('auth')?.user.id;
      if (!actorId)
        throw new ApiError({
          status: 'UNAUTHENTICATED',
          domain: 'organization',
          reason: 'SIGN_IN_REQUIRED',
          message: 'Sign in to change the organization.',
        });
      const locale =
        getRequestLocale(context) ??
        (i18n && (await resolveRequestLocale(i18n, context)));
      const operation = { actorId, locale, summary: '' };
      let fields: Record<string, unknown> = {};
      const result = await service.mutate(
        operation,
        async (model, change) => {
          const actor = {
            id: actorId,
            locale: labelsFor(locale),
            summaries: summariesFor(locale),
            texts: membershipTextsFor(locale),
            today: serverBusinessDate(change.now),
            createdAt: change.now.toISOString(),
            newId: randomUUID,
          };
          const { data, summary } = await run(model, change, actor);
          operation.summary = summary;
          if (extension) {
            await service.applyApiFields(
              extension.operation,
              extension.input,
              model,
              {
                ...change,
                actorId,
                params: context.req.param(),
                result: data,
              },
            );
          }
          return data;
        },
        {
          storage,
          dryRun: changeOptions?.dryRun ?? false,
          finalize: extension
            ? async (change, changed) => {
                fields = await service.resolveApiResponse(extension.operation, {
                  ...change,
                  changed,
                  storage: options.storage,
                });
              }
            : undefined,
        },
      );
      return Object.keys(fields).length
        ? ({ ...(result.result as object), ...fields } as typeof result.result)
        : result.result;
    },
  };
}
