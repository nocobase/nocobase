/**
 * The one dialog every task and document operation uses (ui.md 3.4): the operation's name as the title, its
 * explanation and inputs, "Cancel" and "Confirm …". A network failure keeps it open with the same request id; a
 * business error is shown in it and keeps what was typed.
 */
import { firstAnswer, useApprovalSlots } from '../extensions/slots.js';
import { Children, useState, type ReactElement, type ReactNode } from 'react';

import type { AvailableAction } from '../../shared/actions.js';
import type { ApprovalDocument, ApprovalUserRef } from '../../shared/views.js';
import { actionLabel, type ApprovalActionButton } from '../action-buttons.js';
import { useApprovalApi } from '#hooks/use-approval-api';
import { Checkbox } from '#components/ui/checkbox';
import { Button } from '#components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#components/ui/dialog';
import { Field, FieldError, FieldLabel } from '#components/ui/field';
import { RadioGroup, RadioGroupItem } from '#components/ui/radio-group';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '#components/ui/sheet';
import { Spinner } from '#components/ui/spinner';
import { Textarea } from '#components/ui/textarea';
import { useIsMobile } from '#hooks/use-mobile';
import { useRequestId } from '#hooks/use-request-id';
import { errorMessage, errorReason, isNetworkError } from '#lib/errors';
import {
  useApprovalFlowsTranslation,
  useContributionTranslation,
} from '#lib/i18n';
import {
  commentRule,
  type Operation,
  type OperationInput,
} from '#extensions/operations';
import { PersonPicker } from './person-picker.js';

export function ActionDialog({
  operation,
  document,
  contexts,
  onClose,
  onConfirm,
}: {
  operation: Operation | null;
  document: ApprovalDocument;
  /** Each choice's explanation, recomputed by the page from what it has loaded since the dialog opened. */
  contexts?: Readonly<Record<string, Operation['context']>> | undefined;
  onClose: () => void;
  onConfirm: (input: OperationInput) => Promise<void>;
}): ReactElement {
  const mobile = useIsMobile();
  const opT = useContributionTranslation(operation?.namespace);
  const open = operation !== null;
  // While a request is in flight the dialog stays open, so its request id and outcome are not lost.
  const [busyFor, setBusyFor] = useState<Operation | null>(null);
  const busy = busyFor !== null && busyFor === operation;
  // The seat chosen among several; the explanation follows it (its step, its owner, why it is vacant).
  const [choiceFor, setChoiceFor] = useState<{
    operation: Operation | null;
    id?: string;
  }>({ operation: null });
  const choice =
    (choiceFor.operation === operation ? choiceFor.id : undefined) ??
    operation?.task?.id ??
    operation?.choices?.[0]?.id;
  const context =
    (choice !== undefined
      ? (contexts?.[choice] ?? operation?.contexts?.[choice])
      : undefined) ?? operation?.context;
  const close = () => {
    if (!busy) onClose();
  };
  const title = operation ? opT(`center.op.${operation.kind}.title`) : '';
  const description = operation
    ? opT(`center.op.${operation.kind}.description`, {
        defaultValue: '',
        ...context,
      })
    : '';
  const body = operation ? (
    <OperationBody
      key={`${operation.kind}-${operation.task?.id ?? ''}`}
      operation={operation}
      document={document}
      context={context}
      choice={choice}
      onChoice={(id) => setChoiceFor({ operation, id })}
      onBusy={(value) => setBusyFor(value ? operation : null)}
      onClose={close}
      onConfirm={onConfirm}
      mobile={mobile}
    />
  ) : null;
  if (mobile)
    return (
      <Sheet open={open} onOpenChange={(next) => (next ? undefined : close())}>
        {/* A fixed header and footer around a scrolling body keep «Confirm» in view under the picker and comment. */}
        <SheetContent
          side='bottom'
          className='flex max-h-[90dvh] flex-col gap-0 p-0'
        >
          <SheetHeader className='border-b'>
            <SheetTitle>{title}</SheetTitle>
            {description ? (
              <SheetDescription>{description}</SheetDescription>
            ) : null}
          </SheetHeader>
          {body}
        </SheetContent>
      </Sheet>
    );
  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : close())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? (
            <DialogDescription>{description}</DialogDescription>
          ) : null}
        </DialogHeader>
        {body}
      </DialogContent>
    </Dialog>
  );
}

