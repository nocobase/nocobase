/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { BlockList, isIP } from 'net';

const LOOPBACK = ['127.0.0.0/8', '::1/128'];

const normalize = (value: string) => value.trim().replace(/^::ffff:(?=\d+\.)/i, '');

function family(ip: string) {
  return isIP(ip) === 6 ? 'ipv6' : 'ipv4';
}

export type ClientIpResolver = (remoteAddress: string | undefined, forwardedFor: string) => string | null;

/**
 * X-Forwarded-For can be set by anyone, so it is only read when the connection comes from a trusted proxy, and then
 * from right to left up to the first address that is not a trusted proxy. Loopback is always trusted because the
 * official image puts nginx in front of the application on the same machine.
 *
 * Returns null when the visitor cannot be told apart from others. Callers must then skip the per-address limits,
 * otherwise one visitor could lock the form for everybody.
 */
export function createClientIpResolver(trustedProxies = ''): ClientIpResolver {
  const trusted = new BlockList();
  for (const item of [...LOOPBACK, ...trustedProxies.split(',')]) {
    const [address, prefix] = item.trim().split('/');
    if (!isIP(address)) {
      continue;
    }
    if (prefix === undefined) {
      trusted.addAddress(address, family(address));
    } else {
      trusted.addSubnet(address, Number(prefix), family(address));
    }
  }
  const isTrusted = (ip: string) => trusted.check(ip, family(ip));

  return (remoteAddress, forwardedFor) => {
    const remote = normalize(remoteAddress ?? '');
    if (!isIP(remote)) {
      return null;
    }
    if (!isTrusted(remote)) {
      return remote;
    }
    for (const item of forwardedFor.split(',').reverse()) {
      const ip = normalize(item);
      if (!isIP(ip)) {
        return null;
      }
      if (!isTrusted(ip)) {
        return ip;
      }
    }
    return null;
  };
}
