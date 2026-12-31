import { z } from 'zod';
import type {
  NotificationTemplateContent,
  NotificationTemplatePreview,
  NotificationTemplateText,
  NotificationTemplateView,
} from '../../shared/templates.js';

export const templateParams: z.ZodObject<{ templateId: z.ZodString }> =
  z.object({ templateId: z.string().min(1).max(200) });
export const templateQuery: z.ZodObject<{
  search: z.ZodOptional<z.ZodString>;
  category: z.ZodOptional<z.ZodString>;
  channel: z.ZodOptional<z.ZodString>;
}> = z.object({
  search: z.string().max(200).optional(),
  category: z.string().max(200).optional(),
  channel: z.string().max(200).optional(),
});
export const kindChannelQuery: z.ZodObject<{
  channelType: z.ZodOptional<z.ZodString>;
}> = z.object({
  channelType: z.string().min(1).max(64).optional().meta({
    description:
      'A channel type declared by this kind, such as email. Channel-specific editions default to the first declared type.',
  }),
});
export const previewInput: z.ZodObject<
  {
    locale: z.ZodString;
    channelType: z.ZodOptional<z.ZodString>;
    previewChannelType: z.ZodOptional<z.ZodString>;
    draft: z.ZodOptional<
      z.ZodObject<
        {
          title: z.ZodOptional<z.ZodString>;
          body: z.ZodOptional<z.ZodString>;
        },
        z.core.$strict
      >
    >;
  },
  z.core.$strict
> = z.strictObject({
  ...kindChannelQuery.shape,
  previewChannelType: z.string().min(1).max(64).optional().meta({
    description:
      'Optional declared channel type to render the shared default preview for, such as email.',
  }),
  locale: z.string().min(1).max(50),
  draft: z
    .strictObject({
      title: z.string().max(2000).optional(),
      body: z.string().max(16000).optional(),
    })
    .optional()
    .meta({
      description:
        'Unsaved application defaults to preview instead of the saved ones, for a kind whose text can be edited. An empty part uses the built-in text.',
    }),
});
export const templateContentSchema: z.ZodType<NotificationTemplateContent> =
  z.object({
    title: z.string(),
    body: z.string(),
    html: z.string().optional(),
  });
export const templateTextSchema: z.ZodType<NotificationTemplateText> = z
  .union([
    z.string(),
    z.object({ ns: z.string(), key: z.string(), defaultValue: z.string() }),
  ])
  .meta({
    ref: 'NotificationTemplateText',
    description:
      'Plain text, or a translation key in a client namespace that the browser resolves in the interface language, with its default text.',
  });
export const templateSchema: z.ZodType<NotificationTemplateView> = z
  .object({
    id: z.string(),
    contributor: z.string(),
    deliveryMode: z.enum(['direct-only', 'reliable']).optional(),
    contributorLabel: templateTextSchema.optional(),
    category: templateTextSchema,
    categoryKey: z.string().meta({
      description: 'A stable key of the category, for filtering and grouping.',
    }),
    name: templateTextSchema,
    trigger: templateTextSchema,
    recipients: templateTextSchema,
    businessRule: templateTextSchema,
    locales: z.array(z.string()),
    templateByChannel: z.boolean().optional().meta({
      description:
        'Each declared channel type has its own application defaults and revision per locale.',
    }),
    channelOverrides: z.boolean().optional().meta({
      description:
        'One shared application default per locale with optional overrides per declared channel type.',
    }),
    templateSummary: z
      .object({
        customized: z.boolean(),
        customizedLocales: z.array(z.string()),
        channels: z.array(z.string()),
      })
      .optional()
      .meta({
        description:
          'Whether the kind has saved application overrides and which channels have channel-specific overrides.',
      }),
    localeMode: z.enum(['separate', 'combined']),
    languagePolicy: templateTextSchema,
    variables: z.array(
      z.object({
        name: z.string(),
        description: templateTextSchema,
        group: templateTextSchema.optional(),
        appendedTo: z.array(z.string()).optional().meta({
          description:
            'Channel types whose message gets this variable added at the end when the shared body leaves it out.',
        }),
      }),
    ),
    channels: z.array(
      z.object({
        name: z.string(),
        type: z.string(),
        label: templateTextSchema.optional(),
        typeLabel: templateTextSchema.optional(),
        configured: z.boolean(),
        enabled: z.boolean().nullable(),
      }),
    ),
    policies: z
      .array(
        z.object({
          type: z.string(),
          policy: z.enum(['required', 'on', 'off', 'sender']),
          adjustable: z.boolean(),
        }),
      )
      .optional()
      .meta({
        description:
          'Per channel type: always sent, on or off by default, or selected by the sender, and whether a person may change it. Absent for a kind `notify()` does not send.',
      }),
  })
  .meta({ ref: 'NotificationKind' });
export const previewSchema: z.ZodType<NotificationTemplatePreview> = z
  .object({
    edition: z
      .object({
        revision: z.number().int().nonnegative(),
        defaults: z.object({ title: z.string(), body: z.string() }),
        overrides: z.object({
          title: z.string().optional(),
          body: z.string().optional(),
        }),
        updatedAt: z.string().optional(),
        updatedByName: z.string().optional(),
        updatedById: z.string().nullable().optional(),
        customizedLocales: z.array(z.string()).optional(),
        customizedChannels: z.array(z.string()).optional(),
      })
      .optional(),
    synthetic: z.literal(true),
    channelType: z
      .string()
      .optional()
      .meta({ description: 'Channel type used for this preview.' }),
    requestedLocale: z.string(),
    effectiveLocale: z.string(),
    content: templateContentSchema,
    definition: templateContentSchema,
  })
  .meta({ ref: 'NotificationKindPreview' });
