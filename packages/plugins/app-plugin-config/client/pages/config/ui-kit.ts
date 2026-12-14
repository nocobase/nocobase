/** The building blocks the page hands to registered section forms as `props.ui`. */
import type { ConfigSectionUIKit } from '@nocobase/app-client/config';

import { EntryDialog, NamedEntriesCard } from './entries.js';
import { DefaultSection, ItemList, ItemRowBlock } from './panel.js';

export const UI_KIT: ConfigSectionUIKit = {
  DefaultSection,
  NamedEntriesCard,
  EntryDialog,
  ItemList,
  ItemRow: ItemRowBlock,
};
