/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Plugin } from '@nocobase/client-v2';
import PluginVerificationClientV2 from '@nocobase/plugin-verification/client-v2';
import { EMAIL_OTP_VERIFICATION_TYPE, PROVIDER_TYPE_SMTP } from '../constants';
import { EmailOTPProviderManager } from './email-otp-provider-manager';
import { emailOTPVerificationOptions, smtpProviderOptions } from './otp-email';

/**
 * v2 entry for the Email-OTP verification plugin.
 *
 * - Registers the `email-otp` verification type with the v2 verification
 *   plugin so verifiers of this type can be configured and bound.
 * - Registers the SMTP email provider used to deliver the codes.
 *
 * The v2 verification manager exposes `emailOTPProviderManager` to downstream
 * plugins, mirroring the v1 surface.
 */
export class PluginVerificationEmailClientV2 extends Plugin {
  emailOTPProviderManager = new EmailOTPProviderManager();

  async load() {
    const verificationPlugin = this.app.pm.get(PluginVerificationClientV2);
    if (!verificationPlugin) {
      console.warn('verification-email: @nocobase/plugin-verification is required');
      return;
    }

    verificationPlugin.verificationManager.registerVerificationType(
      EMAIL_OTP_VERIFICATION_TYPE,
      emailOTPVerificationOptions,
    );

    this.emailOTPProviderManager.registerProvider(PROVIDER_TYPE_SMTP, smtpProviderOptions);
  }
}

export default PluginVerificationEmailClientV2;
