import type { LocaleResource } from '@nocobase/i18n';

import accessEnUS from '../../shared/locales/access.en-US.js';
import notificationsEnUS from '../../shared/locales/notifications.en-US.js';

/** What a field's value violates, by the `reason` of its field violation (`server/documents/fields.ts`). */
const validation = {
  MAX_LENGTH: 'Enter at most {{limit}} characters.',
  MIN_LENGTH: 'Enter at least {{limit}} characters.',
  MAXIMUM: 'Enter a value of at most {{limit}}.',
  MINIMUM: 'Enter a value of at least {{limit}}.',
  EXCLUSIVE_MAXIMUM: 'Enter a value less than {{limit}}.',
  EXCLUSIVE_MINIMUM: 'Enter a value greater than {{limit}}.',
  MAX_ITEMS: 'Choose at most {{limit}} items.',
  MIN_ITEMS: 'Choose at least {{limit}} items.',
  PATTERN: 'The value is not in the expected format.',
  ENUM: 'Choose one of the available options.',
  TYPE: 'Enter a value of the expected type.',
  REQUIRED: 'This field is required.',
  INVALID: 'Enter a valid value.',
  FIELD_OUT_OF_SCOPE: 'Select an active person in the allowed range.',
  UNAVAILABLE: 'The related record is unavailable or you cannot read it.',
  NOT_WRITABLE: 'This field cannot be changed here.',
  COLUMNS_UNREADABLE: 'You cannot read every column this field needs.',
};

const enUS: typeof accessEnUS &
  typeof notificationsEnUS & { readonly validation: typeof validation } = {
  ...accessEnUS,
  ...notificationsEnUS,
  validation,
};

export type ApprovalFlowsResource = LocaleResource<typeof enUS>;

export default enUS;
