// The plugin's public client surface. The default export is the registration factory an application lists in its
// client/plugins.ts; integration plugins register their connection forms through `integrationFormsToken`.
export { default } from './plugin.js';
export type { IntegrationsClientOptions } from './options.js';
/**
 * The settings page and the two pages that cover it, at `connect/:integration` and `:connectionId` below it, for an
 * application that routes them itself (`routes: false`).
 */
// It reads its own namespace, so it translates wherever the application routes it.
export {
  default as IntegrationsPage,
  IntegrationConnectPage,
  ConnectionDetailPage,
  IntegrationWebhookSection,
  FORM_SAVED_EVENT,
  FORM_SUBMIT_EVENT,
} from './pages/connections.js';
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
  type IntegrationFormDefinition,
  type IntegrationFormProps,
  type IntegrationFormRegistry,
  type IntegrationFamily,
  type IntegrationTitle,
  type IntegrationSecretsDraft,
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
  IntegrationsPageCard,
  type IntegrationsPageCardProps,
} from './components/page-card.js';
export { INTEGRATIONS_NS } from './constants.js';
export type {
  IntegrationView,
  ConnectionRunView,
  ConnectionView,
} from './types.js';
