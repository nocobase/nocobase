import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';
import type { ComponentType } from 'react';

import type { ConnectionView } from './types.js';

/** A translation key in a namespace, such as the integration plugin's package name. */
export interface IntegrationTitle {
  readonly key: string;
  readonly ns: string;
}

/** Secret fields to set: a field left out keeps its value, `null` clears it. */
export type IntegrationSecretsDraft = Readonly<Record<string, string | null>>;

/**
 * What the Connections page hands an integration's form. The page owns the name, the enabled switch, saving and testing;
 * the form edits only the integration's `settings` and secret fields, and reports each change.
 */
export interface IntegrationFormProps {
  readonly mode: 'create' | 'edit';
  /** The saved connection when editing. */
  readonly connection: ConnectionView | null;
  readonly settings: Readonly<Record<string, unknown>>;
  readonly onSettingsChange: (
    settings: Readonly<Record<string, unknown>>,
  ) => void;
  /** The secret values typed so far; empty until the person types one. Saved values are never sent to the browser. */
  readonly secrets: IntegrationSecretsDraft;
  readonly onSecretsChange: (secrets: IntegrationSecretsDraft) => void;
  /** The secret fields that hold a saved value. */
  readonly secretsSet: readonly string[];
  /**
   * The capabilities switched on in the form, saved or not, so the form can tailor its setup steps (the permissions a
   * token needs, the events a webhook sends) to them. Empty for an integration that declares none.
   */
  readonly capabilities: readonly string[];
  /** Field errors the server answered, keyed by field path such as `settings.team`. */
  readonly errors: Readonly<Record<string, string>>;
  readonly disabled: boolean;
}

/**
 * Several integrations that are one service connected in different ways, such as a Discord bot and a Discord channel's
 * webhook. Their integrations not yet connected share one card on the Connections page, named for the service, whose
 * Connect asks which way.
 */
export interface IntegrationFamily {
  /** Shared by the family's forms, such as `discord`. */
  readonly id: string;
  /** The service's name, such as Discord. */
  readonly title: IntegrationTitle;
}

/** What an integration plugin registers so its connections can be created and edited on the Connections page. */
export interface IntegrationFormDefinition {
  /** The integration id its server side registers, such as `discord`. */
  readonly id: string;
  readonly title: IntegrationTitle;
  readonly description?: IntegrationTitle;
  readonly icon?: ComponentType<{ readonly className?: string }>;
  readonly Form: ComponentType<IntegrationFormProps>;
  /** Settings a new connection starts from. */
  readonly defaultSettings?: Readonly<Record<string, unknown>>;
  /**
   * What the application does with a connection to this integration, shown as tags on its card: `messaging` (two-way
   * chat), `issues` (following issues), `pullRequests` (following pull requests), `code` (reading a repository) and
   * `notifications` (posting notifications) are named by this plugin; any other id shows as written.
   */
  readonly purposes?: readonly string[];
  /**
   * The integration's own name for a purpose, where it calls the thing otherwise, such as Jira's work items for `issues`:
   * used on its card's tags, its capability switches and its messages in place of this plugin's name.
   */
  readonly purposeTitles?: Readonly<Record<string, IntegrationTitle>>;
  /**
   * One line for each capability the integration's server side declares, shown under its switch: what switching it on
   * lets the application do. Its title is the purpose's.
   */
  readonly capabilityDescriptions?: Readonly<Record<string, IntegrationTitle>>;
  /**
   * What the identity a test reads is called on the connection's card and page, such as Bot for a chat integration whose
   * connection signs in as a bot. Account without one.
   */
  readonly account?: IntegrationTitle;
  /**
   * The identity line on the connection's card and page, after the Account label: who the credentials sign in as and
   * where, such as a bot and how many servers it is in, or an account and its site. Read from the identity the last
   * test kept and from the settings; null when there is nothing to show yet. `t` translates in this integration's
   * namespace, its title's. Without it the page picks a name and a workspace from the identity.
   */
  readonly describeIdentity?: (
    connection: ConnectionView,
    t: (key: string, options?: Record<string, unknown>) => string,
  ) => string | null;
  /**
   * Whether a connection's page has a Runs card; on without one. Off for an integration that has nothing scheduled, such as
   * a chat integration whose messages are pushed to it, so that its only runs would be the tests its connection card
   * already shows the last of.
   */
  readonly runs?: boolean;
  /**
   * Whether the form places the Webhook section itself, with `IntegrationWebhookSection` and the secrets the webhook is
   * signed or verified with inside it. The page then shows no Webhook section of its own below an editor's form; a
   * reader, who sees no form, still sees it.
   */
  readonly webhookInForm?: boolean;
  /**
   * The service this integration is one way of connecting, with the other integrations that name the same family id. Those
   * not yet connected show as one card, its Connect a choice between them; one alone shows as its own card. The first
   * form registered gives the card its icon.
   */
  readonly family?: IntegrationFamily;
}

export interface IntegrationFormRegistry {
  register(definition: IntegrationFormDefinition): void;
  get(id: string): IntegrationFormDefinition | undefined;
  list(): readonly IntegrationFormDefinition[];
}

export class DefaultIntegrationFormRegistry implements IntegrationFormRegistry {
  private readonly forms = new Map<string, IntegrationFormDefinition>();

