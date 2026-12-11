import type {
  IntegrationCardDefinition,
  IntegrationFormDefinition,
  IntegrationFormRegistry,
  IntegrationGroupDefinition,
  IntegrationsPageRegistry,
  IntegrationTabDefinition,
  IntegrationTabRegistry,
} from '@nocobase/integrations/client';

// The contract lives in `@nocobase/integrations/client`, which a plugin registers through without importing this one;
// it is exported here too, under the names this plugin has always exported.
export {
  familyIdOf,
  integrationFormsToken,
  integrationsPageToken,
  integrationTabsToken,
  type IntegrationActionButton,
  type IntegrationActionProps,
  type IntegrationCardDefinition,
  type IntegrationCardProps,
  type IntegrationFamily,
  type IntegrationFormActions,
  type IntegrationFormDefinition,
  type IntegrationFormProps,
  type IntegrationFormRegistry,
  type IntegrationGroupDefinition,
  type IntegrationsPageRegistry,
  type IntegrationTabDefinition,
  type IntegrationTabProps,
  type IntegrationTabRegistry,
  type IntegrationTitle,
  type IntegrationSecretsDraft,
  type IntegrationUi,
} from '@nocobase/integrations/client';

export class DefaultIntegrationFormRegistry implements IntegrationFormRegistry {
  private readonly forms = new Map<string, IntegrationFormDefinition>();

  public register(definition: IntegrationFormDefinition): void {
    if (this.forms.has(definition.id))
      throw new Error(
        `An integration form for "${definition.id}" is already registered.`,
      );
    this.forms.set(definition.id, definition);
  }

  public get(id: string): IntegrationFormDefinition | undefined {
    return this.forms.get(id);
  }

  public list(): readonly IntegrationFormDefinition[] {
    return [...this.forms.values()];
  }
}

export class DefaultIntegrationTabRegistry implements IntegrationTabRegistry {
  private readonly tabs = new Map<string, IntegrationTabDefinition>();

  public register(definition: IntegrationTabDefinition): void {
    if (this.tabs.has(definition.id))
      throw new Error(
        `An integration tab "${definition.id}" is already registered.`,
      );
    this.tabs.set(definition.id, definition);
  }

  public for(
    form: IntegrationFormDefinition | undefined,
    integrations: readonly string[] = [],
  ): readonly IntegrationTabDefinition[] {
    const purposes = new Set(form?.purposes ?? []);
    return [...this.tabs.values()].filter(
      (tab) =>
        (tab.integrations ?? []).some((id) => integrations.includes(id)) ||
        (tab.purposes ?? []).some((purpose) => purposes.has(purpose)),
    );
  }
}

export class DefaultIntegrationsPageRegistry implements IntegrationsPageRegistry {
  private readonly groupMap = new Map<string, IntegrationGroupDefinition>();
  private readonly cardMap = new Map<string, IntegrationCardDefinition>();

  public addGroup(definition: IntegrationGroupDefinition): void {
    if (this.groupMap.has(definition.id))
      throw new Error(
        `An integrations group "${definition.id}" is already registered.`,
      );
    this.groupMap.set(definition.id, definition);
  }

  public addCard(definition: IntegrationCardDefinition): void {
    if (this.cardMap.has(definition.id))
      throw new Error(
        `An integrations card "${definition.id}" is already registered.`,
      );
    this.cardMap.set(definition.id, definition);
  }

  public groups(): readonly IntegrationGroupDefinition[] {
    return [...this.groupMap.values()];
  }

  public cards(group?: string): readonly IntegrationCardDefinition[] {
    return [...this.cardMap.values()].filter((card) => card.group === group);
  }
}
