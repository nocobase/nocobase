/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Plugin } from '@nocobase/client';
import AuthPlugin from '@nocobase/plugin-auth/client';
import { authType } from '../constants';
import { Options } from './Options';
import { SigninPage } from './SigninPage';

type AuthClientPlugin = {
  registerType: (
    authType: string,
    options: { components: { SignInForm: unknown; AdminSettingsForm: unknown } },
  ) => void;
};

/**
 * v1 entry for the Email auth type. The verifier itself (form components,
 * provider settings, `emailOTP` resource) is contributed by
 * `@onetwosmall/plugin-verification-email`; this plugin only wires the
 * sign-in form and the authenticator settings into the auth plugin.
 */
export class PluginAuthEmailClient extends Plugin {
  async load() {
    const auth = this.app.pm.get(AuthPlugin) as unknown as AuthClientPlugin | undefined;
    if (!auth) {
      console.warn('auth-email: @nocobase/plugin-auth is required');
      return;
    }
    auth.registerType(authType, {
      components: {
        SignInForm: SigninPage,
        AdminSettingsForm: Options,
      },
    });
  }
}

export default PluginAuthEmailClient;
