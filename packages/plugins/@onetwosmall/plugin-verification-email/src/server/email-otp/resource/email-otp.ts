/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Context, Next } from '@nocobase/actions';
import dayjs from 'dayjs';
import { randomUUID } from 'crypto';
import { EmailOTPVerification } from '..';
import { namespace } from '../../../constants';
import PluginVerificationEmailServer from '../../plugin';

const CODE_STATUS_UNUSED = 0;
const CODE_STATUS_USED = 1;

/**
 * Per-IP budget for the OTP send endpoints. The per-receiver `resendInterval` only stops
 * repeats for the same address, so without an IP budget an attacker can rotate the recipient
 * and turn the anonymous `publicCreate` endpoint into an SMTP relay (quota / reputation abuse).
 * Override with `EMAIL_OTP_SEND_LIMIT_MAX` (default 60, `0` disables the per-IP budget) and
 * `EMAIL_OTP_SEND_LIMIT_WINDOW_SECONDS` (default 60). The budget is consumed only when a code is
 * actually sent, so retries rejected by `resendInterval` do not eat into it. Behind a reverse proxy
 * the app must trust it — see `EMAIL_OTP_TRUST_PROXY` — otherwise `ctx.ip` is the proxy address and
 * every client shares one budget.
 */
const SEND_LIMIT_MAX = Number(process.env.EMAIL_OTP_SEND_LIMIT_MAX || 60);
const SEND_LIMIT_ENABLED = Number.isFinite(SEND_LIMIT_MAX) && SEND_LIMIT_MAX > 0;
const SEND_LIMIT_WINDOW_MS = Number(process.env.EMAIL_OTP_SEND_LIMIT_WINDOW_SECONDS || 60) * 1000;

async function assertSendLimit(ctx: Context) {
  // `EMAIL_OTP_SEND_LIMIT_MAX=0` turns the per-IP budget off entirely.
  if (!SEND_LIMIT_ENABLED) {
    return;
  }
  const plugin = ctx.app.pm.get(PluginVerificationEmailServer);
  const counter = plugin?.emailOTPSendCounter;
  // The counter is assigned on `afterLoad`; if a request lands earlier, skip instead of blocking sign-in.
  if (!counter) {
    return;
  }
  const attempts = await counter.incr(`ip:${ctx.ip || 'unknown'}`, SEND_LIMIT_WINDOW_MS);
  if (attempts > SEND_LIMIT_MAX) {
    ctx.throw(429, {
      code: 'RateLimit',
      message: ctx.t('You are trying so frequently, please slow down', { ns: namespace }),
    });
  }
}

async function create(ctx: Context, next: Next) {
  const { action: actionName, verifier: verifierName } = ctx.action.params?.values || {};
  const verificationManager = ctx.app.pm.get('verification').verificationManager;
  const action = verificationManager.actions.get(actionName);
  if (!action) {
    return ctx.throw(400, 'Invalid action type');
  }
  if (!verifierName) {
    return ctx.throw(400, 'Invalid verifier');
  }
  const verifier = await ctx.db.getRepository('verifiers').findOne({
    filter: {
      name: verifierName,
    },
  });
  if (!verifier) {
    return ctx.throw(400, 'Invalid verifier');
  }
  const Verification = verificationManager.getVerification(verifier.verificationType);
  const verification = new Verification({
    ctx,
    verifier,
    options: verifier.options,
  }) as EmailOTPVerification;
  const provider = await verification.getProvider();
  if (!provider) {
    ctx.log.error(`[verification] no provider for action (${actionName}) provided`);
    return ctx.throw(500, 'Invalid provider');
  }
  const { boundInfo } = await verificationManager.getAndValidateBoundInfo(ctx, action, verification);
  const { uuid: receiver } = boundInfo;
  const record = await ctx.db.getRepository('otpRecords').findOne({
    filter: {
      action: actionName,
      receiver,
      createdAt: {
        $gt: dayjs().subtract(verification.resendInterval, 'second').toDate(),
      },
    },
    order: [['createdAt', 'DESC']],
  });
  if (record) {
    const seconds = dayjs(record.get('createdAt')).add(verification.resendInterval, 'second').diff(dayjs(), 'seconds');
    return ctx.throw(429, {
      code: 'RateLimit',
      message: ctx.t("Please don't retry in {{time}} seconds", { time: seconds, ns: namespace }),
    });
  }

  await assertSendLimit(ctx);
  const code = verification.generateCode();
  try {
    await provider.send(receiver, {
      code,
      expiresIn: verification.expiresIn,
    });
  } catch (error) {
    ctx.logger.error(error, { method: 'emailOTP.create' });
    switch (error.code) {
      case 'ECONNECTION':
        return ctx.throw(500, ctx.t('SMTP connection failed, please check SMTP settings', { ns: namespace }));
      case 'EAUTH':
        return ctx.throw(
          500,
          ctx.t('SMTP authentication failed, please check username and password', { ns: namespace }),
        );
      case 'InvalidReceiver':
        return ctx.throw(400, {
          code: 'InvalidReceiver',
          message: ctx.t('Not a valid email address, please re-enter', { ns: namespace }),
        });
      case 'RateLimit':
        return ctx.throw(429, ctx.t('You are trying so frequently, please slow down', { ns: namespace }));
      default:
        ctx.log.error(error);
        return ctx.throw(
          500,
          ctx.t('Verification send failed, please try later or contact to administrator', { ns: namespace }),
        );
    }
  }

  const result = await ctx.db.getRepository('otpRecords').create({
    values: {
      id: randomUUID(),
      action: actionName,
      receiver,
      code,
      expiresAt: Date.now() + (verification.expiresIn ?? 60) * 1000,
      status: CODE_STATUS_UNUSED,
      verifierName,
    },
  });

  ctx.body = {
    id: result.id,
    expiresAt: result.expiresAt,
    resendInterval: verification.resendInterval,
  };

  return next();
}

export default {
  name: 'emailOTP',
  actions: {
    create,
    publicCreate: create,
  },
};
