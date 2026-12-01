import { ACCESS_NAMESPACE } from '../../../shared/access.js';
import { useAttachmentUploads } from '../../hooks/use-attachment-uploads.js';
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircleIcon } from 'lucide-react';
import {
  type FormEvent,
  type ReactElement,
  type RefObject,
  useState,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
import { useHref, useLocation, useNavigate } from 'react-router';

import { PRIORITIES, type Priority } from '../../../shared/common.js';
import type { Attachment } from '../../../shared/attachments.js';
import { ISSUE_TITLE_MAX, type Executor } from '../../../shared/issues.js';
import {
  BACKLOG_STATUS,
  IN_PROGRESS_STATUS,
} from '../../../shared/statuses.js';
import { pmKeys } from '../../api/keys.js';
import { PmExecutorSelect } from '../../components/pm-executor-select.js';
import {
  PmRichTextEditor,
  type PmRichTextHandle,
} from '../../components/pm-rich-text-editor.js';
import { Alert, AlertDescription } from '../../components/ui/alert.js';
import { Button } from '../../components/ui/button.js';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from '../../components/ui/field.js';
import { RadioGroup, RadioGroupItem } from '../../components/ui/radio-group.js';
import { Input } from '../../components/ui/input.js';
import { Spinner } from '../../components/ui/spinner.js';
import { useRouteOverlay } from '../../components/use-route-overlay.js';
import { useUnsavedChanges } from '@nocobase/app-client';
import { errorText, useNotify } from '../../hooks/use-notify.js';
import { usePmApi } from '../../hooks/use-pm-api.js';
import {
  useFetchViewer,
  useViewer,
  useViewerQuery,
} from '../../hooks/use-viewer.js';
import { useExecutorOptions } from '../../lib/kinds.js';
import { canUseSetting, canUploadAttachments } from '../../lib/permissions.js';
import {
  DateField,
  LabelsField,
  PropertySelect,
} from '../../components/pm-property-fields.js';
import { useMentionCandidates } from './use-mention-candidates.js';
import { usePresetProjectId } from './use-preset-project.js';

const FORM_ID = 'pm-issue-new-form';
const DRAFT_PREFIX = 'pm.newIssueDraft:';

/** What a reload keeps of the form, including the files already uploaded for it. */
interface NewIssueDraft {
  readonly title: string;
  readonly description: string;
  readonly priority: Priority;
  readonly projectId: string | null;
  readonly ownerUserId: string | null;
  readonly executor?: Executor | null;
  readonly labelIds: string[];
  readonly startDate: string | null;
  readonly dueDate: string | null;
  readonly startNow: boolean;
  readonly uploads: readonly {
    name: string;
    size: number;
    attachment: Attachment;
  }[];
}

function readDraft(key: string): Partial<NewIssueDraft> {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(key) ?? 'null');
    return value && typeof value === 'object' ? value : {};
  } catch {
    return {};
  }
}

function writeDraft(key: string, draft: NewIssueDraft | null): void {
  try {
    if (draft) sessionStorage.setItem(key, JSON.stringify(draft));
    else sessionStorage.removeItem(key);
  } catch {
    // Storage can be unavailable or full; the form then simply does not survive a reload.
  }
}

/**
 * The new-issue form: title, description, when to start, priority, project (preselected by `usePresetProjectId`), owner
 * (the signed-in user by default), executor (another registered kind, such as an agent, or a member; the default
 * executor a kind names is preselected, `ExecutorCandidate.isDefault`), labels and dates. "Start now" creates the issue
 * in `in_progress`, where its work starts; "Later" in `backlog`, where nothing starts until it is started from its page.
 * Created, the issue opens. Anything entered counts as unsaved for the enclosing `UnsavedChangesBoundary`, and is kept
 * in this tab's session storage, per signed-in user and application address, so a reload restores it to the same
 * person; leaving the form (cancelled, discarded or created) drops it.
 *
 * The fields appear once the signed-in person is known, filled from that person's draft, so nothing typed before can be
 * mixed with it. Another person signing in meanwhile rebuilds them from their own draft and leaves the first one's.
 */