  public register(definition: IntegrationFormDefinition): void {
    if (this.forms.has(definition.id))
      throw new Error(
        `A connection form for "${definition.id}" is already registered.`,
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

/**
 * The client registry of integration forms. An integration plugin resolves it in its client ServiceProvider's `boot()` and
 * registers its form; this plugin binds it in `register()`, so it is there by then.
 */
export const integrationFormsToken: ServiceToken<IntegrationFormRegistry> =
  createServiceToken<IntegrationFormRegistry>(
    '@nocobase/app-plugin-integrations/client/forms',
  );

/** What a connection's tab is given: the connection, and whether the viewer may manage it. */
export interface IntegrationTabProps {
  readonly connection: ConnectionView;
  /** Whether the viewer holds `manage` on the Connections settings item, so may act on what the tab shows. */
  readonly editable: boolean;
  /**
   * Tells the page how many failures the tab shows, such as messages that could not be handled, for its trigger to
   * count; 0 when there are none. Every tab stays mounted, so it can report while another is open.
   */
  readonly onAlerts?: (count: number) => void;
}

/**
 * A tab another plugin adds to a connection's page, between Connection and Runs, such as the messaging plugin's chats.
 * It shows on the page of an integration whose form registers one of its `purposes` (where the integration declares
 * capabilities, while one of them is switched on), ordered as the capability switches are.
 */
export interface IntegrationTabDefinition {
  /** Unique among tabs, such as `messaging.chats`. */
  readonly id: string;
  readonly title: IntegrationTitle;
  /** The purposes it serves; it shows for an integration whose form names one of them. */
  readonly purposes: readonly string[];
  readonly Component: ComponentType<IntegrationTabProps>;
}

export interface IntegrationTabRegistry {
  register(definition: IntegrationTabDefinition): void;
  /** The tabs for an integration's form, in the order they were registered. */
  for(
    form: IntegrationFormDefinition | undefined,
  ): readonly IntegrationTabDefinition[];
}

export class DefaultIntegrationTabRegistry implements IntegrationTabRegistry {
  private readonly tabs = new Map<string, IntegrationTabDefinition>();

  public register(definition: IntegrationTabDefinition): void {
    if (this.tabs.has(definition.id))
      throw new Error(
        `A connection tab "${definition.id}" is already registered.`,
      );
    this.tabs.set(definition.id, definition);
  }

  public for(
    form: IntegrationFormDefinition | undefined,
  ): readonly IntegrationTabDefinition[] {
    const purposes = new Set(form?.purposes ?? []);
    return [...this.tabs.values()].filter((tab) =>
      tab.purposes.some((purpose) => purposes.has(purpose)),
    );
  }
}

/**
 * The client registry of tabs other plugins add to a connection's page. A plugin resolves it in its client
 * ServiceProvider's `boot()`; this plugin binds it in `register()`, so it is there by then.
 */
export const integrationTabsToken: ServiceToken<IntegrationTabRegistry> =
  createServiceToken<IntegrationTabRegistry>(
    '@nocobase/app-plugin-integrations/client/tabs',
  );

/**
 * A heading on the Connections page that gathers what serves one purpose, such as where an application's work comes
 * from. Without any group the page shows one list of every connection.
 */
export interface IntegrationGroupDefinition {
  /** Unique among groups; also the section's anchor, so `#<id>` in the page's address scrolls to it. */
  readonly id: string;
  readonly title: IntegrationTitle;
  readonly description?: IntegrationTitle;
  /**
   * The purposes whose connections and unconnected integrations it holds: a connection's switched-on capabilities, or its
   * form's `purposes` where the integration declares none. One with purposes in two groups, such as a bot that chats and
   * posts notifications, has a card in each.
   */
  readonly purposes: readonly string[];
}

/**
 * A card an application adds to a group, for something it connects that is not a connection integration, such as a
 * mailbox or a public form. Its component renders one `IntegrationsPageCard`, or nothing for a viewer who may not see it;
 * a group with no card to show is left out.
 */
export interface IntegrationCardDefinition {
  /** Unique among cards. */
  readonly id: string;
  /** The group it belongs to. */
  readonly group: string;
  /** Before the group's connections, or after them, the default. Cards on one side keep the order they were added in. */
  readonly position?: 'start' | 'end';
  /** May be `lazy()`: the page waits for it without holding up the other cards. */
  readonly Component: ComponentType;
}

export interface IntegrationsPageRegistry {
  addGroup(definition: IntegrationGroupDefinition): void;
  addCard(definition: IntegrationCardDefinition): void;
  /** The groups, in the order they were added. */
  groups(): readonly IntegrationGroupDefinition[];
  /** A group's cards, in the order they were added. */
  cards(group: string): readonly IntegrationCardDefinition[];
}

export class DefaultIntegrationsPageRegistry implements IntegrationsPageRegistry {
  private readonly groupMap = new Map<string, IntegrationGroupDefinition>();
  private readonly cardMap = new Map<string, IntegrationCardDefinition>();

  public addGroup(definition: IntegrationGroupDefinition): void {
    if (this.groupMap.has(definition.id))
      throw new Error(
        `A connections group "${definition.id}" is already registered.`,
      );
    this.groupMap.set(definition.id, definition);
  }

  public addCard(definition: IntegrationCardDefinition): void {
    if (this.cardMap.has(definition.id))
      throw new Error(
        `A connections card "${definition.id}" is already registered.`,
      );
    this.cardMap.set(definition.id, definition);
  }

  public groups(): readonly IntegrationGroupDefinition[] {
    return [...this.groupMap.values()];
  }

  public cards(group: string): readonly IntegrationCardDefinition[] {
    return [...this.cardMap.values()].filter((card) => card.group === group);
  }
}

/**
 * The client registry of the Connections page's groups and the cards an application adds to them. An application or
 * plugin resolves it in its client ServiceProvider's `boot()`; this plugin binds it in `register()`, so it is there by
 * then.
 */
export const integrationsPageToken: ServiceToken<IntegrationsPageRegistry> =
  createServiceToken<IntegrationsPageRegistry>(
    '@nocobase/app-plugin-integrations/client/page',
  );
