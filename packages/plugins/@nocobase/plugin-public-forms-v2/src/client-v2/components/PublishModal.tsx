/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Alert, Checkbox, Modal, Tag, Typography } from 'antd';
import React, { useState } from 'react';
import { fieldAt, flattenFields } from '../../common/fields';
import type { AdminFields, AdminForm, Confirmations, FormField } from '../../common/types';
import { describeChanges } from '../changes';
import { translateTitle, useT } from '../locale';
import { describeFiles } from './describe';
import { IssueList } from './IssueList';
import { useRelationText } from './useRelationText';

const COLORS = { added: 'green', changed: 'blue', removed: 'red' } as const;
const TITLES = { added: 'Added', changed: 'Changed', removed: 'Removed' } as const;

type Props = {
  form: AdminForm;
  available: AdminFields;
  onClose: () => void;
  onPublish: (confirmed: Confirmations) => Promise<void>;
};

type Consent = { key: keyof Confirmations; message: string; text: string };

export function PublishModal({ form, available, onClose, onPublish }: Props) {
  const t = useT();
  const relationText = useRelationText(available);
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState<Confirmations>({});
  const { published } = form;
  const changes = describeChanges(form, t);
  const fields = form.draft?.fields ?? [];
  const all = flattenFields(fields);
  const namesOf = (items: typeof all) =>
    items.map(({ field }) => translateTitle(field.label, t)).join(t('list separator'));
  const usersFields = all.filter(
    ({ path, field }) => field.relation && fieldAt(available.fields, path)?.field.relation?.isUsers,
  );
  const linkFields = all.filter(({ field }) => field.relation?.foreignKey);
  const consents: Consent[] = [];
  if (usersFields.length) {
    consents.push({
      key: 'publishUsers',
      message: t('{{fields}}: the nicknames of users become public.', { fields: namesOf(usersFields) }),
      text: t('I want everyone who can open the form to see them'),
    });
  }
  if (linkFields.length) {
    consents.push({
      key: 'publishLinks',
      message: t('{{fields}}: a record is taken as soon as a visitor has chosen it and submitted the form.', {
        fields: namesOf(linkFields),
      }),
      text: t('I want visitors to be able to take existing records'),
    });
  }
  const describe = (path: string, field: FormField) => {
    const nested = fieldAt(available.fields, path)?.field.nested;
    if (field.nested) {
      const table = translateTitle(nested?.targetTitle ?? field.nested.target, t);
      return field.nested.multiple
        ? t('Creates up to {{count}} new records in "{{table}}". Existing records cannot be changed or linked.', {
            count: field.nested.maxRows,
            table,
          })
        : t('Creates a new record in "{{table}}". Existing records cannot be changed or linked.', { table });
    }
    return field.file ? describeFiles(field.file, t) : relationText(path, field);
  };
  const workflows = available.workflows.filter((item) => item.always || form.draft?.workflows.includes(item.key));
  const hasErrors = form.issues.some((issue) => issue.level === 'error');
  const handleOk = async () => {
    setBusy(true);
    try {
      await onPublish(confirmed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      title={t('Publish version {{version}}', { version: form.publishedVersion + 1 })}
      okText={t('Publish')}
      cancelText={t('Cancel')}
      confirmLoading={busy}
      okButtonProps={{ disabled: hasErrors || consents.some(({ key }) => !confirmed[key]) }}
      onOk={handleOk}
      onCancel={onClose}
    >
      <IssueList issues={form.issues} available={available} />
      {hasErrors ? null : (
        <>
          {published ? (
            <>
              <Typography.Title level={5}>{t('Changes since the published version')}</Typography.Title>
              <ul style={{ listStyle: 'none', padding: 0 }}>
                {changes.map((change) => (
                  <li key={`${change.type}:${change.text}`} style={{ marginBottom: 4 }}>
                    <Tag color={COLORS[change.type]}>{t(TITLES[change.type])}</Tag>
                    {translateTitle(change.text, t)}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          <Typography.Title level={5}>{t('What visitors can do')}</Typography.Title>
          <ul style={{ paddingInlineStart: 20 }}>
            <li>
              {t('Fill in {{count}} fields. The other fields of the collection stay private.', {
                count: all.filter(({ field }) => !field.nested).length,
              })}
            </li>
            {all.map(({ path, field, parent }) =>
              field.relation || field.nested || field.file ? (
                <li key={path}>
                  {parent ? `${translateTitle(parent.label, t)} / ` : ''}
                  {translateTitle(field.label, t)}: {describe(path, field)}
                </li>
              ) : null,
            )}
            <li>
              {form.hasPassword
                ? t('A password is needed to open the form.')
                : t('Anyone who has the link can open the form.')}
            </li>
            {workflows.length ? (
              <li>
                {t('Workflows started by a submission')}:{' '}
                {workflows.map((item) => translateTitle(item.title, t)).join(t('list separator'))}
              </li>
            ) : null}
          </ul>
          {consents.map(({ key, message, text }) => (
            <Alert
              key={key}
              type="warning"
              showIcon
              message={message}
              description={
                <Checkbox
                  checked={confirmed[key] === true}
                  onChange={(event) => setConfirmed({ ...confirmed, [key]: event.target.checked })}
                >
                  {text}
                </Checkbox>
              }
              style={{ marginBottom: 12 }}
            />
          ))}
          {published ? (
            <Typography.Text type="secondary">
              {t('Visitors who are filling in the previous version are asked to check the new one before submitting.')}
            </Typography.Text>
          ) : null}
        </>
      )}
    </Modal>
  );
}