export function NewIssueForm(props: NewIssueFormProps): ReactElement {
  const { t } = useTranslation();
  const viewerQuery = useViewerQuery();
  const viewer = viewerQuery.data;
  // The full address includes the application's base path, so two applications on one origin keep apart.
  const address = useHref(useLocation().pathname);
  // The profile reloads after a permission change; the last known person keeps the form until it arrives again.
  const [userId, setUserId] = useState<string>();
  if (viewer && viewer.userId !== userId) setUserId(viewer.userId);
  // Read by the fields when they go away, after this has seen the next person: only leaving the form ends a draft.
  const userRef = useRef(userId);
  useLayoutEffect(() => {
    userRef.current = userId;
  }, [userId]);
  // Left (cancelled, discarded, navigated away) before the person was known, the form still ends that person's draft:
  // the profile request goes on, and its answer names whose draft to drop. Another account's draft stays. A form that
  // comes back at once (a development double mount) is not left.
  const fetchViewer = useFetchViewer();
  const mountedRef = useRef(false);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (userRef.current) return;
      void Promise.resolve()
        .then(async () => {
          if (mountedRef.current) return;
          const person = await fetchViewer();
          if (!mountedRef.current)
            writeDraft(`${DRAFT_PREFIX}${person.userId}:${address}`, null);
        })
        // Unknown, the person keeps their draft.
        .catch(() => undefined);
    };
  }, [address, fetchViewer]);
  if (!userId)
    return viewerQuery.isError && !viewerQuery.isFetching ? (
      <Alert variant='destructive'>
        <AlertCircleIcon />
        <AlertDescription className='flex flex-wrap items-center gap-2'>
          {t('common.requestFailed')}
          <Button
            type='button'
            variant='outline'
            size='sm'
            onClick={() => void viewerQuery.refetch()}
          >
            {t('common.retry')}
          </Button>
        </AlertDescription>
      </Alert>
    ) : (
      <div className='flex justify-center py-8'>
        <Spinner />
      </div>
    );
  return (
    <IssueFields
      key={userId}
      {...props}
      draftKey={`${DRAFT_PREFIX}${userId}:${address}`}
      currentUser={userRef}
      userId={userId}
    />
  );
}

interface NewIssueFormProps {
  readonly onSubmittingChange: (submitting: boolean) => void;
  readonly onUploadingChange?: (uploading: boolean) => void;
  /** Whether the issue starts right away, for the footer's button. */
  readonly onStartChange?: (startNow: boolean) => void;
  /** Where to go once created; by default the issue's page. */
  readonly onCreated?: (issue: { readonly id: string }) => void;
}

