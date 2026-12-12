/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Context, Next } from '@nocobase/actions';
import { parse, serverRequest } from '@nocobase/utils';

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

// These transport options can change the endpoint or bypass the redirect checks. Do not silently drop saved values.
const unsupportedTransport = [
  'adapter',
  'transport',
  'socketPath',
  'httpAgent',
  'httpsAgent',
  'lookup',
  'beforeRedirect',
  'http2Options',
  'transformRequest',
];

function isLoginCredential(name: string) {
  return /^(?:authorization|api[-_]?key|(?:access[-_]?|refresh[-_]?|id[-_]?)?token)$/i.test(name);
}

function isProtectedHeader(name: string) {
  return (
    /^(?:cookie2?|host|forwarded|x-forwarded-.*|x-app|x-role|x-authenticator|connection|content-length|transfer-encoding|(?:x-)?(?:token|signature))$/i.test(
      name,
    ) ||
    /(?:^|[-_])(?:auth(?:entication|orization)?|api[-_]?key|secret|credentials?|access[-_]?token|refresh[-_]?token|id[-_]?token)(?:$|[-_])/i.test(
      name,
    )
  );
}

function isCredentialQuery(name: string) {
  return isProtectedHeader(name) || /(?:^|[-_])(?:token|signature)(?:$|[-_])/i.test(name);
}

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
    appends,
    url,
    headers = [],
    params = [],
    data = {},
    baseURL,
    allowAbsoluteUrls,
    ...savedOptions
  } = requestConfig.options || {};
  if (!url) {
    return ctx.throw(400, ctx.t('Please configure the request settings first', { ns: 'action-custom-request' }));
  }
  if (
    unsupportedTransport.some((key) => savedOptions[key] != null) ||
    (savedOptions.httpVersion != null && Number(savedOptions.httpVersion) !== 1)
  ) {
    return ctx.throw(400, ctx.t('Unsupported saved custom request transport', { ns: 'action-custom-request' }));
  }
  const bodyTemplate = toJSON(data);
  const templateKeys: string[] = parse([url, headers, params, bodyTemplate]).parameters.map(({ key }) => key);
  let currentRecordValues = {};
  if (collectionName && typeof currentRecord.id !== 'undefined') {
    // Older clients supplied association paths separately. Only load associations referenced by a saved template.
    const recordPaths = templateKeys
      .filter((key) => key.startsWith('currentRecord.'))
      .map((key) => key.slice('currentRecord.'.length));
    const associations = appends ?? currentRecord.appends ?? [];
    if (
      (!dataSourceKey && currentRecord.dataSourceKey && currentRecord.dataSourceKey !== 'main') ||
      (!appends &&
        (!Array.isArray(associations) ||
          associations.some(
            (name: string) =>
              typeof name !== 'string' || !recordPaths.some((path) => path === name || path.startsWith(name + '.')),
          )))
    ) {
      return ctx.throw(
        400,
        ctx.t('Configure the record data source and associations on the saved request', {
          ns: 'action-custom-request',
        }),
      );
    }
    const app = ctx.app as Application;
    const dataSource = app.dataSourceManager.get(dataSourceKey || 'main');
    const recordRepo = dataSource.collectionManager.getRepository(collectionName);
    currentRecordValues =
      (
        await recordRepo.findOne({
          filterByTk: currentRecord.id,
          appends: associations,
        })
      )?.toJSON() || {};
  }

  let currentUser = ctx.auth.user;

  const userAppends = templateKeys
    .map((key) => /^(?:ctx\.)?currentUser\.([^.]+)\./.exec(key)?.[1])
    .filter((name) => name && !Reflect.has(currentUser || {}, name));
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
      baseURL,
      allowAbsoluteUrls,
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
  const configuredHeaders = Object.create(null) as Record<string, string>;
  // The header name belongs to the saved configuration. Business input can fill its value only.
  const resolveServerValue = (key: string, fallback?: string) => {
    if (
      !['$env', '$nToken', 'currentUser', 'currentTime'].includes(key.split('.')[0]) &&
      !key.startsWith('ctx.currentUser.')
    ) {
      ctx.throw(400, ctx.t('Request headers must use server-side values', { ns: 'action-custom-request' }));
    }
    return resolveHeader(key, fallback);
  };
  for (const { name, value } of headers) {
    const headerName = String(renderRequestTemplate(name, resolveServerValue)).trim();
    const headerValue = renderRequestTemplate(
      value,
      isProtectedHeader(headerName) ? resolveServerValue : resolveBusiness,
    );
    if (headerValue != null) configuredHeaders[headerName] = String(headerValue);
  }
  // Let the HTTP client derive Host from the verified URL for requests carrying the user's credentials.
  if (token) removeHeader(configuredHeaders, 'host');
  const hasAuthorization = Object.keys(configuredHeaders).some((name) => name.toLowerCase() === 'authorization');
  const axiosRequestConfig = {
    ...savedOptions,
    url: destination.url,
    baseURL: origin,
    headers: {
      ...(token && !hasAuthorization && { Authorization: 'Bearer ' + token }),
      ...(localApi && ctx.state.currentRole && { 'X-Role': ctx.state.currentRole }),
      ...(localApi && ctx.auth.authenticator?.name && { 'X-Authenticator': ctx.auth.authenticator.name }),
      ...(localApi && ctx.get('X-App') && { 'X-App': ctx.app.name }),
      ...configuredHeaders,
    },
    params: renderRequestTemplate(arrayToObject(params), resolveBusiness),
    data: renderRequestTemplate(bodyTemplate, resolveBusiness),
  };

  // A redirect can replay the body as well as the headers. Keep requests with explicit token templates inside the API.
  const usesTokenTemplate = token && templateKeys.includes('$nToken');
  // Unlike headers, a credential embedded in a query cannot be reliably removed from a service's redirect URL.
  const credentialQuery =
    Array.from(target.searchParams.keys()).some(isCredentialQuery) ||
    Object.keys(axiosRequestConfig.params).some(isCredentialQuery) ||
    params.some(({ value }) => /{{\s*\$(?:env\.|nToken\s*})/.test(String(value)));
  this.logger.info(`custom-request:send:${filterByTk} request`);
  try {
    const res = await serverRequest(axiosRequestConfig, (nextUrl, nextHeaders, nextRequest) => {
      if (nextUrl.origin !== target.origin) {
        // Headers may contain arbitrary vendor credentials. Carry none of them to a different origin.
        // A 307/308 can also replay a body, even for GET. A POST rewritten to GET has already dropped its body.
        const body = axiosRequestConfig.data;
        const hasBody = body != null && body !== '' && (typeof body !== 'object' || Object.keys(body).length > 0);
        const droppedBody =
          nextRequest.method === 'GET' && !['GET', 'HEAD'].includes((savedOptions.method || 'GET').toUpperCase());
        // A service can issue a signed download URL. Block explicit login credentials on each new destination.
        const nextHasCredentials = Array.from(nextUrl.searchParams.keys()).some(isLoginCredential);
        if (
          (hasBody && !droppedBody) ||
          credentialQuery ||
          nextHasCredentials ||
          nextUrl.username ||
          nextUrl.password
        ) {
          throw new Error(
            ctx.t('Cannot forward custom request credentials or body to another origin', {
              ns: 'action-custom-request',
            }),
          );
        }
        for (const name of Object.keys(nextHeaders)) delete nextHeaders[name];
        delete nextRequest.auth;
        return;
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
