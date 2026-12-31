import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { Hono } from 'hono';
import {
  defineApiRoutes,
  type AppApiRouteContribution,
  apiErrorResponse,
  apiErrorResponses,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';
import type { MiddlewareHandler } from 'hono';

import {
  personOrRunSecurity,
  errorHandler,
  adminRoutes,
  agentsGuards,
} from '@nocobase/app-plugin-agents/server/route-kit';
import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
const {
  bodyLimit,
  SKILL_UPLOAD_MAX_BYTES,
  forbidden,
  invalid,
  tags,
  SkillUploadSchema,
  skillUploadBody,
  ENVELOPE,
  caller,
} = adminRoutes;

type AdminEnv = adminRoutes.AdminEnv;

/** POST /api/agents/skills/uploads. */
const agentsUploadSkillFile: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes(({ container }) => {
    const services = container.resolve(agentsToken);
    /** A caller who may create skills, or edit some: who may store their files. */
    const mayUpload: MiddlewareHandler<AdminEnv> = async (context, next) => {
      const who = caller(context);
      if (
        !(await who.can('agents.skills', 'manage')) &&
        (await who.scope('agents.workspace/edit')) === 'none'
      )
        throw forbidden(
          'This needs agents.skills manage, or the edit action on skills.',
        );
      await next();
    };
    return new Hono().onError(errorHandler).post(
      '/agents/skills/uploads',
      agentsGuards(container).personOrScopedKey,
      mayUpload,
      describeRoute({
        security: personOrRunSecurity,
        tags,
        summary: 'Upload a skill file or archive',
        operationId: 'agentsUploadSkillFile',
        ...cliRoute({
          action: 'agents.skills/manage',
          command: 'skill upload',
        }),
        description: `Stores one file (the \`file\` field of a multipart body, at most ${SKILL_UPLOAD_MAX_BYTES} bytes) once per content and answers its SHA-256 as \`id\`: a save names it as a file's \`hash\`, an import as its \`archive\`. What no version names is deleted after an hour. Needs \`agents.agents\` manage, or the edit action on skills.`,
        requestBody: skillUploadBody,
        responses: {
          201: dataResponse(SkillUploadSchema, 'Stored.'),
          413: apiErrorResponse(
            413,
            `The file is over ${SKILL_UPLOAD_MAX_BYTES} bytes (\`FILE_TOO_LARGE\`).`,
          ),
          ...apiErrorResponses,
        },
      }),
      bodyLimit({
        maxSize: SKILL_UPLOAD_MAX_BYTES + ENVELOPE,
        onError: () => {
          throw invalid(
            `An upload is at most ${SKILL_UPLOAD_MAX_BYTES} bytes.`,
            {
              reason: 'FILE_TOO_LARGE',
              maxBytes: SKILL_UPLOAD_MAX_BYTES,
            },
          );
        },
      }),
      async (context) => {
        let body: Record<string, unknown>;
        try {
          body = await context.req.parseBody();
        } catch {
          throw invalid('Send one file as multipart form data, as `file`.');
        }
        const file = body.file;
        if (!(file instanceof File))
          throw invalid('Send one file as multipart form data, as `file`.');
        return context.json(
          {
            data: await services.skills.upload(
              new Uint8Array(await file.arrayBuffer()),
            ),
          },
          201,
        );
      },
    );
  });

export default agentsUploadSkillFile;
