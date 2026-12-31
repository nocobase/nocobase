/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Context, Next } from '@nocobase/actions';
import type { Model } from '@nocobase/database';
import { LANGUAGES, SESSION_HEADER } from '../common/constants';
import { toPublicForm } from '../common/public-form';
import type { FieldErrorCode, OpenResult, SubmitResult, VisitorLocale } from '../common/types';
import { createRecord } from './create';
import { PublicFormV2Error } from './errors';
import type PluginPublicFormsV2Server from './plugin';
import { HOUR, MINUTE } from './rate-limiter';
import { createSession, readSession, verifyPassword } from './security';
import { optionsOf, parseSubmission, resolveRelations, toRecord } from './submission';

const REQUESTS_PER_MINUTE = 120;
const PASSWORD_WINDOW = 15 * MINUTE;
const PASSWORD_ATTEMPTS = 10;
const PASSWORD_ATTEMPTS_WITHOUT_IP = 100;
const UPLOADS_PER_HOUR = 60;
const UPLOADS_PER_HOUR_WITHOUT_IP = 1000;

export function createPublicActions(plugin: PluginPublicFormsV2Server) {
  const { app, forms, files, workflows } = plugin;

  const ipOf = (ctx: Context) => plugin.resolveIp(ctx.req.socket.remoteAddress, ctx.get('X-Forwarded-For'));

  async function throttle(ctx: Context) {
    const ip = ipOf(ctx);
    if (ip) {
      await plugin.limiter.hit(`request:${ip}`, REQUESTS_PER_MINUTE, MINUTE);
    }
    return ip;
  }

  function sessionOf(ctx: Context, form: Model) {
    const session = readSession(ctx.get(SESSION_HEADER), form.get('key'), form.get('secret'));
    if (!session) {
      throw new PublicFormV2Error('SESSION_EXPIRED', 'The session has expired');
    }
    return session;
  }

  /** An existing session is returned as it is, so reading a form again never extends its lifetime. */
  function opened(form: Model, session?: string): OpenResult {
    const published = forms.published(form);
    return {
      status: 'open',
      session: session ?? createSession(form.get('key'), form.get('secret'), form.get('sessionMinutes')),
      form: toPublicForm(form.get('title'), published, published.version),
    };
  }

  const bodyOf = (ctx: Context): Record<string, unknown> => {
    const { values } = ctx.action.params;
    return values && typeof values === 'object' && !Array.isArray(values) ? values : {};
  };

  /** The first language of the browser that is available. The names come from here, never from the request. */
  async function languageOf(ctx: Context): Promise<string> {
    const settings = await app.db.getRepository('systemSettings').findOne();
    const enabled: string[] = settings?.get('enabledLanguages') ?? [];
    const usual = enabled[0] || process.env.APP_LANG || 'en-US';
    return ctx.acceptsLanguages([...new Set([usual, ...enabled, ...LANGUAGES])]) || usual;
  }

  return {
    /** The texts of the page in the language of the browser, unless they are what the page was loaded with. */
    async locale(ctx: Context, next: Next) {
      await throttle(ctx);
      const lang = await languageOf(ctx);
      const body: VisitorLocale = { lang };
      if (ctx.action.params.current !== lang) {
        const { resources, antd } = (await app.localeManager.get(lang)) as Omit<VisitorLocale, 'lang'>;
        Object.assign(body, { resources, antd });
      }
      ctx.body = body;
      await next();
    },

    async open(ctx: Context, next: Next) {
      await throttle(ctx);
      const form = await forms.find(ctx.action.params.filterByTk);
      try {
        forms.published(form);
        const token = ctx.get(SESSION_HEADER);
        const isValid = !!token && !!readSession(token, form.get('key'), form.get('secret'));
        ctx.body =
          form.get('password') && !isValid
            ? ({ status: 'password', title: form.get('title') } satisfies OpenResult)
            : opened(form, isValid ? token : undefined);
      } catch (error) {
        if (!(error instanceof PublicFormV2Error) || error.code !== 'CLOSED') {
          throw error;
        }
        ctx.body = { status: 'closed' } satisfies OpenResult;
      }
      await next();
    },

    async unlock(ctx: Context, next: Next) {
      const ip = await throttle(ctx);
      const form = await forms.find(ctx.action.params.filterByTk);
      forms.published(form);
      const { password } = bodyOf(ctx);
      if (typeof password !== 'string' || !password || password.length > 200) {
        throw new PublicFormV2Error('WRONG_PASSWORD', 'Wrong password');
      }
      // Counted before the comparison so that parallel guesses cannot slip through.
      await plugin.limiter.hit(
        `password:${form.get('key')}:${ip ?? '-'}`,
        ip ? PASSWORD_ATTEMPTS : PASSWORD_ATTEMPTS_WITHOUT_IP,
        PASSWORD_WINDOW,
      );
      const stored: string | null = form.get('password');
      const render = (template: string) => app.environment.renderJsonTemplate(template);
      if (stored && !(await verifyPassword(password, stored, render))) {
        throw new PublicFormV2Error('WRONG_PASSWORD', 'Wrong password');
      }
      ctx.body = opened(form);
      await next();
    },

    async options(ctx: Context, next: Next) {
      await throttle(ctx);
      const form = await forms.find(ctx.action.params.filterByTk);
      const { definition, collection } = forms.published(form);
      sessionOf(ctx, form);
      ctx.body = await optionsOf(definition, collection, ctx.action.params);
      await next();
    },

    async upload(ctx: Context, next: Next) {
      const ip = await throttle(ctx);
      const form = await forms.find(ctx.action.params.filterByTk);
      const { definition } = forms.published(form);
      const session = sessionOf(ctx, form);
      const field = definition.fields.find((item) => item.name === ctx.action.params.field);
      if (!field?.file) {
        throw new PublicFormV2Error('INVALID_REQUEST', 'Invalid field');
      }
      await plugin.limiter.hit(
        `upload:${form.get('key')}:${ip ?? '-'}`,
        ip ? UPLOADS_PER_HOUR : UPLOADS_PER_HOUR_WITHOUT_IP,
        HOUR,
      );
      ctx.body = await files.upload(ctx, session, field, field.file);
      await next();
    },

    async submit(ctx: Context, next: Next) {
      const ip = await throttle(ctx);
      const form = await forms.find(ctx.action.params.filterByTk);
      const key: string = form.get('key');
      const { definition, view, collection, dataSource, version } = forms.published(form);
      const session = sessionOf(ctx, form);
      const body = bodyOf(ctx);
      if (body.version !== version) {
        throw new PublicFormV2Error('FORM_UPDATED', 'The form has been updated');
      }

      const { row, errors, ignored } = parseSubmission(definition, body.values, collection);
      const { values } = row;
      await resolveRelations(definition.fields, [row], collection, errors);
      rejectInvalid(errors);
      if (!values.size) {
        throw new PublicFormV2Error('SUBMIT_REJECTED', 'The submission is empty');
      }

      if (ip) {
        await plugin.limiter.hit(`submit:${key}:${ip}`, form.get('ipHourlyLimit'), HOUR);
      }
      await plugin.limiter.hit(`submit:${key}`, form.get('formHourlyLimit'), HOUR);

      const claimed: string[] = [];
      try {
        for (const field of definition.fields) {
          if (field.file && values.has(field.name)) {
            const tokens = values.get(field.name) as string[];
            const ids = await files.claim(session, field, field.file, tokens);
            if (!ids) {
              rejectInvalid({ [field.name]: 'FILE_UNAVAILABLE' });
            }
            claimed.push(...tokens);
            const isList = collection.model.associations[field.name].associationType === 'BelongsToMany';
            values.set(field.name, isList ? ids : ids?.[0]);
          }
        }
        const record = toRecord(definition.fields, row);
        if (await workflows.beforeCreate(ctx, dataSource, collection.name, structuredClone(record))) {
          const created = await createRecord(definition.fields, row, collection);
          app.logger.info('[public-forms-v2] submitted', { key, version, ignoredFields: ignored.length });
          await workflows.afterCreate(dataSource, created, collection.name, definition.workflows);
        } else {
          await files.release(claimed);
        }
      } catch (error) {
        await files.release(claimed);
        if (error instanceof PublicFormV2Error) {
          throw error;
        }
        // Validation and constraint messages can reveal existing data, so only the fact is reported.
        app.logger.error('[public-forms-v2] submission failed', { key, error });
        throw new PublicFormV2Error('SUBMIT_REJECTED', 'The submission was rejected');
      }
      ctx.body = { ok: true, success: view.success } satisfies SubmitResult;
      await next();
    },
  };
}

function rejectInvalid(errors: Record<string, FieldErrorCode>) {
  if (Object.keys(errors).length) {
    throw new PublicFormV2Error('INVALID_FIELDS', 'Some fields are invalid', errors);
  }
}
