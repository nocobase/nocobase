/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Context, Next } from '@nocobase/actions';
import { serverRequest } from '@nocobase/utils';

import Application from '@nocobase/server';
import axios from 'axios';
import { renderRequestTemplate, resolveRequestTarget, templateResolver } from '../request-template';
import { TLSSocket } from 'node:tls';
import CustomRequestPlugin from '../plugin';

function toJSON(value) {
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch (error) {
      return value;
    }
  }
  return value;
}

function removeHeader(headers: Record<string, unknown>, lowerCaseName: string) {
  for (const name of Object.keys(headers)) {
    if (name.toLowerCase() === lowerCaseName) delete headers[name];
  }
}

const arrayToObject = (arr: { name: string; value: string }[]) => {
  return arr.reduce((acc, cur) => {
    acc[cur.name] = cur.value;
    return acc;
  }, {});
};

const omitNullAndUndefined = (obj: any) => {
  return Object.keys(obj).reduce((acc, cur) => {
    if (obj[cur] !== null && typeof obj[cur] !== 'undefined') {
      acc[cur] = obj[cur];
    }
    return acc;
  }, {});
};

const CurrentUserVariableRegExp = /{{\s*(?:ctx\.)?(currentUser[^}]+)\s*}}/g;

const getCurrentUserAppends = (str: string, user) => {
  const matched = str.matchAll(CurrentUserVariableRegExp);
  return Array.from(matched)
    .map((item) => {
      const keys = item?.[1].split('.') || [];
      const appendKey = keys[1];
      if (keys.length > 2 && !Reflect.has(user || {}, appendKey)) {
        return appendKey;
      }
    })
    .filter(Boolean);
};

export const getParsedValue = (value: unknown, variables: Record<string, unknown>) =>
  renderRequestTemplate(value, templateResolver(variables));

const getRequestBaseURL = (ctx: Context) => {
  if (process.env.APP_PUBLIC_ORIGIN) {
    return new URL(process.env.APP_PUBLIC_ORIGIN).origin;
  }

  // Resolve local API calls against our listener without trusting incoming Host or forwarded headers.
  const socket = ctx.req.socket;
  if (socket.localPort && socket.localAddress) {
    const host = socket.localAddress.includes(':') ? `[${socket.localAddress}]` : socket.localAddress;
    return new URL(`${socket instanceof TLSSocket ? 'https' : 'http'}://${host}:${socket.localPort}`).origin;
  }
};

