import {
  ApiError,
  apiErrorHandler,
  type ApiLocalizedMessage,
} from '@nocobase/app-server/router';
import { getRequestLocale, getRequestTranslator } from '@nocobase/i18n/server';
import type { Context, ErrorHandler } from 'hono';

import messages from './locales/en-US.js';

const NAMESPACE = '@nocobase/app-plugin-department';

type KnownReason = keyof typeof messages.errors;

function isKnownReason(reason: string): reason is KnownReason {
  return Object.hasOwn(messages.errors, reason);
}

/** The reason in the request's language; a router mounted without the i18n middleware answers in English. */
function localize(context: Context, reason: KnownReason): ApiLocalizedMessage {
  try {
    const locale = getRequestLocale(context);
    if (locale)
      return {
        locale,
        message: getRequestTranslator(context, NAMESPACE)(`errors.${reason}`),
      };
  } catch {
    // Without the middleware there is no translator to ask.
  }
  return { locale: 'en-US', message: messages.errors[reason] };
}

export const handleError: ErrorHandler = (error, context) => {
  if (
    error instanceof ApiError &&
    error.domain === 'department' &&
    isKnownReason(error.reason)
  ) {
    const { locale, message } = localize(context, error.reason);
    const chain = error.metadata?.chain;
    return apiErrorHandler(
      new ApiError({
        reason: error.reason,
        status: error.status,
        httpStatus: error.code,
        domain: error.domain,
        message: messages.errors[error.reason],
        metadata: error.metadata,
        localizedMessage: {
          locale,
          message: Array.isArray(chain)
            ? `${message} ${chain.join(' → ')}`
            : message,
        },
      }),
      context,
    );
  }
  return apiErrorHandler(error, context);
};
