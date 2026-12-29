import {
  defineAppConfig,
  envString,
  type AppConfigFactory,
} from '@nocobase/app-server/config';

export interface FoundationConfig {
  readonly partner?: {
    readonly code?: string;
  };
}

const PARTNER_CODE_PATTERN = /^NB[A-Z0-9]{6}$/iu;

/**
 * Deployment settings for `@nocobase/app-plugin-foundation`. Registered automatically by the server plugin; an
 * application needs no `server/config/foundation.ts` unless it overrides defaults or rules.
 */
export function defineFoundationConfig(): AppConfigFactory<FoundationConfig> {
  return defineAppConfig<FoundationConfig>({
    defaults: {},
    fields: {
      'partner.code': {
        type: 'string',
        public: true,
        description:
          'Referral code of the NocoBase partner who provides this application, such as NB12AB34.',
      },
    },
    env: {
      NOCOBASE_PARTNER_CODE: envString('partner.code', {
        required: false,
        description:
          'Referral code of the NocoBase partner who provides this application, such as NB12AB34. System settings › Edition and support adds it to its Customer Portal link.',
      }),
    },
    validate({ partner }, context) {
      // A mistyped code only leaves the partner out of the link, so it never keeps the application from starting.
      const code: unknown = partner?.code;
      if (
        code !== undefined &&
        code !== '' &&
        !(typeof code === 'string' && PARTNER_CODE_PATTERN.test(code.trim()))
      ) {
        context.warning(
          'partner.code',
          'Use the referral code from Customer Portal, NB and six letters or digits; this one is ignored.',
        );
      }
    },
  });
}
