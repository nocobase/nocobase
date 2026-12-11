import type { ComponentType, ReactNode } from 'react';

import type { ConnectionView } from './views.js';

/** Secret fields to set: a field left out keeps its value, `null` clears it. */
export type IntegrationSecretsDraft = Readonly<Record<string, string | null>>;

export interface IntegrationSecretInputProps {
  /** The secret field's name, as the integration registers it. */
  readonly field: string;
  readonly label: string;
  readonly description?: string;
  readonly id?: string;
  readonly secrets: IntegrationSecretsDraft;
  readonly secretsSet: readonly string[];
  readonly onSecretsChange: (secrets: IntegrationSecretsDraft) => void;
  readonly disabled?: boolean;
  /**
   * The connection does not work without it: the label is marked, a new value is asked for until one is saved, and a
   * saved one cannot be cleared, only replaced.
   */
  readonly required?: boolean;
  /**
   * The person chooses the value and enters it on the integration too, such as a webhook's signing secret: Generate fills
   * in a random one, shown with Copy until it is saved, after which it is write-only like any other.
   */
  readonly generate?: boolean;
}

export interface IntegrationCopyFieldProps {
  /** The text shown and copied, such as a webhook address or an invite link. */
  readonly value: string;
  /** What the value is, named on its Copy and Open buttons for a screen reader. */
  readonly label: string;
  /** Adds an Open button that opens the value in a new tab, for a link the person follows. */
  readonly openable?: boolean;
}

export interface IntegrationSetupStepsProps {
  /** Open at first: pass `mode === 'create'`, so a new connection shows its steps and a saved one keeps them folded. */
  readonly defaultOpen?: boolean;
  /** The steps, usually an ordered list. */
  readonly children: ReactNode;
}

export interface IntegrationWebhookSectionProps {
  /** The saved connection; absent while one is being connected, when there is no address yet. */
  readonly connection?: ConnectionView | null;
  /** The webhook's own fields, such as its signing secret. */
  readonly children?: ReactNode;
  /**
   * What this integration's webhook brings, in place of the general line, such as what arrives faster with it and what
   * happens without it. How to add it on the integration belongs in the form's setup steps.
   */
  readonly description?: ReactNode;
  readonly className?: string;
}

export type IntegrationActionLinkProps =
  | {
      /** A path within the application, such as `/me/mail`, opened by the router without reloading the page. */
      readonly to: string;
      readonly href?: never;
      readonly children: ReactNode;
    }
  | {
      /** An address outside the application, opened in a new window without access back to this one. */
      readonly href: string;
      readonly to?: never;
      readonly children: ReactNode;
    };

export interface IntegrationsPageCardProps {
  /** The mark in the square at its start, such as an integration's logo at `size-5`. */
  readonly icon: ReactNode;
  readonly title: ReactNode;
  /** At the top right, beside the title: an integration's purpose tags, or a state. */
  readonly aside?: ReactNode;
  /** Dashed, as an integration not connected yet is drawn. */
  readonly dashed?: boolean;
  /** Its lines, and a full-width button with `mt-auto` at its foot. */
  readonly children?: ReactNode;
}

/**
 * The Integrations page's own pieces, handed to every form, action, tab and card it draws (`ui`), so what a plugin draws
 * there looks like the page around it without the plugin importing `@nocobase/app-plugin-integrations`.
 */
export interface IntegrationUi {
  /**
   * A write-only secret field: it shows whether a value is saved, never the value. Left empty, the saved value stays;
   * Clear removes it on save.
   */
  readonly SecretInput: ComponentType<IntegrationSecretInputProps>;
  /**
   * The mark after a required field's label, the same one `SecretInput` shows with `required`. Put it inside the field's
   * label and give the input `required`, so Save asks for the value the browser's way too.
   */
  readonly RequiredMark: ComponentType;
  /**
   * A read-only value to copy, such as an address to enter in the service's console: one line, cut short where it does
   * not fit, copied whole.
   */
  readonly CopyField: ComponentType<IntegrationCopyFieldProps>;
  /** Setup steps under a heading that folds them away once the connection is saved. */
  readonly SetupSteps: ComponentType<IntegrationSetupStepsProps>;
  /** The Webhook section, for a form that places it itself (`webhookInForm`). */
  readonly WebhookSection: ComponentType<IntegrationWebhookSectionProps>;
  /**
   * A text link for an action at the foot of a card, styled as the page's own: a route within the application (`to`),
   * which leaving with unsaved input asks about first, or an address outside it (`href`), opened in a new window.
   */
  readonly ActionLink: ComponentType<IntegrationActionLinkProps>;
  /** One card of the page, as every integration's is drawn, for a card the application adds. */
  readonly PageCard: ComponentType<IntegrationsPageCardProps>;
  /**
   * A setup step's words with the place they name turned into a link to it, such as `Create a bot in the [Azure portal].`,
   * so the place is named once; one that does not name it gets the link after its words.
   */
  readonly linkWithin: (text: string, words: string, href: string) => ReactNode;
}
