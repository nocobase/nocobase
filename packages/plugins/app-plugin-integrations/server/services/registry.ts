import type { IntegrationDefinition, IntegrationRegistry } from '../tokens.js';

const PLATFORM_ID = /^[a-z][a-z0-9-]{0,63}$/;

/** The integrations integration plugins registered from their providers' `boot()`. */
export class DefaultIntegrationRegistry implements IntegrationRegistry {
  private readonly integrations = new Map<string, IntegrationDefinition>();

  public register(integration: IntegrationDefinition): void {
    if (!PLATFORM_ID.test(integration.id)) {
      throw new Error(
        `Connection integration id "${integration.id}" must be lowercase letters, digits and hyphens.`,
      );
    }
    if (this.integrations.has(integration.id)) {
      throw new Error(
        `Connection integration "${integration.id}" is already registered.`,
      );
    }
    const secretFields = new Set(integration.secretFields);
    if (secretFields.size !== integration.secretFields.length) {
      throw new Error(
        `Connection integration "${integration.id}" lists a secret field twice.`,
      );
    }
    this.integrations.set(integration.id, integration);
  }

  public get(id: string): IntegrationDefinition | undefined {
    return this.integrations.get(id);
  }

  public list(): readonly IntegrationDefinition[] {
    return [...this.integrations.values()];
  }
}
