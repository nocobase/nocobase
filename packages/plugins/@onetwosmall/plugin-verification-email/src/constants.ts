/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export const EMAIL_OTP_VERIFICATION_TYPE = 'email-otp';
export const PROVIDER_TYPE_SMTP = 'smtp';
/**
 * Verifier scenes this type is offered for: the email sign-in authenticator (owned by
 * `@onetwosmall/plugin-auth-email`) and the user-center verifier binding scene.
 */
export const VERIFIER_SCENES = ['auth-email', 'unbind-verifier'];
export const namespace = '@onetwosmall/plugin-verification-email';
