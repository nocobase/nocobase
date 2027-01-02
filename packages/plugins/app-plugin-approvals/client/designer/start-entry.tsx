/**
 * The basic information tab (ui.md 5.8–5.9) as the Approvals Pro designer and the community version page both show it:
 * approval identity and start entry instructions alongside a read-only preview of how the approval appears under
 * “Start an approval” in the approval center, plus a compact read-only summary linking to the Applicant node in Flow
 * design where initiators are configured.
 */
import { cn } from 'cn';
import { AlertCircle, ArrowRight, ChevronRight, Users } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import { Button } from '#components/ui/button';
import {
  Card,
  CardAction,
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

export interface InitiatorSummaryFooterProps {
  /** Human-readable summary of who can start this approval. */
  readonly summary: string;
  /** Highlights the line in warning color when nobody can start yet. */
  readonly empty?: boolean;
  /** Action link text, such as “Edit in Flow” or “View in Flow”. */
  readonly actionLabel: string;
  readonly onAction: () => void;
}

/** Compact read-only initiator scope summary rendered at the bottom of the start-entry preview box. */
export function InitiatorSummaryFooter({
  summary,
  empty = false,
  actionLabel,
  onAction,
}: InitiatorSummaryFooterProps): ReactElement {
  return (
    <div
      data-slot='approval-initiator-summary'
      className='grid gap-1.5 border-t pt-2.5 text-xs'
    >
      <div
        className={cn(
          'flex items-start gap-1.5 leading-relaxed',
          empty ? 'text-(--status-warning)' : 'text-muted-foreground',
        )}
      >
        {empty ? (
          <AlertCircle aria-hidden className='mt-0.5 size-3.5 shrink-0' />
        ) : (
          <Users aria-hidden className='mt-0.5 size-3.5 shrink-0' />
        )}
        <span className='min-w-0 break-words'>{summary}</span>
      </div>
      <div className='pl-5'>
        <Button
          type='button'
          variant='link'
          size='xs'
          className='h-auto gap-1 px-0 py-0 text-xs'
          onClick={onAction}
        >
          <span>{actionLabel}</span>
          <ArrowRight aria-hidden className='size-3.5' />
        </Button>
      </div>
    </div>
  );
}

export interface StartEntryPreviewProps {
  /** The name as applicants read it. */
  readonly name: string;
  readonly icon?: string;
  /** Optional control replacing the read-only mark in the preview card. */
  readonly iconControl?: ReactNode;
  /** The applicant instructions as applicants read them. */
  readonly description: string;
  /** The category as applicants read it, empty when there is none. */
  readonly category: string;
  /** Optional read-only footer rendered below the category line (e.g. `InitiatorSummaryFooter`). */
  readonly footer?: ReactNode;
}

export function StartEntryPreview({
  name,
  icon,
  iconControl,
  description,
  category,
  footer,
}: StartEntryPreviewProps): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  return (
    <div
      className='grid min-w-0 grid-cols-1 gap-2.5 rounded-xl border border-dashed bg-muted/40 p-3.5'
      data-slot='approval-preview'
    >
      <p className='text-xs font-medium text-muted-foreground'>
        {t('admin.basic.preview')}
      </p>
      <div className='flex items-center gap-3 rounded-lg border bg-card p-3'>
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
      {footer}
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
  footer,
  onChange,
  onBlur,
}: {
  readonly name: string;
  readonly icon?: string;
  /** Optional control replacing the preview's read-only mark. */
  readonly iconControl?: ReactNode;
  /** The category as applicants read it, empty when there is none. */
  readonly category: string;
  /** The instructions in the field. */
  readonly value: string;
  /** The instructions as applicants read them, when they differ from the field's (a locale key). */
  readonly shown?: string;
  readonly footer?: ReactNode;
  readonly onChange?: (value: string) => void;
  readonly onBlur?: () => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  return (
    <div className='grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]'>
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
        footer={footer}
      />
    </div>
  );
}

export interface BasicInformationLayoutProps {
  /** What the card is for; by default that the information is managed here, which a read-only page replaces. */
  readonly description?: ReactNode;
  /** What still needs doing before the approval can be published, above the card. */
  readonly notice?: ReactNode;
  /** Optional status badge or action shown in the card header. */
  readonly headerAction?: ReactNode;
  /** The identity fields or read-only summary, or why `approval.json` cannot be read. */
  readonly children: ReactNode;
  /** Optional start entry preview shown beside `children` on desktop and below on mobile. */
  readonly preview?: ReactNode;
}

/** Focused Basic information layout shared by Community and Approvals Pro. */
export function BasicInformationLayout({
  description,
  notice,
  headerAction,
  children,
  preview,
}: BasicInformationLayoutProps): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  return (
    <div className='grid gap-5'>
      {notice}
      <section
        aria-labelledby='approval-entry-heading'
        className='grid min-w-0 gap-3'
      >
        <Card>
          <CardHeader>
            <CardTitle>
              <h2
                id='approval-entry-heading'
                className='text-base font-semibold'
              >
                {t('admin.basic.entryTitle')}
              </h2>
            </CardTitle>
            <CardDescription>
              {description ?? t('admin.basic.entryDescription')}
            </CardDescription>
            {headerAction ? <CardAction>{headerAction}</CardAction> : null}
          </CardHeader>
          <CardContent>
            {preview ? (
              <div className='grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]'>
                <div className='min-w-0'>{children}</div>
                <div className='min-w-0'>{preview}</div>
              </div>
            ) : (
              children
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
