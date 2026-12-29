/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { defineTools } from '@nocobase/ai';
import { z } from 'zod';
// @ts-ignore
import pkg from '../../../package.json';

export default defineTools({
  scope: 'SPECIFIED',
  defaultPermission: 'ALLOW',
  introduction: {
    title: `{{t("Load specific SKILLS", { ns: "${pkg.name}" })}}`,
    about: `{{t("Loading content of the specific SKILLS", { ns: "${pkg.name}" })}}`,
  },
  definition: {
    name: 'getSkill',
    description: 'Get the content and related tools for a specified skill.',
    schema: z.object({
      skillName: z.string().describe('Name of skill to load'),
    }),
  },
  invoke: async (ctx, { skillName }: { skillName: string }, runtime) => {
    const target = await runtime?.resolveSkill?.(skillName);
    if (!target?.name) {
      return {
        status: 'error',
        content: {
          message: ctx.t?.('Skill not found', { ns: pkg.name }) ?? ctx.app.i18n.t('Skill not found', { ns: pkg.name }),
        },
      };
    }

    return {
      status: 'success',
      content: {
        skillName: target.name,
        skillContent: target.content,
        activatedTools: target.tools,
      },
    };
  },
});
