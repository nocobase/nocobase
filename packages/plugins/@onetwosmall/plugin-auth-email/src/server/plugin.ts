/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import VerificationPlugin from '@nocobase/plugin-verification';
import { InstallOptions, Plugin } from '@nocobase/server';
import { tval } from '@nocobase/utils';
import { EMAIL_SIGN_IN_ACTION, authType, namespace } from '../constants';
import { EmailAuth } from './email-auth';

/**
 * Email sign-in plugin: registers the `Email` auth type only.
 *
 * The one-time code is verified through the verifier configured on the
 * authenticator, so the `email-otp` verification type and the SMTP provider
 * live in `@onetwosmall/plugin-verification-email`. This plugin just declares
 * the sign-in action the verifier is scoped to and consumes the verifier
 * through `verificationManager.verify()`.
 */
export class PluginAuthEmailServer extends Plugin {
  async load() {
    const verificationPlugin: VerificationPlugin = this.app.pm.get('verification');
    if (!verificationPlugin) {
      this.app.logger.warn('auth-email: @nocobase/plugin-verification is required');
      return;
    }
    // Register email signIn action with unique key to avoid overriding other plugins
    verificationPlugin.verificationManager.registerAction(EMAIL_SIGN_IN_ACTION, {
      manual: true,
      getBoundInfoFromCtx: (ctx) => {
        return ctx.action.params.values || {};
      },
    });

    this.app.authManager.registerTypes(authType, {
      auth: EmailAuth,
      title: tval('Email', { ns: namespace }),
    });
  }

  async install(options?: InstallOptions) {}

  async afterEnable() {}

  async remove() {}
}

export default PluginAuthEmailServer;
