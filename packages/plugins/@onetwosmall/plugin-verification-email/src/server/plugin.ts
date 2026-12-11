/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Counter } from '@nocobase/cache';
import VerificationPlugin from '@nocobase/plugin-verification';
import { InstallOptions, Plugin } from '@nocobase/server';
import { tval } from '@nocobase/utils';
import { EMAIL_OTP_VERIFICATION_TYPE, PROVIDER_TYPE_SMTP, VERIFIER_SCENES, namespace } from '../constants';
import { EmailOTPProviderManager, EmailOTPVerification } from './email-otp';
import emailOTP from './email-otp/resource/email-otp';
import emailOTPProviders from './email-otp/resource/email-otp-providers';
import { SMTPProvider } from './email-otp/providers/smtp';

/**
 * Email-OTP verification plugin: owns the `email-otp` verification type (code
 * generation / verification / binding), the SMTP provider that delivers the
 * codes, and the `emailOTP` + `emailOTPProviders` resources the clients talk to.
 *
 * Sign-in itself lives in `@onetwosmall/plugin-auth-email`, which only consumes
 * the verifier through `verificationManager.verify()`.
 */
export class PluginVerificationEmailServer extends Plugin {
  emailOTPProviderManager = new EmailOTPProviderManager();
  emailOTPCounter: Counter;
  /** Throttles OTP sends per client IP; assigned on `afterLoad`. */
  emailOTPSendCounter: Counter;

  afterAdd() {
    // `ctx.ip` feeds the per-IP send budget; behind a reverse proxy it has to be opted in,
    // otherwise every client shares the proxy address (see README security notes).
    this.applyProxyTrustOption();
    this.app.on('afterLoad', async () => {
      this.emailOTPCounter = await this.app.cacheManager.createCounter(
        {
          name: 'emailOTPCounter',
          prefix: 'email-otp:attempts',
        },
        this.app.lockManager,
      );
      this.emailOTPSendCounter = await this.app.cacheManager.createCounter(
        {
          name: 'emailOTPSendCounter',
          prefix: 'email-otp:send',
        },
        this.app.lockManager,
      );
    });
  }

  /**
   * Opt-in reverse-proxy trust so `ctx.ip` resolves to the real client address instead of the
   * proxy. Only enable it (`EMAIL_OTP_TRUST_PROXY=1`) when the app really sits behind a proxy: with
   * trust on and no proxy in front, a forged `X-Forwarded-For` would let clients pick their own
   * rate-limit bucket. `EMAIL_OTP_TRUST_PROXY_HOPS` (default 1) bounds how many hops from the right
   * are trusted, so a spoofed left-most entry is not used.
   */
  private applyProxyTrustOption() {
    const flag = `${process.env.EMAIL_OTP_TRUST_PROXY || ''}`.toLowerCase();
    if (!['1', 'true', 'yes'].includes(flag)) {
      return;
    }
    const hops = Number(process.env.EMAIL_OTP_TRUST_PROXY_HOPS || 1);
    const maxIpsCount = Number.isFinite(hops) && hops > 0 ? hops : 1;
    const app = this.app as unknown as { proxy?: boolean; maxIpsCount?: number };
    app.proxy = true;
    app.maxIpsCount = maxIpsCount;
    this.app.logger.info(
      `verification-email: trusting ${maxIpsCount} reverse proxy hop(s) when resolving the client IP`,
    );
  }

  async load() {
    const verificationPlugin: VerificationPlugin = this.app.pm.get('verification');
    if (!verificationPlugin) {
      this.app.logger.warn('verification-email: @nocobase/plugin-verification is required');
      return;
    }

    // Register the SMTP provider before the verification type so an admin can
    // configure a verifier right after enabling the plugin.
    this.emailOTPProviderManager.registerProvider(PROVIDER_TYPE_SMTP, {
      title: tval('SMTP', { ns: namespace }),
      provider: SMTPProvider,
    });

    verificationPlugin.verificationManager.registerVerificationType(EMAIL_OTP_VERIFICATION_TYPE, {
      title: tval('Email OTP', { ns: namespace }),
      description: tval('Get one-time codes sent to your email to complete authentication requests.', {
        ns: namespace,
      }),
      bindingRequired: true,
      verification: EmailOTPVerification,
    });

    verificationPlugin.verificationManager.addSceneRule(
      (scene, verificationType) => VERIFIER_SCENES.includes(scene) && verificationType === EMAIL_OTP_VERIFICATION_TYPE,
    );

    // Define resources
    this.app.resourceManager.define(emailOTPProviders);
    this.app.resourceManager.define(emailOTP);

    this.app.acl.allow('emailOTP', 'create', 'loggedIn');
    this.app.acl.allow('emailOTP', 'publicCreate');
  }

  async install(options?: InstallOptions) {}

  async afterEnable() {}

  async afterDisable() {
    const verificationPlugin: VerificationPlugin = this.app.pm.get('verification');
    if (!verificationPlugin) {
      return;
    }
    // Check whether any verifiers of this type still exist
    const verifiers = await this.app.db.getRepository('verifiers').find({
      filter: {
        verificationType: [EMAIL_OTP_VERIFICATION_TYPE],
      },
    });
    if (verifiers && verifiers.length) {
      const names = verifiers.map((verifier) => verifier.get('name')).join(', ');
      throw new Error(
        `Cannot disable plugin ${this.name}: found verifiers still using '${EMAIL_OTP_VERIFICATION_TYPE}': ${names}. Please remove them first.`,
      );
    }
  }

  async remove() {}
}

export default PluginVerificationEmailServer;
