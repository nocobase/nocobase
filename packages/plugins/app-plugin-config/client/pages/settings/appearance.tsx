import { useMemo, type ReactElement } from 'react';

import { useConfigTranslation } from '../../lib/format.js';
import { useSettingsApi } from './api.js';
import { AppearanceForm } from './appearance-form.js';
import { LanguageField } from './language-field.js';
import { SettingsPage } from './settings-page.js';
import { appearanceTitleKey } from './titles.js';
import { useSettingsEditor } from './use-settings-editor.js';

/** System settings › Application & appearance › Interface and appearance. */
export default function AppearancePage(): ReactElement {
  const { t } = useConfigTranslation();
  const editor = useSettingsEditor({
    titleOf: (path) => {
      const key = appearanceTitleKey(path);
      return key ? t(key) : path;
    },
  });
  const api = useSettingsApi();
  const uploadsEnabled = editor.view?.uploadsEnabled ?? false;
  const { upload } = editor;
  const uploads = useMemo(
    () => ({
      enabled: uploadsEnabled,
      upload: (path: string, file: File) =>
        upload(path, () => api.uploadAsset(file)),
    }),
    [api, uploadsEnabled, upload],
  );
  return (
    <SettingsPage
      title={t('sections.client.title')}
      description={t('sections.client.description')}
      editor={editor}
      t={t}
    >
      {(saveBar) => (
        <AppearanceForm
          section='client'
          {...editor.form}
          language={
            <LanguageField
              form={editor.form}
              locales={editor.view?.locales ?? []}
              t={t}
            />
          }
          saveBar={saveBar}
          uploads={uploads}
          t={t}
        />
      )}
    </SettingsPage>
  );
}
