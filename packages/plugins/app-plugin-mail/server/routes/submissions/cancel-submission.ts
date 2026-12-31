import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiValidator,
  dataResponse,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { z } from 'zod';
import { Hono } from 'hono';
import {
  mailServiceToken,
  MAIL_ACCESS,
  SubmissionParams,
  MailSubmissionLogSchema,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailCancelSubmission: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.send;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).post(
      '/mail/submissions/:submissionId/cancel',
      authentication.required({ scopedKeys: true }),
      authorization.middleware(),
      requireMailAccess(access),
      mailJsonBodyLimit,
      describeMailRoute(
        access,
        'mailCancelSubmission',
        'Cancel a scheduled or pending submission',
        { '200': dataResponse(MailSubmissionLogSchema) },
        {
          errors: {
            400: 'The submission is no longer pending or failed (`MAIL_SUBMISSION_STATE_INVALID`), or its account is being removed (`MAIL_ACCOUNT_REMOVING`).',
            404: true,
          },
        },
      ),
      apiValidator('param', SubmissionParams),
      apiValidator(
        'query',
        z.object({
          scope: z
            .literal('draft')
            .optional()
            .describe(
              'Cancel all pending deliveries of the source draft and return an accepted, uncertain or in-progress delivery if present.',
            ),
        }),
      ),
      async (context) =>
        context.json({
          data: await mail.cancelSubmission(
            operationContext(context),
            context.req.valid('param').submissionId,
            context.req.valid('query').scope,
          ),
        }),
    );
  });

export default mailCancelSubmission;
