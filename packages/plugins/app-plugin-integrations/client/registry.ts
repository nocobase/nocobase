import {
  createServiceToken,
  type ServiceToken,
} from '@nocobase/service-provider';
import type { ComponentType } from 'react';

import type { ConnectionView, IntegrationStaticEntryView } from './types.js';

/** A translation key in a namespace, such as the integration plugin's package name. */
export interface IntegrationTitle {
  readonly key: string;
  readonly ns: string;
}

/**
 * What the foot of an entry's card gives every action drawn there: a custom Save or Delete button, and the actions a
 * form adds after them.
 */
export interface IntegrationActionProps {
  /** `create` for a new entry, `edit` for a saved one an editor changes, `view` for one shown read-only. */
  readonly mode: 'create' | 'edit' | 'view';
  /** The integration, such as `mail-gmail`. */
  readonly integration: string;
  /** The connection saved on the page; null for a new entry and for a configuration file's. */
  readonly connection: ConnectionView | null;
  /** The configuration file's or code's entry shown read-only; null otherwise. */
  readonly entry: IntegrationStaticEntryView | null;
  /** The entry's name: a named entry's, else the connection's; null for a new entry. */
  readonly name: string | null;
  /** Whether there is a saved entry, on the page or in the configuration. */
  readonly saved: boolean;
  /** Whether it is saved and enabled. */
  readonly enabled: boolean;
  /** Whether the viewer may change it here: false to a reader and for a configuration file's entry. */
  readonly editable: boolean;
  /** Whether the form holds changes not saved yet. */
  readonly unsaved: boolean;
  /** Whether a save runs. */
  readonly busy: boolean;
  /**
   * Saves as Save does: the form's checks, its secrets and the events a leave guard listens for. Null where nothing can
   * be saved here.
   */
  readonly save: (() => void) | null;
  /** Asks and deletes as Delete does. Null where there is nothing this viewer can delete here. */
  readonly remove: (() => void) | null;
}

/** A Save or Delete button of the page, renamed, or replaced by a component drawn in its place. */
export type IntegrationActionButton =
  | { readonly label: IntegrationTitle }
  | { readonly Component: ComponentType<IntegrationActionProps> };

/**
 * How a form's card ends. Without it, Save and Delete as the page names them for the integration (Save and Delete with
 * `config`, Save connection and Disconnect without).
 */
export interface IntegrationFormActions {
  readonly save?: IntegrationActionButton;
  /** `false` leaves Delete out. */
  readonly remove?: IntegrationActionButton | false;
  /**
   * Drawn after the page's buttons, in this order, also to readers and on a configuration file's read-only entry. Each
   * decides what to draw and whether: `null` draws nothing. `IntegrationActionLink` is a text link for them.
   */
  readonly extra?: readonly ComponentType<IntegrationActionProps>[];
}

/** Secret fields to set: a field left out keeps its value, `null` clears it. */
export type IntegrationSecretsDraft = Readonly<Record<string, string | null>>;

/**
 * What the Integrations page hands an integration's form. The page owns the name, the enabled switch, saving and
 * testing; the form edits only the integration's `settings` and secret fields, and reports each change.
 */
export interface IntegrationFormProps {
  readonly mode: 'create' | 'edit';
  /** The saved connection when editing; null while creating and for an entry of the configuration files. */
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
  /**
   * For an integration that keeps its settings in the application configuration: the entry's name, such as
   * `google` under `mail.providers`, as typed so far while creating.
   */
  readonly name?: string | null;
  /**
   * Fields an environment variable sets, by field path (`clientId`, `imap.host`), with the variable's name: the
   * variable wins over anything saved, so the form shows them locked.
   */
  readonly lockedFields?: Readonly<Record<string, string>>;
  /** What the integration's server side tells its form (`clientContext`), such as an OAuth callback address. */
  readonly context?: Readonly<Record<string, unknown>>;
}

/**
 * The external service several integrations belong to, such as Google for Gmail mail and Google sign-in, each brought
 * by the plugin that uses it. The server side names it too (`family` on the definition); its card and page are one,
 * titled by the plugin manifest entries whose `id` is the family, or by `title` here for an application's own
 * integration without a manifest.
 */
