import { requireSignInSession } from '@nocobase/app-plugin-api-keys/server';
import { authenticationToken } from '@nocobase/app-plugin-authentication';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiValidator,
  dataResponse,
  defineApiRoutes,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  mailServiceToken,
  MAIL_ACCESS,
  AdminSubmissionParams,
  MailManagedSubmissionSchema,
  describeMailRoute,
  requireMailAccess,
  operationContext,
  handleMailApiError,
  mailJsonBodyLimit,
} from '@nocobase/app-plugin-mail/server/route-kit';

const mailCancelAdminSubmission: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const authentication = container.resolve(authenticationToken);
    const authorization = container.resolve(authorizationToken);
    const access = MAIL_ACCESS.settingsManage;
    const mail = container.resolve(mailServiceToken);

    return new Hono().onError(handleMailApiError).post(
      '/mail/settings/submissions/:submissionId/cancel',
      authentication.required(),
      requireSignInSession(),
      authorization.middleware(),
      requireMailAccess(access),
      mailJsonBodyLimit,
      describeMailRoute(
        access,
        'mailCancelAdminSubmission',
        "Cancel any member's pending or failed submission",
        { '200': dataResponse(MailManagedSubmissionSchema) },
        {
          errors: {
            400: 'The submission cannot be cancelled in its current state (`MAIL_SUBMISSION_STATE_INVALID`).',
            404: true,
          },
        },
      ),
      apiValidator('param', AdminSubmissionParams),
      async (context) =>
        context.json({
          data: await mail.cancelManagedSubmission(
            operationContext(context),
            context.req.valid('param').submissionId,
          ),
        }),
    );
  });

export default mailCancelAdminSubmission;
