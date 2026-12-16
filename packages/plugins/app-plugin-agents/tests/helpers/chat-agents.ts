import type { Harness } from '../harness.js';

/**
 * Adds the `fixture` model service with its `chat` model, which the harness makes a Chat Agent: the chat panel's
 * conversations (`source: 'panel'`) answer only through a Chat Agent. The tests' own model resolver answers for it.
 */
export async function addFixtureChatAgent(h: Harness): Promise<void> {
  await h.services.models.services.create({
    title: 'fixture',
    provider: 'openai-compatible',
    baseUrl: 'http://fixture.invalid/v1',
    apiKey: 'fixture-key',
    models: [{ value: 'chat' }],
  });
}