export interface IntegrationFamily {
  /** Shared by the family's forms, such as `google`. */
  readonly id: string;
  readonly title?: IntegrationTitle;
}

/** What an integration plugin registers so its connections can be created and edited on the Integrations page. */
export interface IntegrationFormDefinition {
  /** The integration id its server side registers, such as `discord`. */
  readonly id: string;
  /**
   * The integration's name, such as Gmail mail: a tab's title on a family's page. Its card takes the title the plugin
   * manifest declares (`nocobase.integrations`); give one here for an integration without a manifest entry.
   */
  readonly title?: IntegrationTitle;
  readonly description?: IntegrationTitle;
  /** The card's mark when the manifest names no icon. */
  readonly icon?: ComponentType<{ readonly className?: string }>;
  readonly Form: ComponentType<IntegrationFormProps>;
  /** Settings a new connection starts from. */
  readonly defaultSettings?: Readonly<Record<string, unknown>>;
  /**
   * What the application does with a connection to this integration, shown as tags on its card: `messaging` (two-way
   * chat), `issues` (following issues), `pullRequests` (following pull requests), `code` (reading a repository),
   * `notifications` (posting notifications) and `mail` (mailboxes) are named by this plugin; any other id shows as
   * written. On a card that holds several kinds, a kind's line and tab are named by its purpose.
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
  /** What the foot of its card shows beside or instead of the page's Save and Delete. */
  readonly actions?: IntegrationFormActions;
  /**
   * Whether the form places the Webhook section itself, with `IntegrationWebhookSection` and the secrets the webhook is
   * signed or verified with inside it. The page then shows no Webhook section of its own below an editor's form; a
   * reader, who sees no form, still sees it.
   */
  readonly webhookInForm?: boolean;
  /**
   * The service this integration is a kind of, when its server side does not name it, as an id or with a title for a
   * family without a manifest entry. The integrations of one family share one card and one page with a tab for each.
   */
  readonly family?: string | IntegrationFamily;
  /**
   * What the card calls the connections of a family or of an integration with named entries, and how it counts them,
   * such as `Services` and `{{count}} services`. Connections without it.
   */
  readonly entries?: {
    readonly title: IntegrationTitle;
    readonly count: IntegrationTitle;
  };
  /**
   * What depends on a connection, which the server side counts with `usage`, such as the mail accounts connected through
   * a mail service: its name on the card (`title`), how it is counted (`count`, given `count`), and the warning before a
   * connection in use is disabled or deleted (`warning`, given `count`).
   */
  readonly usage?: {
    readonly title: IntegrationTitle;
    readonly count: IntegrationTitle;
    readonly warning: IntegrationTitle;
  };
}

