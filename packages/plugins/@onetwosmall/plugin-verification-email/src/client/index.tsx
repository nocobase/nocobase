/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Plugin } from '@nocobase/client';
import { EMAIL_OTP_VERIFICATION_TYPE, PROVIDER_TYPE_SMTP } from '../constants';
import { emailOTPVerificationOptions } from './email-otp';
import { EmailOTPProviderManager } from './email-otp/provider-manager';
import { SMTPSettings } from './email-otp/providers/SMTPSettings';

type VerificationClientPlugin = {
  verificationManager: {
    registerVerificationType: (type: string, options: unknown) => void;
  };
};

export class PluginVerificationEmailClient extends Plugin {
  emailOTPProviderManager = new EmailOTPProviderManager();

  async load() {
    const verification = this.app.pm.get('verification') as unknown as VerificationClientPlugin | undefined;
    if (!verification) {
      console.warn('verification-email: @nocobase/plugin-verification is required');
      return;
    }

    verification.verificationManager.registerVerificationType(EMAIL_OTP_VERIFICATION_TYPE, emailOTPVerificationOptions);
    this.emailOTPProviderManager.registerProvider(PROVIDER_TYPE_SMTP, {
      components: {
        AdminSettingsForm: SMTPSettings,
      },
    });
  }
}

export default PluginVerificationEmailClient;
