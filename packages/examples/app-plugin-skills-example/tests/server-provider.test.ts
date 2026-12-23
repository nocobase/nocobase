import { existsSync } from 'node:fs';
import path from 'node:path';

import {
  agentsToken,
  type Agents,
  type ShippedSkillsDeclaration,
} from '@nocobase/app-plugin-agents/server/tokens';
import { ServiceContainer } from '@nocobase/service-provider';
import { describe, expect, it } from 'vitest';

import packageMetadata from '../package.json' with { type: 'json' };
import { SkillsExampleProvider } from '../server/providers/skills-example.js';
import { DefaultAppNoticeService } from '../server/services/skills-example.js';
import { appNoticeServiceToken } from '../server/tokens.js';

describe('@nocobase/app-plugin-skills-example', () => {
  it('registers its service as a lazy singleton', () => {
    const container = new ServiceContainer();
    const provider = new SkillsExampleProvider({ container });

    expect(provider.name).toBe('@nocobase/app-plugin-skills-example');
    expect(container.resolveIfCreated(appNoticeServiceToken)).toBeUndefined();

    provider.register();

    const service = container.resolve(appNoticeServiceToken);
    expect(service).toBeInstanceOf(DefaultAppNoticeService);
    expect(service.getDefaultNotice()).toMatchObject({
      title: 'Plugin Skills are working',
      tone: 'success',
    });
    expect(container.resolve(appNoticeServiceToken)).toBe(service);
  });

  it('declares the skills it ships when the Agents plugin is registered', async () => {
    const container = new ServiceContainer();
    const provider = new SkillsExampleProvider({ container });
    await expect(provider.boot()).resolves.toBeUndefined();

    const declared: ShippedSkillsDeclaration[] = [];
    container.singleton(
      agentsToken,
      () =>
        ({
          skills: {
            declareShipped: (declaration: ShippedSkillsDeclaration) => {
              declared.push(declaration);
              return Promise.resolve([]);
            },
          },
        }) as unknown as Agents,
    );
    await provider.boot();

    expect(declared).toEqual([
      expect.objectContaining({
        app: { id: 'skills-example', name: 'Skills Example' },
        version: packageMetadata.version,
      }),
    ]);
    expect(
      existsSync(path.join(declared[0].directory, 'lead-follow-up/SKILL.md')),
    ).toBe(true);
  });
});