/** The family id a form names, whichever way it names it. */
export function familyIdOf(
  form: Pick<IntegrationFormDefinition, 'family'> | undefined,
): string | undefined {
  const family = form?.family;
  return typeof family === 'string' ? family : family?.id;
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

/**
 * The client registry of integration forms. An integration plugin resolves it in its client ServiceProvider's `boot()`
 * and registers its form; this plugin binds it in `register()`, so it is there by then.
 */
export const integrationFormsToken: ServiceToken<IntegrationFormRegistry> =
  createServiceToken<IntegrationFormRegistry>(
    '@nocobase/app-plugin-integrations/client/forms',
  );

/** What a tab another plugin adds is given: the integration's connections, and whether the viewer may manage them. */
export interface IntegrationTabProps {
  /** The connection the tab is about: the integration's first saved connection. */
  readonly connection: ConnectionView;
  /** Every saved connection of the integration, of every kind its card holds. */
  readonly connections: readonly ConnectionView[];
  /** The card's id on the page: its family's for a family, such as `google`. */
  readonly integration: string;
  /** Whether the viewer holds `manage` on the Integrations settings item, so may act on what the tab shows. */
  readonly editable: boolean;
  /**
   * Tells the page how many failures the tab shows, such as messages that could not be handled, for its trigger to
   * count; 0 when there are none. Every tab stays mounted, so it can report while another is open.
   */
  readonly onAlerts?: (count: number) => void;
}

/**
 * A tab another plugin or the application adds to an integration's page, such as the messaging plugin's chats. It shows
 * on the page of an integration it names in `integrations` (an integration's id or its family's), or whose form registers
 * one of its `purposes` (where the integration declares capabilities, while one of them is switched on). It follows
 * the page's own tabs: after the connection, or after a family's kinds.
 */
export interface IntegrationTabDefinition {
  /** Unique among tabs, such as `messaging.chats`. */
  readonly id: string;
  readonly title: IntegrationTitle;
  /** The integrations it is for, by id or family id, such as `['feishu']`. */
  readonly integrations?: readonly string[];
  /** The purposes it serves; it shows for an integration whose form names one of them. */
  readonly purposes?: readonly string[];
  readonly Component: ComponentType<IntegrationTabProps>;
}

export interface IntegrationTabRegistry {
  register(definition: IntegrationTabDefinition): void;
  /** The tabs that name one of these integration or family ids, or serve a purpose of the form, in registration order. */
  for(
    form: IntegrationFormDefinition | undefined,
    integrations?: readonly string[],
  ): readonly IntegrationTabDefinition[];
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

/**
 * The client registry of tabs other plugins and the application add to an integration's page. A plugin resolves it in
 * its client ServiceProvider's `boot()`; this plugin binds it in `register()`, so it is there by then.
 */
export const integrationTabsToken: ServiceToken<IntegrationTabRegistry> =
  createServiceToken<IntegrationTabRegistry>(
    '@nocobase/app-plugin-integrations/client/tabs',
  );

/**
 * A heading on the Integrations page that gathers what serves one purpose, such as where an application's work comes
 * from. The plugin adds none: without a group the page is one list of cards.
 */
export interface IntegrationGroupDefinition {
  /** Unique among groups; also the section's anchor, so `#<id>` in the page's address scrolls to it. */
  readonly id: string;
  readonly title: IntegrationTitle;
  readonly description?: IntegrationTitle;
  /**
   * The purposes whose integrations it holds: a connection's switched-on capabilities, or the purposes its card shows.
   * One with purposes in two groups has a card in each.
   */
  readonly purposes: readonly string[];
}

/**
 * A card the application adds to the page, for something it connects that is not an integration, such as a public form.
 * It has no page of its own here: where its button leads is the component's. Its component renders one
 * `IntegrationsPageCard`, or nothing for a viewer who may not see it.
 */
export interface IntegrationCardDefinition {
  /** Unique among cards. */
  readonly id: string;
  /** The group it belongs to; without one it joins the page's list, or Other once there are groups. */
  readonly group?: string;
  /** Before the integrations' cards, or after them, the default. Cards on one side keep the order they were added in. */
  readonly position?: 'start' | 'end';
  /**
   * What it is for, such as `mail`: it shows when the page is narrowed to one of them, and its purposes are offered
   * among the page's filters. Without any it shows only under All.
   */
  readonly purposes?: readonly string[];
  /** May be `lazy()`: the page waits for it without holding up the other cards. */
  readonly Component: ComponentType;
}

export interface IntegrationsPageRegistry {
  addGroup(definition: IntegrationGroupDefinition): void;
  addCard(definition: IntegrationCardDefinition): void;
  /** The groups, in the order they were added. */
  groups(): readonly IntegrationGroupDefinition[];
  /** A group's cards, or with no group those added without one, in the order they were added. */
  cards(group?: string): readonly IntegrationCardDefinition[];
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

/**
 * The client registry of the Integrations page's groups and the cards an application adds. An application or plugin
 * resolves it in its client ServiceProvider's `boot()`; this plugin binds it in `register()`, so it is there by then.
 */
export const integrationsPageToken: ServiceToken<IntegrationsPageRegistry> =
  createServiceToken<IntegrationsPageRegistry>(
    '@nocobase/app-plugin-integrations/client/page',
  );
