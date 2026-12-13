import type { IntegrationDefinition, IntegrationRegistry } from '../tokens.js';

const INTEGRATION_ID = /^[a-z][a-z0-9-]{0,63}$/u;
/** A configuration key: dot-separated segments of letters, digits, `_` and `-`. */
const CONFIG_PATH = /^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/u;
const CONFIG_NAME = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/u;

/** The integrations integration plugins registered from their providers' `boot()`. */
export class DefaultIntegrationRegistry implements IntegrationRegistry {
  private readonly integrations = new Map<string, IntegrationDefinition>();
  private readonly listeners = new Set<
    (integration: IntegrationDefinition) => void
  >();

  public register(integration: IntegrationDefinition): void {
    if (!INTEGRATION_ID.test(integration.id)) {
      throw new Error(
        `Integration id "${integration.id}" must be lowercase letters, digits and hyphens.`,
      );
    }
    if (
      integration.family !== undefined &&
      !INTEGRATION_ID.test(integration.family)
    ) {
      throw new Error(
        `Integration "${integration.id}" names family "${integration.family}", which must be lowercase letters, digits and hyphens.`,
      );
    }
    if (this.integrations.has(integration.id)) {
      throw new Error(`Integration "${integration.id}" is already registered.`);
    }
    const secretFields = new Set(integration.secretFields);
    if (secretFields.size !== integration.secretFields.length) {
      throw new Error(
        `Integration "${integration.id}" lists a secret field twice.`,
      );
    }
    const config = integration.config;
    if (config) {
      if (!CONFIG_PATH.test(config.path))
        throw new Error(
          `Integration "${integration.id}" keeps its configuration at "${config.path}", which is not a configuration key.`,
        );
      if (
        config.defaultName !== undefined &&
        !CONFIG_NAME.test(config.defaultName)
      )
        throw new Error(
          `Integration "${integration.id}" offers the name "${config.defaultName}", which is not a configuration key segment.`,
        );
      if (config.fixed && Object.hasOwn(config.fixed, 'enabled'))
        throw new Error(
          `Integration "${integration.id}" fixes "enabled", which is each connection's own: leave it out of config.fixed.`,
        );
      const clash = [...this.integrations.values()].find(
        (other) =>
          other.config?.path === config.path &&
          (other.config.entries ?? 'single') !== (config.entries ?? 'single'),
      );
      if (clash)
        throw new Error(
          `Integrations "${clash.id}" and "${integration.id}" keep "${config.path}" in different shapes: one single, the other named.`,
        );
    }
    this.integrations.set(integration.id, integration);
    for (const listener of this.listeners) listener(integration);
  }

  public get(id: string): IntegrationDefinition | undefined {
    return this.integrations.get(id);
  }

  public list(): readonly IntegrationDefinition[] {
    return [...this.integrations.values()];
  }

  /** Tells `listener` of every integration registered from now on. */
  public onRegister(
    listener: (integration: IntegrationDefinition) => void,
  ): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}
