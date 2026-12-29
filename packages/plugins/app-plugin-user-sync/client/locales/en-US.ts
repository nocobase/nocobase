import type { LocaleResource } from '@nocobase/i18n';

const enUS = {};

/**
 * English is the source of truth for this plugin's locale shape.
 */
export type UserSyncResource = LocaleResource<typeof enUS>;

export default enUS;