function OperationBody({
  operation,
  document,
  context,
  choice,
  onChoice,
  onBusy,
  onClose,
  onConfirm,
  mobile,
}: {
  operation: Operation;
  document: ApprovalDocument;
  context: Operation['context'];
  choice: string | undefined;
  onChoice: (id: string) => void;
  onBusy: (busy: boolean) => void;
  onClose: () => void;
  onConfirm: (input: OperationInput) => Promise<void>;
  mobile: boolean;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const requestId = useRequestId();
  const rule = commentRule(operation);
  const targets = operation.task?.returnTargets ?? [];
  const slots = useApprovalSlots();
  const opT = useContributionTranslation(operation.namespace);
  const Picker = operation.picker ?? slots.picker ?? PersonPicker;
  const people = operation.people;
  const [canSkip, setCanSkip] = useState(false);
  const [skipHooks, setSkipHooks] = useState(false);
  const [comment, setComment] = useState(operation.comment ?? '');
  const [target, setTarget] = useState<string | null>(
    targets[0] && targets.length === 1 ? targets[0].target : null,
  );
  const [chosen, setChosen] = useState<ApprovalUserRef[]>([]);
  const choices = operation.choices ?? [];
  const chosenTask =
    choices.find((item) => item.id === choice) ?? operation.task;
  const [busy, setBusy] = useState(false);
  const markBusy = (value: boolean) => {
    setBusy(value);
    onBusy(value);
  };
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);

  const confirm = async () => {
    const next: Record<string, string> = {};
    if (rule === 'required' && comment.trim() === '')
      next['comment'] = t('center.dialog.commentRequired');
    if (operation.kind === 'return' && !target)
      next['target'] = t('center.dialog.targetRequired');
    if (people && chosen.length === 0)
      next['people'] = t('center.dialog.personRequired');
    setProblems(next);
    if (Object.keys(next).length) return;
    markBusy(true);
    setFailure(null);
    try {
      await onConfirm({
        requestId: requestId.take(),
        ...(canSkip && skipHooks ? { skipHooks: true } : {}),
        ...(comment.trim() ? { comment: comment.trim() } : {}),
        ...(target ? { target } : {}),
        ...(chosen.length ? { people: chosen } : {}),
        ...(chosenTask ? { taskId: chosenTask.id } : {}),
      });
      requestId.settle();
    } catch (error) {
      if (!isNetworkError(error)) requestId.settle();
      if (
        operation.kind === 'terminate' &&
        errorReason(error) === 'HOOK_FAILED'
      )
        setCanSkip(true);
      if (errorReason(error) === 'COMMENT_REQUIRED')
        setProblems({ comment: t('center.dialog.commentRequired') });
      setFailure(errorMessage(opT, error));
    } finally {
      markBusy(false);
    }
  };

  const Footer = mobile ? SheetFooter : DialogFooter;
  const hint = opT(`center.op.${operation.kind}.hint`, {
    defaultValue: '',
    ...context,
    ...(operation.hintContext ? { context: operation.hintContext } : {}),
  });
  const fields: ReactNode = (
    <div
      className={
        mobile ? 'min-h-0 flex-1 space-y-4 overflow-y-auto p-4' : 'space-y-4'
      }
    >
      {hint ? <p className='text-sm text-muted-foreground'>{hint}</p> : null}
      {Children.toArray(
        slots.confirmations.map((confirmation) =>
          confirmation(operation, document),
        ),
      )}
      {choices.length > 1 ? (
        <Field>
          <FieldLabel>{t('center.dialog.task')}</FieldLabel>
          <RadioGroup
            value={choice ?? null}
            onValueChange={(value) => {
              onChoice(String(value));
              setChosen([]);
            }}
          >
            {choices.map((option) => (
              <label
                key={option.id}
                className='flex items-center gap-2 text-sm'
              >
                <RadioGroupItem value={option.id} />
                {[
                  option.nodeName,
                  option.assignee?.nickname ??
                    firstAnswer(slots.choiceLabels, option) ??
                    '—',
                ].join(t('center.flow.separator'))}
              </label>
            ))}
          </RadioGroup>
        </Field>
      ) : null}
      {operation.kind === 'return' ? (
        <Field data-invalid={problems['target'] ? true : undefined}>
          <FieldLabel>{t('center.dialog.returnTo')}</FieldLabel>
          <RadioGroup
            value={target}
            onValueChange={(value) => setTarget(String(value))}
          >
            {targets.map((option) => (
              <label
                key={option.target}
                className='flex items-center gap-2 text-sm'
              >
                <RadioGroupItem value={option.target} />
                {option.target === 'applicant'
                  ? t('center.dialog.applicant')
                  : option.name}
              </label>
            ))}
          </RadioGroup>
          {problems['target'] ? (
            <FieldError>{problems['target']}</FieldError>
          ) : null}
        </Field>
      ) : null}
      {people ? (
        <Field data-invalid={problems['people'] ? true : undefined}>
          <FieldLabel htmlFor='approval-picker'>
            {t('center.dialog.person')}
          </FieldLabel>
          <Picker
            taskId={chosenTask?.id}
            id='approval-picker'
            value={chosen}
            onChange={setChosen}
            multiple={people === 'many'}

            exclude={
              chosenTask?.assignee && operation.choices
                ? [chosenTask.assignee.id]
                : (operation.exclude ?? [])
            }
          />
          {problems['people'] ? (
            <FieldError>{problems['people']}</FieldError>
          ) : null}
        </Field>
      ) : null}
      {rule !== 'none' ? (
        <Field data-invalid={problems['comment'] ? true : undefined}>
          <FieldLabel htmlFor='approval-comment'>
            {t(
              operation.reason ||
                operation.kind === 'reject' ||
                operation.kind === 'return'
                ? 'center.dialog.reason'
                : 'center.dialog.comment',
            )}
            {rule === 'required' ? (
              <span className='text-destructive' aria-hidden>
                *
              </span>
            ) : null}
          </FieldLabel>
          <Textarea
            id='approval-comment'
            value={comment}
            maxLength={2000}
            aria-invalid={problems['comment'] ? true : undefined}
            onChange={(event) => setComment(event.target.value)}
          />
          {problems['comment'] ? (
            <FieldError>{problems['comment']}</FieldError>
          ) : null}
        </Field>
      ) : null}
      {failure ? (
        <p role='alert' className='text-sm text-destructive'>
          {failure}
        </p>
      ) : null}
      {canSkip ? (
        <div className='space-y-2 rounded-md border p-3 text-sm'>
          <label className='flex items-center gap-2 font-medium'>
            <Checkbox
              disabled={busy}
              checked={skipHooks}
              onCheckedChange={(value) => setSkipHooks(!!value)}
            />
            {t('center.op.terminate.skip')}
          </label>
          <p className='text-muted-foreground'>
            {t('center.op.terminate.warning')}
          </p>
        </div>
      ) : null}
    </div>
  );
  return (
    <>
      {fields}
      <Footer className={mobile ? 'border-t' : undefined}>
        <Button variant='outline' onClick={onClose} disabled={busy}>
          {t('center.dialog.cancel')}
        </Button>
        <Button
          variant={
            operation.destructive ||
            operation.kind === 'reject' ||
            operation.kind === 'cancel'
              ? 'destructive'
              : 'default'
          }
          onClick={() => void confirm()}
          disabled={busy}
        >
          {busy ? <Spinner /> : null}
          {skipHooks
            ? t('center.op.terminate.skip')
            : t('center.dialog.confirm', {
                action: opT(`center.op.${operation.kind}.title`),
              })}
        </Button>
      </Footer>
    </>
  );
}

