/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React from 'react';
import { Alert, App, Button, Card, Form, Input, Select, Space, Spin } from 'antd';
import { DEFAULT_PREVIEWER_CONFIG, KKFILEVIEW_DEFAULT_EXTENSIONS } from './constants';
import {
  loadPreviewerConfig,
  savePreviewerConfig,
  type FilePreviewerConfig,
  type PreviewerConfigApiClient,
} from './config';

export interface PreviewerSettingsFormProps {
  api: PreviewerConfigApiClient;
  t: (key: string) => string;
}

interface PreviewerSettingsValues {
  previewType: FilePreviewerConfig['previewType'];
  kkFileViewUrl: string;
  basemetasUrl: string;
  customExtensions: string[];
}

const PREVIEW_TYPE_OPTIONS = [
  { label: 'Microsoft Online', value: 'microsoft' },
  { label: 'KKFileView', value: 'kkfileview' },
  { label: 'BaseMetas', value: 'basemetas' },
];

const EMPTY_FORM_VALUES: PreviewerSettingsValues = {
  previewType: DEFAULT_PREVIEWER_CONFIG.previewType,
  kkFileViewUrl: '',
  basemetasUrl: '',
  customExtensions: [],
};

const toFormValues = (config: FilePreviewerConfig): PreviewerSettingsValues => ({
  previewType: config.previewType,
  kkFileViewUrl: config.kkFileViewUrl || '',
  basemetasUrl: config.basemetasUrl || '',
  customExtensions: (config.customExtensions || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean),
});

const toConfigValues = (values: PreviewerSettingsValues, id: string | number | undefined): FilePreviewerConfig => ({
  id,
  previewType: values.previewType,
  kkFileViewUrl: values.kkFileViewUrl,
  basemetasUrl: values.basemetasUrl,
  customExtensions: values.customExtensions.join(','),
});

/**
 * Settings form shared by the v1 (`client`) and v2 (`client-v2`) runtimes. Data access goes through the injected
 * API client, so a single implementation serves both runtimes.
 */
export const PreviewerSettingsForm: React.FC<PreviewerSettingsFormProps> = ({ api, t }) => {
  const { message } = App.useApp();
  const [form] = Form.useForm<PreviewerSettingsValues>();
  const [configId, setConfigId] = React.useState<string | number>();
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const previewType = Form.useWatch('previewType', form);

  React.useEffect(() => {
    let active = true;

    const fetchConfig = async () => {
      const config = await loadPreviewerConfig(api);
      if (!active) {
        return;
      }
      setConfigId(config.id);
      form.setFieldsValue(toFormValues(config));
      setLoading(false);
    };

    fetchConfig().catch((error) => {
      console.error('[file-previewer-pro] failed to load settings', error);
      if (active) {
        setLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [api, form]);

  const handleFinish = async (values: PreviewerSettingsValues) => {
    setSaving(true);
    try {
      await savePreviewerConfig(api, toConfigValues(values, configId));
      // Re-read the record so a freshly created settings row is updated instead of duplicated on the next save.
      const refreshed = await loadPreviewerConfig(api);
      setConfigId(refreshed.id);
      message.success(t('Settings saved successfully'));
    } catch (error) {
      console.error('[file-previewer-pro] failed to save settings', error);
      message.error(t('Failed to save settings'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <Spin />;
  }

  const extensionHint = (
    <>
      {t(
        'Extensions to force use this preview service. If empty, a default safe list (Office, PDF, Text, Code) will be used.',
      )}
      <br />
      {t('Default list')}: {KKFILEVIEW_DEFAULT_EXTENSIONS.slice(0, 10).join(', ')}...
    </>
  );

  return (
    <Card>
      <Form form={form} layout="vertical" onFinish={handleFinish} initialValues={EMPTY_FORM_VALUES}>
        <Form.Item label={t('Preview Type')} name="previewType" rules={[{ required: true }]}>
          <Select
            placeholder={t('Select preview type')}
            options={PREVIEW_TYPE_OPTIONS.map((option) => ({ ...option, label: t(option.label) }))}
          />
        </Form.Item>

        {previewType === 'microsoft' && (
          <Alert
            message={t('Microsoft Online Preview requires public network access')}
            type="warning"
            showIcon
            style={{ marginBottom: 24 }}
          />
        )}

        {previewType === 'kkfileview' && (
          <>
            <Form.Item
              label={t('KKFileView URL')}
              name="kkFileViewUrl"
              extra={t('KKFileView server address (e.g., http://localhost:8012)')}
              rules={[{ required: true }]}
            >
              <Input placeholder="http://localhost:8012" />
            </Form.Item>
            <Form.Item label={t('Custom Extensions')} name="customExtensions" extra={extensionHint}>
              <Select
                mode="tags"
                placeholder={t('Enter extensions (e.g. pdf, dwg)')}
                tokenSeparators={[',', ' ']}
                aria-label={t('Custom Extensions')}
              />
            </Form.Item>
          </>
        )}

        {previewType === 'basemetas' && (
          <>
            <Form.Item
              label={t('BaseMetas URL')}
              name="basemetasUrl"
              extra={t('BaseMetas server address (e.g., https://fileview.basemetas.cn)')}
              rules={[{ required: true }]}
            >
              <Input placeholder="https://fileview.basemetas.cn" />
            </Form.Item>
            <Form.Item label={t('Custom Extensions')} name="customExtensions" extra={extensionHint}>
              <Select
                mode="tags"
                placeholder={t('Enter extensions (e.g. pdf, dwg)')}
                tokenSeparators={[',', ' ']}
                aria-label={t('Custom Extensions')}
              />
            </Form.Item>
          </>
        )}

        <Space>
          <Button type="primary" htmlType="submit" loading={saving}>
            {t('Save')}
          </Button>
        </Space>
      </Form>
    </Card>
  );
};

export default PreviewerSettingsForm;
