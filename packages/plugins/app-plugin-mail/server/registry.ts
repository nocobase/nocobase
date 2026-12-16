import { assertProviderSettings } from './provider-settings.js';
import type {
  MailProviderDefinition,
  MailProviderRegistry,
} from './contracts/provider.js';

/** Collects Provider definitions without creating accounts or external clients. */
export class DefaultMailProviderRegistry implements MailProviderRegistry {
  private readonly providerDefinitions = new Map<
    string,
    MailProviderDefinition
  >();

  public constructor(
    /** Told of every definition, once it is accepted. */
    private readonly onRegister?: (definition: MailProviderDefinition) => void,
  ) {}

  public register(definition: MailProviderDefinition): this {
    if (this.providerDefinitions.has(definition.type)) {
      throw new Error(
        `Mail Provider definition "${definition.type}" is already registered.`,
      );
    }
    assertProviderSettings(definition);
    this.providerDefinitions.set(definition.type, definition);
    this.onRegister?.(definition);
    return this;
  }

  public definition(type: string): MailProviderDefinition | undefined {
    return this.providerDefinitions.get(type);
  }

  public definitions(): readonly MailProviderDefinition[] {
    return [...this.providerDefinitions.values()];
  }
}

export function createMailProviderRegistry(
  onRegister?: (definition: MailProviderDefinition) => void,
): MailProviderRegistry {
  return new DefaultMailProviderRegistry(onRegister);
}