export function ExtensionDialog({
  action,
  button,
  document,
  onClose,
  onSuccess,
}: {
  action: AvailableAction;
  button: ApprovalActionButton;
  document: ApprovalDocument;
  onClose: () => void;
  onSuccess: (next: ApprovalDocument) => Promise<void>;
}): ReactElement {
  const { t, i18n } = useApprovalFlowsTranslation();
  const api = useApprovalApi();
  const request = useRequestId();
  const [input, setInput] = useState<Record<string, unknown>>({});
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(false);
  const [error, setError] = useState('');
  const title = actionLabel(button, i18n.language);
  const Form = button.form;
  async function submit() {
    setBusy(true);
    setError('');
    const body = {
      key: action.key,
      taskId: action.taskId,
      revision: document.run?.revision,
      input,
    };
    let sent = retry;
    try {
      if (!retry) await api.precheckAction(document.id, body);
      sent = true;
      const next = await api.documentAction(document.id, 'executeAction', {
        ...body,
        requestId: request.take(),
      });
      await onSuccess(next);
      onClose();
    } catch (cause) {
      const uncertain = sent && isNetworkError(cause);
      if (!uncertain) request.settle();
      setRetry(uncertain);
      setError(errorMessage(t, cause));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent className='max-h-[90dvh] overflow-y-auto'>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form
          className='grid gap-4'
          onSubmit={(event) => {
            event.preventDefault();
            if (!busy) void submit();
          }}
        >
          <fieldset disabled={busy || retry} className='grid min-w-0 gap-4'>
            {Form ? (
              <Form
                document={document}
                action={action}
                value={input}
                onChange={setInput}
              />
            ) : (
              <Field>
                <FieldLabel htmlFor='approval-action-comment'>
                  {t('center.dialog.comment')}
                </FieldLabel>
                <Textarea
                  id='approval-action-comment'
                  required
                  maxLength={4000}
                  onChange={(event) =>
                    setInput({ comment: event.target.value })
                  }
                />
              </Field>
            )}
          </fieldset>
          {error ? <FieldError role='alert'>{error}</FieldError> : null}
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              disabled={busy}
              onClick={onClose}
            >
              {t('center.dialog.cancel')}
            </Button>
            <Button type='submit' disabled={busy}>
              {busy ? <Spinner /> : null}
              {retry ? t('center.form.retrySubmit') : title}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
