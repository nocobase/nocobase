import type { IntegrationUi } from '@nocobase/integrations/client';

import { IntegrationActionLink } from './components/action-link.js';
import { IntegrationCopyField } from './components/copy-field.js';
import { linkWithin } from './components/link-within.js';
import { IntegrationsPageCard } from './components/page-card.js';
import { IntegrationRequiredMark } from './components/required-mark.js';
import { IntegrationSecretInput } from './components/secret-input.js';
import { IntegrationSetupSteps } from './components/setup-steps.js';
import { IntegrationWebhookSection } from './pages/webhook-section.js';

/** The page's own pieces, handed to every form, action, tab and card it draws as `ui`. */
export const integrationUi: IntegrationUi = {
  SecretInput: IntegrationSecretInput,
  RequiredMark: IntegrationRequiredMark,
  CopyField: IntegrationCopyField,
  SetupSteps: IntegrationSetupSteps,
  WebhookSection: IntegrationWebhookSection,
  ActionLink: IntegrationActionLink,
  PageCard: IntegrationsPageCard,
  linkWithin,
};
