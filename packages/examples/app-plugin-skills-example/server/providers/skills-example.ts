import path from 'node:path';

import { agentsToken } from '@nocobase/app-plugin-agents/server/tokens';
import {
  ServiceProvider,
  type ServiceContainer,
} from '@nocobase/service-provider';

import packageMetadata from '@nocobase/app-plugin-skills-example/package.json' with { type: 'json' };

import { DefaultAppNoticeService } from '../services/skills-example.js';
import { appNoticeServiceToken } from '../tokens.js';

export interface SkillsExampleProviderApplication {
  readonly container: ServiceContainer;
}

export class SkillsExampleProvider extends ServiceProvider<SkillsExampleProviderApplication> {
  public readonly name: string = '@nocobase/app-plugin-skills-example';

  public override register(): void {
    this.app.container.singleton(
      appNoticeServiceToken,
      () => new DefaultAppNoticeService(),
    );
  }

  /** Ships `ai/skills` into the Agents plugin's library, where administrators read, change and attach them. */
  public override async boot(): Promise<void> {
    const { container } = this.app;
    if (!container.has(agentsToken)) return;
    await container.resolve(agentsToken).skills.declareShipped({
      app: { id: 'skills-example', name: 'Skills Example' },
      version: packageMetadata.version,
      directory: path.resolve(import.meta.dirname, '../../ai/skills'),
    });
  }
}
