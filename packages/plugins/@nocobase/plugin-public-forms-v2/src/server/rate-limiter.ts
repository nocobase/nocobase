/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Counter } from '@nocobase/cache';
import { PublicFormV2Error } from './errors';

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;

export class RateLimiter {
  constructor(private readonly counter: Counter) {}

  private bucket(key: string, windowMs: number) {
    return `${key}:${Math.floor(Date.now() / windowMs)}`;
  }

  /** Counts one attempt and rejects it when the limit of the current window is exceeded. */
  async hit(key: string, limit: number, windowMs: number) {
    if ((await this.counter.incr(this.bucket(key, windowMs), windowMs)) > limit) {
      throw new PublicFormV2Error('TOO_MANY_REQUESTS', 'Too many requests');
    }
  }

  /** Rejects when the limit was already reached, without counting an attempt. */
  async check(key: string, limit: number, windowMs: number) {
    if ((await this.counter.get(this.bucket(key, windowMs))) >= limit) {
      throw new PublicFormV2Error('TOO_MANY_REQUESTS', 'Too many requests');
    }
  }
}
