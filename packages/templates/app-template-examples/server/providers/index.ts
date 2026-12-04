import CliActionGateProvider from './cli-action-gate.js';
import ConversationSharingProvider from './conversation-sharing.js';
import OnboardingRegistration from './onboarding-registration.js';
import ProcurementRegistration from './procurement-registration.js';
import ProcurementTableViewsProvider from './procurement-table-views.js';
import SubmissionProvider from './submission.js';
import type { ApplicationServiceProviderConstructor } from '@nocobase/app-server/application';

import WorkflowManagementProvider from './workflow-management.js';

import ScheduledLogJobProvider from './scheduled-log-job.js';

import AppExampleProvider from './app-example.js';
import AIFormFillProvider from './ai-form-fill.js';
import ExternalCrmProvider from './external-crm.js';
import KnowledgeAccessProvider from './knowledge-access.js';
import KnowledgeChatProvider from './knowledge-chat.js';
import CustomerContactsAuthorizationProvider from './customer-contacts-authorization.js';
import UserScopeExamplesProvider from './user-scope-examples.js';

export {
  appExampleServiceToken,
  type AppExampleService,
} from './app-example.js';

const serviceProviders: readonly ApplicationServiceProviderConstructor[] = [
  SubmissionProvider,
  ConversationSharingProvider,
  CliActionGateProvider,
  ProcurementRegistration,
  ProcurementTableViewsProvider,
  OnboardingRegistration,
  AppExampleProvider,
  AIFormFillProvider,
  WorkflowManagementProvider,
  ScheduledLogJobProvider,
  ExternalCrmProvider,
  KnowledgeAccessProvider,
  KnowledgeChatProvider,
  CustomerContactsAuthorizationProvider,
  UserScopeExamplesProvider,
];

export default serviceProviders;
