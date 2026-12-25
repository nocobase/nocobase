import {
  type ManagementContext,
  canManageDemo,
  requireDemoRead,
} from '../management.js';
import { actionAccess } from '@nocobase/authorization/core/access';
import { type AuthorizationEnv } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ApiError, apiErrorResponse } from '@nocobase/app-server/router';
import { type Context } from 'hono';
import { z } from 'zod';
import { DEMO_MODE_ERROR_DOMAIN } from '../errors.js';
import { demoConfigurationToken } from '../tokens.js';
import type { DemoDataStatus } from '../../shared/data.js';
import type { MiddlewareHandler } from 'hono';
/** The settings item whose grants open the demo data: `read` for its status, `manage` to import, clear and reset. */
export const DEMO_DATA_SETTINGS = 'demoMode.data';

/** Reusable tags for this plugin's API routes. */
export const tags: string[] = ['Demo mode'];

const Account = z.object({
  username: z.string(),
  name: z.string(),
  role: z.string(),
  password: z.string(),
});

/** Reusable DemoDataStatusSchema for this plugin's API routes. */
export const DemoDataStatusSchema: z.ZodType<DemoDataStatus> = z
  .object({
    canManage: z.boolean().optional(),
    canResetWithPassphrase: z.boolean().optional(),
    available: z.boolean().meta({
      description: 'Whether the application provides demo data at all.',
    }),
    datasetId: z.string().nullable(),
    languages: z.array(z.string()),
    present: z.boolean().meta({
      description: 'Whether the demo data is imported and complete.',
    }),
    state: z.enum(['importing', 'ready', 'clearing', 'failed']).nullable(),
    language: z.string().nullable(),
    createdAt: z.string().nullable(),
    finishedAt: z.string().nullable(),
    records: z.number(),
    counts: z.record(z.string(), z.number()),
    accounts: z.array(Account),
    accountsByLanguage: z.record(z.string(), z.array(Account)),
    operation: z.enum(['import', 'clear', 'reset']).nullable().meta({
      description:
        'What the import or clear under way was started as; a reset clears, then generates again.',
    }),
    importing: z.object({ percent: z.number() }).nullable(),
    failure: z
      .object({ code: z.string().optional(), message: z.string() })
      .nullable(),
    enabled: z.boolean(),
    model: z.object({ enabled: z.boolean(), service: z.string().nullable() }),
  })
  .meta({ ref: 'DemoModeDataStatus' });

/** Reusable LanguageInput for this plugin's API routes. */
export const LanguageInput: z.ZodObject<{
  language: z.ZodOptional<z.ZodString>;
}> = z
  .object({
    language: z.string().max(16).optional().meta({
      description:
        'The language to import the demo in; the dataset’s first language when absent.',
    }),
  })
  .meta({ ref: 'DemoModeDataLanguage' });

/** Reusable description for this plugin's API routes. */
export const description = (text: string): string =>
  `${text} Requires the \`resource:${DEMO_DATA_SETTINGS}\` grant (\`read\` for the status, \`manage\` otherwise). Browser writes require password sign-in (DEMO_PASSWORD_REQUIRED).`;

/** Reusable busy for this plugin's API routes. */
export const busy: ReturnType<typeof apiErrorResponse> = apiErrorResponse(
  400,
  'An import or clear is under way (`DEMO_DATA_BUSY`), or the dataset cannot be written (its reason in `error.reason`). Application-wide cleanup requires demo mode (`DEMO_MODE_REQUIRED`).',
);
/** Require demo data permission before accessing data or the request body. */
export const requireDataAccess =
  (
    container: AppPluginApplication['container'],
    action: 'read' | 'manage',
  ): MiddlewareHandler<AuthorizationEnv> =>
  async (context: Context<AuthorizationEnv>, next: () => Promise<void>) => {
    container.resolve(demoConfigurationToken).requireEnabled();
    await requireDemoRead(context, DEMO_DATA_SETTINGS, action);
    const allowed = await context
      .get('authz')
      .can(actionAccess(DEMO_DATA_SETTINGS, action));
    if (!allowed)
      throw new ApiError({
        status: 'PERMISSION_DENIED',
        reason: 'DEMO_DATA_ACCESS_REQUIRED',
        domain: DEMO_MODE_ERROR_DOMAIN,
        message: 'Demo data access is required.',
      });
    await next();
  };

/** ID of the principal operating on demo data. */
export const actor = (context: {
  readonly var: AuthorizationEnv['Variables'];
}): string => String(context.var.authz.identity.principal.id);

/** Reusable demoDataToken for this plugin's API routes. */
export { demoDataToken } from '../tokens.js';

/** Reusable demoWriteGuardToken for this plugin's API routes. */
export { demoWriteGuardToken } from '../guard.js';

/** Never disclose the dataset's passwords to visitors sharing an administrator account. */
export async function dataView(
  context: ManagementContext,
  status: DemoDataStatus,
): Promise<DemoDataStatus> {
  const canManage = await canManageDemo(context, DEMO_DATA_SETTINGS);
  if (canManage) return { ...status, canManage };
  const redact = (accounts: DemoDataStatus['accounts']) =>
    accounts.map((account) => ({ ...account, password: '' }));
  return {
    ...status,
    canManage,
    accounts: redact(status.accounts),
    accountsByLanguage: Object.fromEntries(
      Object.entries(status.accountsByLanguage).map(([language, accounts]) => [
        language,
        redact(accounts),
      ]),
    ),
  };
}

export {
  hasResetPassphrase,
  verifyResetPassphrase,
} from '../reset-passphrase.js';
export const PassphraseInput: z.ZodObject<{ password: z.ZodString }> = z
  .object({
    password: z.string().min(1).meta({ format: 'password', writeOnly: true }),
  })
  .strict();
