export type {
  ConfigItemView,
  ConfigListMeta,
  ConfigNamedEntryFieldView,
  ConfigNamedEntryGroupView,
  ConfigNamedEntryVariantView,
  ConfigSectionMetaView,
} from './routes/schemas.js';
export { default } from './plugin.js';
export {
  removeConfigStoreEntry,
  renameConfigStoreEntry,
  type ConfigStoreMigrationResult,
  type RenameConfigStoreEntryOptions,
} from './migration.js';
