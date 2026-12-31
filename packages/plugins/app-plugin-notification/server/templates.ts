export * from '@nocobase/notification';
export {
  LegacyTemplateRegistryAdapter as NotificationTemplateRegistry,
  type NotificationTemplateDefinition,
  type NotificationKindDefinition,
} from './compat/template-registry.js';
export {
  notificationTemplateRegistryToken,
  notificationKindRegistryToken,
} from './tokens.js';
