import { NamespaceScope } from '@nocobase/i18n/client';
import { createElement, type ComponentType, type ReactElement } from 'react';

import { IN_APP_NOTIFICATION_CLIENT_NAMESPACE } from '../i18n.js';
import { InboxButton, type InboxButtonOptions } from './inbox-button.js';

/** Builds the header's inbox button for an inbox page at `path`, in the plugin's translation namespace. */
export function createInboxButton(options: InboxButtonOptions): ComponentType {
  function InboxHeaderButton(): ReactElement {
    return createElement(
      NamespaceScope,
      { ns: IN_APP_NOTIFICATION_CLIENT_NAMESPACE },
      createElement(InboxButton, options),
    );
  }
  return InboxHeaderButton;
}
