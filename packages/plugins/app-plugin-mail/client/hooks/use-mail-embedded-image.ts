import { useToaster } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useCallback } from 'react';

import {
  embedEditorImage,
  MailEmbeddedImageError,
} from '../lib/mail-editor-images.js';
import { MAIL_PLUGIN_NS } from '../namespace.js';

/** The `onUploadImage` of a signature or template editor: embeds the image, or says why it cannot. */
export function useMailEmbeddedImage(): (
  file: File,
) => Promise<{ readonly src: string }> {
  const { t } = useTranslation(MAIL_PLUGIN_NS);
  const toaster = useToaster();
  return useCallback(
    (file: File) =>
      embedEditorImage(file).catch((cause: unknown) => {
        toaster.show({
          type: 'error',
          title:
            cause instanceof MailEmbeddedImageError && cause.reason === 'size'
              ? t('personal.imageTooLarge', {
                  defaultValue: 'Choose an image of 512 KB or less.',
                })
              : t('personal.imageUnsupported', {
                  defaultValue: 'Choose a PNG, JPEG, GIF or WebP image.',
                }),
        });
        throw cause;
      }),
    [t, toaster],
  );
}
