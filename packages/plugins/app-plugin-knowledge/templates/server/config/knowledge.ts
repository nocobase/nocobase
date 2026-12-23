import {
  defineKnowledgeConfig,
  type KnowledgeConfig,
} from '@nocobase/app-plugin-knowledge/config';
import type { AppConfigFactory } from '@nocobase/app-server/config';

// Set values in config.yml (knowledge). An indexing extension of the application's own is passed to the factory here.
const knowledge: AppConfigFactory<KnowledgeConfig> = defineKnowledgeConfig();

export default knowledge;
