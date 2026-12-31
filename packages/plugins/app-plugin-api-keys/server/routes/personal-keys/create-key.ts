import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import type { AppApiRouteContribution } from '@nocobase/app-server/router';
import {
  auditOperationName,
  scopedApiKeysToken,
  CreateApiKeyInput,
  CreatedApiKeySchema,
  handleApiKeysRouteError,
  keyManagementSecurity,
  personalKeyGuards,
  identity,
  mayCreate,
  tags,
  personalKeyAccess,
  userId,
} from '@nocobase/app-plugin-api-keys/server/route-kit';
import { auditRecordKey, describeAudit } from '@nocobase/audit';
import { authenticationToken } from '@nocobase/app-plugin-authentication/server';
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';

const apiKeysCreateKey: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const router = new Hono();
    if (!container.has(authenticationToken)) return router;
    const keys = container.resolve(scopedApiKeysToken);
    return router.onError(handleApiKeysRouteError).post(
      '/apiKeys',
      personalKeyGuards(container),
      describeAudit({
        operationName: auditOperationName('createPersonalKey'),
        resource: 'apikey',
        target: () => ({ collection: 'apikey' }),
        captureBody: false,
        resolveTargets: ({ response }) => ({
          collection: 'apikey',
          key: auditRecordKey(response, 'data', 'key', 'id'),
        }),
      }),
      mayCreate(keys),
      describeRoute({
        security: keyManagementSecurity,
        tags,
        summary: 'Create an API key',
        operationId: 'apiKeysCreateKey',
        ...cliRoute({
          identities: ['person'],
          command: 'api-key create',
          examples: [
            'api-key create --name ci --expires-in-days 90',
            'api-key create --file key.json',
          ],
          bodyFile: 'file',
        }),
        description: `${personalKeyAccess} The secret is in this response only. \`permissions: null\` (or the deprecated \`scope: null\`) makes a key that acts as the caller in full.`,
        responses: {
          201: dataResponse(CreatedApiKeySchema, 'The created key.'),
          ...apiErrorResponses,
          403: apiErrorResponse(
            403,
            'The caller may not create keys of their own (`API_KEY_CREATION_FORBIDDEN`), does not hold a permission they give the key (`KEY_SCOPE_EXCEEDS_YOURS`), or asked for a key that acts as them in full while such keys are off (`SAME_AS_ME_DISABLED`).',
          ),
          400: apiErrorResponse(
            400,
            'The expiry or the permissions are not allowed (`EXPIRY_REQUIRED`, `INVALID_EXPIRY`, `INVALID_SCOPE`, `EMPTY_SCOPE`, `UNKNOWN_PERMISSION`, `KEY_ACTION_HUMAN_ONLY`, `UNKNOWN_SCOPE_GROUP`, `SCOPE_LEVEL_NOT_OFFERED`, `SCOPE_OBJECTS_NOT_OFFERED`, `UNKNOWN_SCOPE_OBJECT`).',
          ),
        },
      }),
      apiValidator('json', CreateApiKeyInput),
      async (context) => {
        context.header('Cache-Control', 'no-store');
        const data = await keys.create(
          userId(context),
          context.req.valid('json'),
          await identity(context, keys),
        );
        return context.json({ data }, 201);
      },
    );
  });

export default apiKeysCreateKey;
