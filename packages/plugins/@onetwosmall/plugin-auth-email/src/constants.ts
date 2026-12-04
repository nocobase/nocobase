/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export const authType = 'Email';
/** Verification type the sign-in flow consumes (provided by `@onetwosmall/plugin-verification-email`). */
export const EMAIL_OTP_VERIFICATION_TYPE = 'email-otp';
/** Action id the email OTP is issued/verified for. Registered in `server/plugin.ts`. */
export const EMAIL_SIGN_IN_ACTION = 'auth:signIn:email';
export const namespace = '@onetwosmall/plugin-auth-email';
