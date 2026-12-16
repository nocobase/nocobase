import { createTestI18nRuntime } from '@nocobase/i18n/testing';
import { expect, it } from 'vitest';

import locales from '../../client/locales/index.js';

it('keeps all model-family API routing information in the OpenCode help', async () => {
  const runtime = await createTestI18nRuntime({
    namespaces: { '@nocobase/app-plugin-agents': locales },
  });
  for (const language of Object.keys(locales)) {
    await runtime.changeLanguage(language);
    const message = runtime.getFixedT(
      '@nocobase/app-plugin-agents',
      language,
    )('services.connection.openCodeHint');
    for (const term of [
      'x-opencode-session',
      'DeepSeek',
      'GLM',
      'Kimi',
      'MiMo',
      'Claude',
      'MiniMax',
      'Qwen',
      'Anthropic',
      'GPT',
      'Grok',
      'OpenAI',
    ])
      expect(message).toContain(term);
  }
});
