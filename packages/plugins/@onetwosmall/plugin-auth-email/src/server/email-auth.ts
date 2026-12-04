/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { AuthConfig, BaseAuth } from '@nocobase/auth';
import { Model } from '@nocobase/database';
import { AuthModel } from '@nocobase/plugin-auth';
import VerificationPlugin from '@nocobase/plugin-verification';
import { EMAIL_OTP_VERIFICATION_TYPE, EMAIL_SIGN_IN_ACTION, namespace } from '../constants';

export class EmailAuth extends BaseAuth {
  constructor(config: AuthConfig) {
    const { ctx } = config;
    super({
      ...config,
      userCollection: ctx.db.getCollection('users'),
    });
  }

  /**
   * Verifier configured on the authenticator, resolved before any verification work starts.
   * It must exist and be of the `email-otp` type: `auth:signIn:email` is registered without a
   * scene, so `verificationManager.validateAndGetVerifier` looks the verifier up by name only.
   * Without this check a mis-configured authenticator (or a disabled verification plugin) ends
   * up throwing from `new Verification(...)` and surfaces as a 500.
   */
  private async getEmailVerifier() {
    const ctx = this.ctx;
    const verifierName: string | undefined = this.options.public?.verifier;
    if (!verifierName) {
      return null;
    }
    const verifier = await ctx.db.getRepository('verifiers').findOne({
      filter: {
        name: verifierName,
      },
    });
    if (!verifier || verifier.get('verificationType') !== EMAIL_OTP_VERIFICATION_TYPE) {
      return null;
    }
    return verifier;
  }

  async validate() {
    const ctx = this.ctx;
    const verificationPlugin: VerificationPlugin = ctx.app.pm.get('verification');
    if (!verificationPlugin) {
      ctx.log.error('auth-email: @nocobase/plugin-verification is required', {
        method: 'validate',
      });
      ctx.throw(500);
    }

    const verifier = await this.getEmailVerifier();
    if (!verifier) {
      ctx.throw(400, ctx.t('Email verifier is not configured or invalid', { ns: namespace }));
    }

    let user: Model | undefined;
    // 发送验证码使用的是 'auth:signIn:email'，但登录请求走 /api/auth:signIn
    // 临时将 ctx.action.actionName 改为 'signIn:email'，并设置 params.values.action 为 'auth:signIn:email'
    ctx.action.mergeParams({
      values: {
        verifier: verifier.name,
        action: EMAIL_SIGN_IN_ACTION,
      },
    });
    const originalActionName = ctx.action.actionName;
    try {
      ctx.action.actionName = 'signIn:email';
      await verificationPlugin.verificationManager.verify(ctx, async () => {
        const {
          values: { uuid: email },
        } = ctx.action.params;
        try {
          // History data compatible processing
          user = await this.userRepository.findOne({
            filter: { email },
          });
          if (user) {
            await this.authenticator.addUser(user, {
              through: {
                uuid: email,
              },
            });
            return;
          }
          // New data
          const { autoSignup } = this.authenticator.options?.public || {};
          const authenticator = this.authenticator as AuthModel;
          if (autoSignup) {
            user = await authenticator.findOrCreateUser(email, {
              nickname: email,
              email,
            });
            return;
          }
          user = await authenticator.findUser(email);
          if (!user) {
            // Same message for "unknown email" and "wrong code" so the endpoint cannot be used
            // to enumerate registered addresses.
            throw new Error(ctx.t('Invalid email or verification code', { ns: namespace }));
          }
        } catch (err) {
          ctx.log.error(err, { method: 'validate' });
          throw new Error(err.message);
        }
      });
    } finally {
      ctx.action.actionName = originalActionName;
    }
    return user;
  }
}
