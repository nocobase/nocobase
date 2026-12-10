import { randomUUID } from 'node:crypto';
import {
  authenticationToken,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication';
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
import type { DefaultOrganizationService } from './services/pipeline.js';
import {
  organizationServiceToken,
  type OrganizationJsonOperation,
  type OrganizationMutationContext,
  type OrganizationRouteOptions,
} from './tokens.js';

export * from './services/queries.js';
export * from './routes/schemas.js';

export interface OrganizationRouteEnv {
  Variables: AuthEnv['Variables'] & AuthorizationEnv['Variables'];
}

export interface OrganizationRouteActor extends AssignmentDefaults {
  id: string;
  locale: OrganizationLabels;
  summaries: OrganizationSummaries;
}

export interface OrganizationRouteKit {
  router: Hono<OrganizationRouteEnv>;
  authorize(action: 'read' | 'manage'): MiddlewareHandler<OrganizationRouteEnv>;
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
  ): Promise<T>;
  preserveAssignmentHistory: boolean;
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
  return {
    router: new Hono<OrganizationRouteEnv>().onError(organizationErrorHandler),
    preserveAssignmentHistory: options.preserveAssignmentHistory ?? false,
    authorize(action) {
      const requirePermission: MiddlewareHandler<OrganizationRouteEnv> = async (
        context,
        next,
      ) => {
        await context.get('authz').require({
          resource: { type: 'settings', id: options.settings },
          action,
        });
        await next();
      };
      return every(auth.required(), authz.middleware(), requirePermission);
    },
    describe(operation, action, spec) {
      const name = options.plan
        ? operation.replace(/^[A-Z][a-z]+/, '$&Plan')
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
        operationId: `organization${name}`,
        description:
          `Requires \`settings:${options.settings}\` \`${action}\`. ${spec.description ?? ''}`.trim(),
        ...cliRoute({ action: `settings:${options.settings}/${action}` }),
      });
    },
    params(shape) {
      return z.object({
        ...shape,
        ...(options.plan
          ? { planId: z.uuid().meta({ description: 'Plan ID.' }) }
          : {}),
      });
    },
    body(operation, shape) {
      return service.apiSchema(operation, shape);
    },
    async read(context, run) {
      return service.read(
        run,
        await service.storageFor(context, options.storage),
      );
    },
    async change(context, run, extension) {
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
      const operation = { actorId, summary: '' };
      const result = await service.mutate(
        operation,
        async (model, change) => {
          const actor = {
            id: actorId,
            locale: labelsFor(locale),
            summaries: summariesFor(locale),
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
        { storage },
      );
      return result.result;
    },
  };
}