function IssueFields({
  onSubmittingChange,
  onUploadingChange,
  onStartChange,
  onCreated,
  draftKey,
  currentUser,
  userId,
}: NewIssueFormProps & {
  readonly draftKey: string;
  readonly currentUser: RefObject<string | undefined>;
  readonly userId: string;
}): ReactElement {
  const { t } = useTranslation();
  const api = usePmApi();
  const notify = useNotify();
  const navigate = useNavigate();
  // Read once (the fields are rebuilt for another person): what was entered lives in state from then on.
  const draft = useMemo(() => readDraft(draftKey), [draftKey]);
  const titleRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const viewer = useViewer();
  const candidates = useMentionCandidates();
  const uploads = useAttachmentUploads(draft.uploads);
  const editorRef = useRef<PmRichTextHandle>(null);
  const [creating, setCreating] = useState(false);
  useEffect(() => {
    onUploadingChange?.(uploads.uploading);
    return () => onUploadingChange?.(false);
  }, [uploads.uploading, onUploadingChange]);
  const otherExecutors = useExecutorOptions();

  const projects = useQuery({
    queryKey: pmKeys.projects,
    queryFn: () => api.projects(),
  });
  const members = useQuery({
    queryKey: pmKeys.members,
    queryFn: () => api.members(),
  });
  const labels = useQuery({
    queryKey: pmKeys.labels,
    queryFn: () => api.labels(),
  });

  const [title, setTitle] = useState(draft.title ?? '');
  const [description, setDescription] = useState(draft.description ?? '');
  const [priority, setPriority] = useState<Priority>(draft.priority ?? 'none');
  const presetProjectId = usePresetProjectId();
  const [projectId, setProjectId] = useState<string | null>(
    draft.projectId === undefined ? presetProjectId : draft.projectId,
  );
  const [ownerUserId, setOwnerUserId] = useState<string | null>(
    draft.ownerUserId ?? null,
  );
  // Untouched, the executor shown is the default one and the server applies it.
  const [chosenExecutor, setChosenExecutor] = useState<
    Executor | null | undefined
  >(draft.executor);
  const defaultExecutor = otherExecutors.find((option) => option.isDefault);
  const executor =
    chosenExecutor === undefined
      ? defaultExecutor
        ? { type: defaultExecutor.type, id: defaultExecutor.id }
        : null
      : chosenExecutor;
  const [labelIds, setLabelIds] = useState<string[]>(draft.labelIds ?? []);
  const [startDate, setStartDate] = useState<string | null>(
    draft.startDate ?? null,
  );
  const [dueDate, setDueDate] = useState<string | null>(draft.dueDate ?? null);
  const [startNow, setStartNow] = useState(draft.startNow ?? true);
  const [titleError, setTitleError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const owner = ownerUserId ?? viewer?.userId ?? null;
  const entered =
    Boolean(title.trim() || description.trim()) ||
    priority !== 'none' ||
    projectId !== presetProjectId ||
    ownerUserId !== null ||
    chosenExecutor !== undefined ||
    !startNow ||
    labelIds.length > 0 ||
    startDate !== null ||
    dueDate !== null;
  const pendingUploads = uploads.uploads;
  const savedUploads = useMemo(
    () =>
      pendingUploads.flatMap((upload) =>
        upload.attachment
          ? [
              {
                name: upload.name,
                size: upload.size,
                attachment: upload.attachment,
              },
            ]
          : [],
      ),
    [pendingUploads],
  );
  const markSaved = useUnsavedChanges(entered || uploads.uploads.length > 0);
  const createdRef = useRef(false);
  useEffect(() => {
    if (createdRef.current) return;
    writeDraft(
      draftKey,
      entered || savedUploads.length
        ? {
            title,
            description,
            priority,
            projectId,
            ownerUserId,
            ...(chosenExecutor === undefined
              ? {}
              : { executor: chosenExecutor }),
            labelIds,
            startDate,
            dueDate,
            startNow,
            uploads: savedUploads,
          }
        : null,
    );
  }, [
    draftKey,
    savedUploads,
    entered,
    title,
    description,
    priority,
    projectId,
    ownerUserId,
    chosenExecutor,
    labelIds,
    startDate,
    dueDate,
    startNow,
  ]);
  // A reload never unmounts the form; anything that does (cancel, discard, creation, navigation) ends the draft,
  // except another person signing in, whose own fields replace these.
  useEffect(
    () => () => {
      if (currentUser.current === userId) writeDraft(draftKey, null);
    },
    [draftKey, currentUser, userId],
  );
  useEffect(() => {
    onStartChange?.(startNow);
  }, [startNow, onStartChange]);

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setTitleError(t('issueForm.titleRequired'));
      titleRef.current?.focus();
      return;
    }
    setTitleError(undefined);
    await create();
  }

  async function create(): Promise<void> {
    if (uploads.uploading || creating) return;
    const trimmed = title.trim();
    setFormError(undefined);
    setCreating(true);
    onSubmittingChange(true);
    try {
      const issue = await api.createIssue({
        title: trimmed,
        ...(uploads.ids.length
          ? {
              attachmentIds: uploads.uploads.flatMap((upload) =>
                upload.attachment &&
                (!upload.attachment.previewable ||
                  description.includes(upload.attachment.contentUrl))
                  ? [upload.attachment.id]
                  : [],
              ),
            }
          : {}),
        statusKey: startNow ? IN_PROGRESS_STATUS : BACKLOG_STATUS,
        ...(description.trim() ? { description } : {}),
        priority,
        ...(projectId ? { projectId } : {}),
        ...(owner ? { ownerUserId: owner } : {}),
        ...(chosenExecutor === undefined ? {} : { executor: chosenExecutor }),
        ...(labelIds.length ? { labelIds } : {}),
        startDate,
        dueDate,
      });
      notify.success(t('issueForm.created', { identifier: issue.identifier }));
      void queryClient.invalidateQueries({ queryKey: pmKeys.issues });
      void queryClient.invalidateQueries({ queryKey: pmKeys.projects });
      uploads.clear();
      markSaved();
      // Created, nothing is kept any more, even while the form is still on screen.
      createdRef.current = true;
      writeDraft(draftKey, null);
      if (onCreated) onCreated(issue);
      else void navigate(`/issues/${encodeURIComponent(issue.id)}`);
    } catch (error) {
      setFormError(errorText(t, error, t('common.requestFailed')));
    } finally {
      setCreating(false);
      onSubmittingChange(false);
    }
  }

  return (
    <form id={FORM_ID} onSubmit={(event) => void submit(event)} noValidate>
      <FieldGroup>
        {formError ? (
          <Alert variant='destructive'>
            <AlertCircleIcon />
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        ) : null}
        <Field data-invalid={titleError ? true : undefined}>
          <FieldLabel htmlFor='pm-issue-title'>
            {t('issueForm.titleLabel')}
            <span aria-hidden className='text-destructive'>
              *
            </span>
          </FieldLabel>
          <Input
            id='pm-issue-title'
            ref={titleRef}
            value={title}
            required
            autoFocus
            maxLength={ISSUE_TITLE_MAX}
            aria-invalid={titleError ? true : undefined}
            onChange={(event) => setTitle(event.target.value)}
          />
          {titleError ? <FieldError>{titleError}</FieldError> : null}
        </Field>
        <Field>
          <FieldLabel>{t('issueForm.descriptionLabel')}</FieldLabel>
          <PmRichTextEditor
            value={description}
            images
            disabled={creating}
            ref={editorRef}
            onPasteImages={
              canUploadAttachments(viewer) ? uploads.add : undefined
            }
            aria-label={t('issueForm.descriptionLabel')}
            placeholder={t('issueForm.descriptionPlaceholder')}
            mentionCandidates={candidates}
            mentionPlacement='below'
            contentClassName='min-h-28'
            onChange={setDescription}
          />
          {uploads.uploads.map((upload) => (
            <div
              key={upload.key}
              className='flex items-center gap-2 text-sm text-muted-foreground'
            >
              <span className='min-w-0 flex-1 truncate'>
                {upload.attachment
                  ? upload.name
                  : t('attachments.uploading', { name: upload.name })}
              </span>
              <Button
                type='button'
                variant='ghost'
                size='sm'
                disabled={creating}
                aria-label={t('attachments.remove', { name: upload.name })}
                onClick={() => {
                  const editor = editorRef.current?.editor();
                  if (editor && upload.attachment) {
                    const tr = editor.state.tr;
                    editor.state.doc.descendants((node, position) => {
                      if (
                        node.type.name === 'image' &&
                        node.attrs.src === upload.attachment?.contentUrl
                      )
                        tr.delete(
                          tr.mapping.map(position),
                          tr.mapping.map(position + node.nodeSize),
                        );
                    });
                    editor.view.dispatch(tr);
                  }
                  uploads.remove(upload.key);
                }}
              >
                {t('attachments.removeConfirm')}
              </Button>
            </div>
          ))}
        </Field>
        <FieldSet>
          <FieldLegend variant='label'>{t('issueForm.startLabel')}</FieldLegend>
          <RadioGroup
            value={startNow ? IN_PROGRESS_STATUS : BACKLOG_STATUS}
            onValueChange={(value) => {
              setStartNow(value === IN_PROGRESS_STATUS);
            }}
          >
            <FieldLabel htmlFor='pm-issue-start-now'>
              <Field orientation='horizontal'>
                <RadioGroupItem
                  value={IN_PROGRESS_STATUS}
                  id='pm-issue-start-now'
                />
                <FieldContent>
                  <FieldTitle>{t('issueForm.startNow')}</FieldTitle>
                  <FieldDescription>
                    {t('issueForm.startNowHint')}
                  </FieldDescription>
                </FieldContent>
              </Field>
            </FieldLabel>
            <FieldLabel htmlFor='pm-issue-start-later'>
              <Field orientation='horizontal'>
                <RadioGroupItem
                  value={BACKLOG_STATUS}
                  id='pm-issue-start-later'
                />
                <FieldContent>
                  <FieldTitle>{t('issueForm.startLater')}</FieldTitle>
                  <FieldDescription>
                    {t('issueForm.startLaterHint')}
                  </FieldDescription>
                </FieldContent>
              </Field>
            </FieldLabel>
          </RadioGroup>
        </FieldSet>
        <div className='grid gap-4 sm:grid-cols-2'>
          <Field>
            <FieldLabel htmlFor='pm-issue-priority'>
              {t('properties.priority')}
            </FieldLabel>
            <PropertySelect
              id='pm-issue-priority'
              size='default'
              options={PRIORITIES.map((value) => ({
                value,
                label: t(`priority.${value}`),
              }))}
              value={priority}
              onChange={(value) =>
                setPriority(PRIORITIES.find((item) => item === value) ?? 'none')
              }
            />
          </Field>
          <Field>
            <FieldLabel htmlFor='pm-issue-project'>
              {t('issueForm.projectLabel')}
            </FieldLabel>
            <PropertySelect
              id='pm-issue-project'
              size='default'
              options={(projects.data ?? []).map((project) => ({
                value: project.id,
                label: project.name,
              }))}
              value={projectId}
              noneLabel={t('issueForm.noProject')}
              onChange={setProjectId}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor='pm-issue-owner'>
              {t('properties.owner')}
            </FieldLabel>
            <PropertySelect
              id='pm-issue-owner'
              size='default'
              options={(members.data ?? []).map((member) => ({
                value: member.userId,
                label:
                  member.userId === viewer?.userId
                    ? `${member.name} ${t('properties.you')}`
                    : member.name,
              }))}
              value={owner}
              disabled={!members.data}
              onChange={setOwnerUserId}
            />
            <FieldDescription>{t('issueForm.ownerHint')}</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor='pm-issue-executor'>
              {t('properties.executor')}
            </FieldLabel>
            <PmExecutorSelect
              id='pm-issue-executor'
              value={executor}
              others={otherExecutors}
              members={members.data ?? []}
              onChange={setChosenExecutor}
            />
          </Field>
          <Field className='sm:col-span-2'>
            <FieldLabel htmlFor='pm-issue-labels'>
              {t('properties.labels')}
            </FieldLabel>
            <LabelsField
              id='pm-issue-labels'
              labels={labels.data ?? []}
              value={labelIds}
              canCreate={canUseSetting(viewer, 'pm.labels', 'update')}
              onChange={setLabelIds}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor='pm-issue-start'>{t('dates.start')}</FieldLabel>
            <DateField
              id='pm-issue-start'
              size='default'
              value={startDate}
              clearLabel={t('dates.clearStart')}
              onChange={setStartDate}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor='pm-issue-due'>{t('dates.due')}</FieldLabel>
            <DateField
              id='pm-issue-due'
              size='default'
              value={dueDate}
              clearLabel={t('dates.clearDue')}
              onChange={setDueDate}
            />
          </Field>
        </div>
      </FieldGroup>
    </form>
  );
}

export function NewIssueFooter({
  submitting,
  uploading = false,
  startNow = true,
}: {
  readonly submitting: boolean;
  readonly uploading?: boolean;
  /** Whether the form starts the issue right away: the button says so. */
  readonly startNow?: boolean;
}): ReactElement {
  const { t } = useTranslation(ACCESS_NAMESPACE);
  const { close } = useRouteOverlay();
  return (
    <>
      <Button
        type='button'
        variant='outline'
        disabled={submitting}
        onClick={() => void close()}
      >
        {t('actions.cancel')}
      </Button>
      <Button type='submit' form={FORM_ID} disabled={submitting || uploading}>
        {submitting ? <Spinner data-icon='inline-start' /> : null}
        {submitting
          ? t('common.creating')
          : startNow
            ? t('issueForm.createAndStart')
            : t('common.create')}
      </Button>
    </>
  );
}
