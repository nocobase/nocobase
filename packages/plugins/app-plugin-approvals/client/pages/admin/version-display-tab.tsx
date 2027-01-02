/**
 * Display tab of the community version page: the title template, document number format, summary fields and to-do
 * preview, all read-only.
 */
import { useMemo, type ReactElement } from 'react';

import {
  ApprovalDisplay,
  documentFieldTitle,
  fieldInterface,
} from '../../designer/index.js';
import type { ApprovalDisplayField } from '../../designer/approval-display.js';
import { versionPermissions } from '../../lib/flow-describe.js';
import type { PackageText } from '../../lib/package-text.js';
import {
  readDocumentModel,
  type ApprovalInfo,
  type Flow,
} from '../../../shared/definition.js';

const LOCALE_FILE = /^locales\/([^/]+)\.json$/;

export function VersionDisplayTab({
  files,
  info,
  flow,
  text,
  language,
  timeZone,
}: {
  readonly files: Readonly<Record<string, string>>;
  /** `approval.json`, undefined when it cannot be read. */
  readonly info: ApprovalInfo | undefined;
  readonly flow: Flow | undefined;
  readonly text: PackageText;
  readonly language: string;
  readonly timeZone: string | undefined;
}): ReactElement {
  const fields = useMemo(
    (): ApprovalDisplayField[] =>
      (readDocumentModel(files['model.json'])?.fields ?? [])
        .filter((field) => typeof field?.name === 'string')
        .map((field) => ({
          name: field.name,
          title: documentFieldTitle(text, field),
          type: field.type,
          kind: fieldInterface(field),
          relation: field.type === 'json' || !!field.target,
          system: false,
        })),
    [files, text],
  );
  const languages = useMemo(
    () => [
      ...new Set([
        language,
        ...Object.keys(files).flatMap(
          (file) => LOCALE_FILE.exec(file)?.[1] ?? [],
        ),
        'en-US',
      ]),
    ],
    [files, language],
  );
  const permissions = useMemo(() => versionPermissions(files), [files]);

  return (
    <ApprovalDisplay
      info={info}
      flow={flow}
      permissions={permissions}
      fields={fields}
      languages={languages}
      text={text}
      timeZone={timeZone}
      canDesign={false}
    />
  );
}
