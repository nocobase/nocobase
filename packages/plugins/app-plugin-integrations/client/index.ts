// The plugin's public client surface. The default export is the registration factory an application lists in its
// client/plugins.ts; platform plugins register their connection forms through `connectionFormsToken`.
export { default } from './plugin.js';
export type { ConnectionsClientOptions } from './options.js';
/**
 * The settings page and the two pages that cover it, at `connect/:platform` and `:connectionId` below it, for an
 * application that routes them itself (`routes: false`).
 */
// It reads its own namespace, so it translates wherever the application routes it.
export {
  default as ConnectionsPage,
  ConnectionConnectPage,
  ConnectionDetailPage,
  ConnectionWebhookSection,
  FORM_SAVED_EVENT,
  FORM_SUBMIT_EVENT,
} from './pages/connections.js';
export {
  connectionFormsToken,
  connectionsPageToken,
  connectionTabsToken,
  DefaultConnectionFormRegistry,
  DefaultConnectionsPageRegistry,
  DefaultConnectionTabRegistry,
  type ConnectionCardDefinition,
  type ConnectionGroupDefinition,
  type ConnectionsPageRegistry,
  type ConnectionTabDefinition,
  type ConnectionTabProps,
  type ConnectionTabRegistry,
  type ConnectionFormDefinition,
  type ConnectionFormProps,
  type ConnectionFormRegistry,
  type ConnectionFamily,
  type ConnectionFormTitle,
  type ConnectionSecretsDraft,
} from './registry.js';
export {
  ConnectionSecretInput,
  type ConnectionSecretInputProps,
} from './components/secret-input.js';
export { ConnectionRequiredMark } from './components/required-mark.js';
export {
  ConnectionCopyField,
  type ConnectionCopyFieldProps,
} from './components/copy-field.js';
export {
  ConnectionSetupSteps,
  type ConnectionSetupStepsProps,
} from './components/setup-steps.js';
export { linkWithin } from './components/link-within.js';
export {
  ConnectionsPageCard,
  type ConnectionsPageCardProps,
} from './components/page-card.js';
export { CONNECTIONS_NS } from './constants.js';
export type {
  ConnectionPlatformView,
  ConnectionRunView,
  ConnectionView,
} from './types.js';
