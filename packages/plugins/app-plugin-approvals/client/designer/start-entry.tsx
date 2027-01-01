/**
 * The basic information tab (ui.md 5.8–5.9) as the Approvals Pro designer and the community version page both show it:
 * the start entry with the applicant instructions and how the approval looks under “Start an approval” in the todo
 * center, who can start it, and the approval display. Each page supplies its own controls, or read-only ones.
 */
import { cn } from 'cn';
import { ChevronRight } from 'lucide-react';
import type { ReactElement, ReactNode, Ref } from 'react';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#components/ui/card';
import { Label } from '#components/ui/label';
import { Textarea } from '#components/ui/textarea';
import { ApprovalMark } from '../components/approval-mark.js';
import { useApprovalFlowsTranslation } from '../lib/i18n.js';

/** The longest applicant instructions the basic tab takes. */
export const DESCRIPTION_LIMIT = 200;

export interface StartEntryPreviewProps {
  /** The name as applicants read it. */
  readonly name: string;
  readonly icon?: string;
  /** Replaces the read-only mark with an editor control, such as Approvals Pro's icon picker. */
  readonly iconControl?: ReactNode;
  /** The applicant instructions as applicants read them. */
  readonly description: string;
  /** The category as applicants read it, empty when there is none. */
  readonly category: string;
}

export function StartEntryPreview({
  name,
  icon,
  iconControl,
  description,
  category,
}: StartEntryPreviewProps): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  return (
    <div className='grid min-w-0 gap-2' data-slot='approval-preview'>
      <p className='text-sm font-medium'>{t('admin.basic.preview')}</p>
      <div className='flex items-center gap-3 rounded-lg border bg-background p-3'>
        {iconControl ?? <ApprovalMark name={name} icon={icon} />}
        <div className='min-w-0 flex-1'>
          <div className='truncate font-medium'>{name}</div>
          <div className='truncate text-xs text-muted-foreground'>
            {description.trim() || t('admin.basic.noDescription')}
          </div>
        </div>
        <ChevronRight
          aria-hidden
          className='size-4 shrink-0 text-muted-foreground'
        />
      </div>
      <p className='text-xs text-muted-foreground'>
        {category
          ? t('admin.basic.previewCategory', { category })
          : t('admin.basic.previewUncategorized')}
      </p>
    </div>
  );
}

/** The applicant instructions beside the start entry preview; without `onChange` they read only. */
export function ApplicantGuide({
  name,
  icon,
  iconControl,
  category,
  value,
  shown = value,
  onChange,
  onBlur,
}: {
  readonly name: string;
  readonly icon?: string;
  /** Replaces the preview's read-only mark with an editor control, such as Approvals Pro's icon picker. */
  readonly iconControl?: ReactNode;
  /** The category as applicants read it, empty when there is none. */
  readonly category: string;
  /** The instructions in the field. */
  readonly value: string;
  /** The instructions as applicants read them, when they differ from the field's (a locale key). */
  readonly shown?: string;
  readonly onChange?: (value: string) => void;
  readonly onBlur?: () => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  return (
    <div className='grid items-start gap-5 md:grid-cols-2'>
      {onChange ? (
        <div className='grid gap-2'>
          <Label htmlFor='approval-description'>
            {t('admin.basic.applicantGuide')}
          </Label>
          <Textarea
            id='approval-description'
            rows={3}
            maxLength={DESCRIPTION_LIMIT}
            placeholder={t('admin.basic.descriptionPlaceholder')}
            aria-describedby='approval-description-hint'
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onBlur={onBlur}
          />
          <div className='flex justify-between gap-3 text-xs text-muted-foreground'>
            <p id='approval-description-hint'>
              {t('admin.basic.applicantGuideNote')}
            </p>
            <span className='shrink-0 tabular-nums'>
              {value.length} / {DESCRIPTION_LIMIT}
            </span>
          </div>
        </div>
      ) : (
        <div className='grid gap-2'>
          <h3 id='approval-guide-heading' className='text-sm font-medium'>
            {t('admin.basic.applicantGuide')}
          </h3>
          <div
            role='group'
            aria-labelledby='approval-guide-heading'
            className={cn(
              'text-sm break-words whitespace-pre-wrap',
              !shown.trim() && 'text-muted-foreground',
            )}
          >
            {shown.trim() || t('admin.basic.noDescription')}
          </div>
        </div>
      )}
      <StartEntryPreview
        name={name}
        icon={icon}
        iconControl={iconControl}
        description={shown.trim()}
        category={category}
      />
    </div>
  );
}

/** The sections of the basic information tab, in the order both editions show them. */
export function BasicInformationLayout({
  notice,
  guide,
  initiators,
  initiatorsFocusable = false,
  display,
  displayRef,
}: {
  /** What still needs doing before the approval can be published, above the sections. */
  readonly notice?: ReactNode;
  /** The applicant instructions and the start entry preview, or why `approval.json` cannot be read. */
  readonly guide: ReactNode;
  /** Who can start the approval. */
  readonly initiators: ReactNode;
  /** Whether a setup hint can move the focus to who can start. */
  readonly initiatorsFocusable?: boolean;
  /** The approval's title and summary. */
  readonly display: ReactNode;
  readonly displayRef?: Ref<HTMLElement>;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  return (
    <div className='grid gap-6'>
      {notice}
      <section
        aria-labelledby='approval-entry-heading'
        className='grid min-w-0 gap-3'
      >
        <h2
          id='approval-entry-heading'
          className='text-lg font-semibold tracking-tight'
        >
          {t('admin.basic.entry')}
        </h2>
        <div className='grid gap-4'>
          <Card>
            <CardContent>{guide}</CardContent>
          </Card>
          <Card
            id='approval-initiators'
            role='group'
            tabIndex={initiatorsFocusable ? -1 : undefined}
            aria-labelledby='approval-initiators-heading'
          >
            <CardHeader>
              <CardTitle>
                <h3 id='approval-initiators-heading'>
                  {t('admin.basic.initiatorsTitle')}
                </h3>
              </CardTitle>
              <CardDescription>
                {t('admin.basic.initiatorsDescription')}
              </CardDescription>
            </CardHeader>
            <CardContent>{initiators}</CardContent>
          </Card>
        </div>
      </section>
      <section
        ref={displayRef}
        id='approval-display'
        aria-labelledby='approval-display-heading'
        className='grid min-w-0 gap-3'
      >
        <h2
          id='approval-display-heading'
          className='text-lg font-semibold tracking-tight'
        >
          {t('admin.basic.documentDisplay')}
        </h2>
        {display}
      </section>
    </div>
  );
}
