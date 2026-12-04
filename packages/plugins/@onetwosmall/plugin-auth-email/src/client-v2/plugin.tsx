/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Plugin } from '@nocobase/client-v2';
import PluginAuthClientV2 from '@nocobase/plugin-auth/client-v2';
import { authType } from '../constants';

/**
 * v2 entry for the Email auth type.
 *
 * Only the sign-in form and the authenticator settings form are registered
 * here — the email-OTP verification form, the SMTP provider settings and the
 * `emailOTP` resource come from `@onetwosmall/plugin-verification-email`.
 */
export class PluginAuthEmailClientV2 extends Plugin {
  async load() {
    const authPlugin = this.app.pm.get(PluginAuthClientV2);
    if (!authPlugin) {
      console.warn('auth-email: @nocobase/plugin-auth is required');
      return;
    }
    authPlugin.registerType(authType, {
      signInFormLoader: () => import('./forms/EmailSignInForm'),
      adminSettingsFormLoader: () => import('./forms/EmailAuthAdminSettings'),
    });
  }
}

export default PluginAuthEmailClientV2;
