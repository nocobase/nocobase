// The plugin's public client surface. The default export is the registration factory an application lists in its
// client/plugins.ts; integration plugins register their connection forms through `integrationFormsToken`.
export { default } from './plugin.js';
export type { IntegrationsClientOptions } from './options.js';
/**
 * The settings page and the two pages that cover it, at `connect/:integration` and `:integration` below it, for an
 * application that routes them itself (`routes: false`). They read their own namespace, so they translate wherever the
 * application routes them.
 */
export { default as IntegrationsPage } from './pages/integrations-page.js';
export {
  IntegrationConnectPage,
  IntegrationDetailPage,
} from './pages/integration-page.js';
export {
  FORM_SAVED_EVENT,
  FORM_SUBMIT_EVENT,
} from './pages/connection-parts.js';
export {
  IntegrationWebhookSection,
  type IntegrationWebhookSectionProps,
} from './pages/webhook-section.js';
export {
  integrationFormsToken,
  integrationsPageToken,
  integrationTabsToken,
  DefaultIntegrationFormRegistry,
  DefaultIntegrationsPageRegistry,
  DefaultIntegrationTabRegistry,
  type IntegrationCardDefinition,
  type IntegrationGroupDefinition,
  type IntegrationsPageRegistry,
  type IntegrationTabDefinition,
  type IntegrationTabProps,
  type IntegrationTabRegistry,
  type IntegrationActionButton,
  type IntegrationActionProps,
  type IntegrationFormActions,
  type IntegrationFormDefinition,
  type IntegrationFormProps,
  type IntegrationFormRegistry,
  type IntegrationFamily,
  familyIdOf,
  type IntegrationTitle,
  type IntegrationSecretsDraft,
  type IntegrationCardProps,
  type IntegrationUi,
} from './registry.js';
export {
  IntegrationSecretInput,
  type IntegrationSecretInputProps,
} from './components/secret-input.js';
export { IntegrationRequiredMark } from './components/required-mark.js';
export {
  IntegrationCopyField,
  type IntegrationCopyFieldProps,
} from './components/copy-field.js';
export {
  IntegrationSetupSteps,
  type IntegrationSetupStepsProps,
} from './components/setup-steps.js';
export { linkWithin } from './components/link-within.js';
export {
  IntegrationActionLink,
  type IntegrationActionLinkProps,
} from './components/action-link.js';
export {
  IntegrationsPageCard,
  type IntegrationsPageCardProps,
} from './components/page-card.js';
export { INTEGRATIONS_NS } from './constants.js';
export type {
  IntegrationView,
  IntegrationConfigView,
  IntegrationStaticEntryView,
  IntegrationCatalogEntryView,
  ConnectionRunView,
  ConnectionView,
} from './types.js';