export async function send(this: CustomRequestPlugin, ctx: Context, next: Next) {
  const resourceName = ctx.action.resourceName;
  const { filterByTk, values = {} } = ctx.action.params;
  const { currentRecord = {}, $nForm, $nSelectedRecord, vars, options: runtimeOptions } = values;

  if (
    typeof filterByTk !== 'string' ||
    !filterByTk ||
    (runtimeOptions != null &&
      (typeof runtimeOptions !== 'object' || Array.isArray(runtimeOptions) || Object.keys(runtimeOptions).length > 0))
  ) {
    return ctx.throw(400, ctx.t('Invalid custom request inputs', { ns: 'action-custom-request' }));
  }

  // root role has all permissions
  if (ctx.state.currentRole !== 'root') {
    const schemaRoleRepo = ctx.db.getRepository('uiButtonSchemasRoles');
    const customRequestRoleRepo = ctx.db.getRepository('customRequestsRoles');

    const schemaRoles = await schemaRoleRepo.find({
      filter: {
        uid: filterByTk,
      },
    });

    const customRequestRoles = await customRequestRoleRepo.find({
      filter: {
        customRequestKey: filterByTk,
      },
    });

    const roleRows = [...schemaRoles, ...customRequestRoles];
    if (roleRows.length) {
      if (!roleRows.some((item) => ctx.state.currentRoles.includes(item.roleName))) {
        return ctx.throw(
          403,
          ctx.t('You do not have permission to access this custom request', { ns: 'action-custom-request' }),
        );
      }
    }
  }
  const repo = ctx.db.getRepository(resourceName);
  const requestConfig = await repo.findOne({
    filter: {
      key: filterByTk,
    },
  });

  if (!requestConfig) {
    ctx.throw(404, 'request config not found');
  }

  ctx.withoutDataWrapping = true;
  const {
    dataSourceKey,
    collectionName,
    url,
    headers = [],
    params = [],
    data = {},
    method,
    timeout,
    responseType,
    auth,
  } = requestConfig.options || {};
  if (!url) {
    return ctx.throw(400, ctx.t('Please configure the request settings first', { ns: 'action-custom-request' }));
  }
  let currentRecordValues = {};
  if (collectionName && typeof currentRecord.id !== 'undefined') {
    const app = ctx.app as Application;
    const dataSource = app.dataSourceManager.get(dataSourceKey || 'main');
    const recordRepo = dataSource.collectionManager.getRepository(collectionName);
    currentRecordValues =
      (
        await recordRepo.findOne({
          filterByTk: currentRecord.id,
        })
      )?.toJSON() || {};
  }

  let currentUser = ctx.auth.user;

  const userAppends = getCurrentUserAppends(
    JSON.stringify(url) + JSON.stringify(headers) + JSON.stringify(params) + JSON.stringify(data),
    ctx.auth.user,
  );
  if (userAppends.length) {
    currentUser =
      (
        await ctx.db.getRepository('users').findOne({
          filterByTk: ctx.auth.user.id,
          appends: userAppends,
        })
      )?.toJSON() || {};
  }

  const serverVariables = {
    currentUser: currentUser?.toJSON?.() ?? currentUser,
    currentTime: new Date().toISOString(),
    $env: { ...ctx.app.environment.getVariables() },
  };
  const variables = {
    ...serverVariables,
    currentRecord: { ...currentRecordValues, ...currentRecord.data },
    $nForm,
    $nSelectedRecord,
  };
  const origin = getRequestBaseURL(ctx);
  let destination: ReturnType<typeof resolveRequestTarget>;
  try {
    destination = resolveRequestTarget(
      url,
      origin,
      ctx.app.environment.getNonSecretVariables(),
      templateResolver({ ...variables, $env: undefined }, vars),
    );
  } catch {
    return ctx.throw(400, ctx.t('Invalid configured request target', { ns: 'action-custom-request' }));
  }
  const apiPath = (ctx.app.resourceManager.options.prefix || process.env.API_BASE_PATH || '/api').replace(/\/+$/, '');
  const isAppApi = (target: URL) =>
    (target.protocol === 'http:' || target.protocol === 'https:') &&
    target.origin === origin &&
    (target.pathname === apiPath || target.pathname.startsWith(`${apiPath}/`));

  const { target } = destination;
  const localApi = isAppApi(target);
  const token = localApi ? ctx.getBearerToken() : undefined;
  const resolveBusiness = templateResolver({ ...variables, $nToken: token }, vars);
  const resolveHeader = templateResolver({ ...serverVariables, $nToken: token });
  const configuredHeaders = omitNullAndUndefined(
    renderRequestTemplate(arrayToObject(headers), (key, fallback) => {
      if (
        !['$env', '$nToken', 'currentUser', 'currentTime'].includes(key.split('.')[0]) &&
        !key.startsWith('ctx.currentUser.')
      ) {
        ctx.throw(400, ctx.t('Request headers must use server-side values', { ns: 'action-custom-request' }));
      }
      return resolveHeader(key, fallback);
    }),
  );
  // Let the HTTP client derive Host from the verified URL for requests carrying the user's credentials.
  if (token) removeHeader(configuredHeaders, 'host');
  const hasAuthorization = Object.keys(configuredHeaders).some((name) => name.toLowerCase() === 'authorization');
  const axiosRequestConfig = {
    url: destination.url,
    baseURL: origin,
    method,
    timeout,
    responseType,
    auth,
    headers: {
      ...(token && !hasAuthorization && { Authorization: 'Bearer ' + token }),
      ...(localApi && ctx.state.currentRole && { 'X-Role': ctx.state.currentRole }),
      ...(localApi && ctx.auth.authenticator?.name && { 'X-Authenticator': ctx.auth.authenticator.name }),
      ...(localApi && ctx.get('X-App') && { 'X-App': ctx.app.name }),
      ...configuredHeaders,
    },
    params: renderRequestTemplate(arrayToObject(params), resolveBusiness),
    data: renderRequestTemplate(toJSON(data), resolveBusiness),
  };

  // A redirect can replay the body as well as the headers. Keep requests with explicit token templates inside the API.
  const usesTokenTemplate = token && JSON.stringify([headers, params, data]).includes('$nToken');
  this.logger.info(`custom-request:send:${filterByTk} request`);
  try {
    const res = await serverRequest(axiosRequestConfig, (nextUrl, nextHeaders) => {
      if (nextUrl.origin !== target.origin) {
        throw new Error(
          ctx.t('Cannot redirect a custom request to a different origin', { ns: 'action-custom-request' }),
        );
      }
      if (!token || isAppApi(nextUrl)) return;
      if (usesTokenTemplate) {
        throw new Error(
          ctx.t('Cannot redirect a request containing the user token outside the API', { ns: 'action-custom-request' }),
        );
      }
      if (!hasAuthorization) removeHeader(nextHeaders, 'authorization');
    });
    this.logger.info(`custom-request:send:${filterByTk} success`);
    ctx.body = res.data;
    if (res.headers['content-disposition']) {
      ctx.set('Content-Disposition', res.headers['content-disposition']);
    }
  } catch (err) {
    if (axios.isAxiosError(err)) {
      ctx.status = err.response?.status || 500;
      ctx.body = err.response?.data || { message: err.message };
      this.logger.error(
        `custom-request:send:${filterByTk} error. status: ${ctx.status}, body: ${
          typeof ctx.body === 'string' ? ctx.body : JSON.stringify(ctx.body)
        }`,
      );
    } else {
      this.logger.error(`custom-request:send:${filterByTk} error. status: ${ctx.status}, message: ${err.message}`);
      ctx.throw(500, err?.message);
    }
  }

  return next();
}
