/**
 * Who starts an approval or takes part in a step, on the community version page (ui.md 5.5, 5.10): the people in
 * effect, whether this environment changed them, and, for who may configure people, the picker that changes them in
 * place, going back to the defaults, and a new version for one that can no longer change.
 */
import { useToaster } from '@nocobase/app-client';
import {
  UserScopePicker,
  useUserPermission,
  useUserScopeTypes,
  type UserScopePickerProps,
} from '@nocobase/app-plugin-users/client';
import { Loader, Pencil, RotateCcw, UserPen } from 'lucide-react';
import {
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { useLocation } from 'react-router';

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '#components/ui/alert-dialog';
import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import { Label } from '#components/ui/label';
import { RadioGroup, RadioGroupItem } from '#components/ui/radio-group';
import { useFlowDescribers } from '../hooks/use-flow-describers.js';
import { errorMessage } from '../lib/errors.js';
import { scopeSummary } from '../lib/flow-describe.js';
import { useApprovalFlowsTranslation } from '../lib/i18n.js';
import {
  readDocumentModel,
  type EnvPatch,
  type Flow,
  type UserScopeCondition,
} from '../../shared/definition.js';
import type { ApprovalEnvView } from '../../shared/management-views.js';
import { EnvironmentScopes } from './environment-scopes.js';
import {
  PeopleEditingContext,
  type PeopleEditing,
  type PeopleLinkState,
} from './people-editing.js';
import { Hint, Section } from './primitives.js';
import {
  keepPatch,
  restorePatch,
  sameConditions,
  savePatch,
  stepPeople,
  type StepPeople,
} from './step-people.js';

const linkState = (state: unknown): PeopleLinkState | undefined =>
  state && typeof state === 'object' && 'people' in state
    ? (state as PeopleLinkState)
    : undefined;

/** Marks a step whose default people this environment replaces. */
export function ModifiedBadge(): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  return (
    <Badge variant='secondary' className='h-5 px-1.5 text-xs font-normal'>
      {t('admin.environmentPeople.modified')}
    </Badge>
  );
}

/** Conditions in words, one line for each. */
function Conditions({
  conditions,
  env,
  stepKey,
  roleTitle,
  fieldTitle,
}: {
  readonly conditions: readonly UserScopeCondition[] | 'everyone';
  readonly env: ApprovalEnvView | undefined;
  readonly stepKey: string;
  readonly roleTitle: (key: string) => string;
  readonly fieldTitle?: ((name: string) => string) | undefined;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const describers = useFlowDescribers(fieldTitle);
  const types = useUserScopeTypes();
  if (conditions === 'everyone') return <p>{t('admin.start.allUsers')}</p>;
  return (
    <ul className='grid gap-1.5'>
      {conditions.map((condition) => {
        const kind = ['role', 'users'].includes(condition.type)
          ? types.find((type) => type.key === condition.type)
          : undefined;
        return (
          <li key={JSON.stringify(condition)} className='min-w-0 break-words'>
            {kind ? (
              <span className='block text-xs text-muted-foreground'>
                {kind.titleI18nKey
                  ? t(kind.titleI18nKey, {
                      ns: kind.titleI18nNs,
                      defaultValue: kind.title,
                    })
                  : kind.title}
              </span>
            ) : null}
            {scopeSummary(t, env, stepKey, roleTitle, [condition], describers)}
          </li>
        );
      })}
    </ul>
  );
}

/** The default conditions of a step in words, with the people an environment put in a placeholder left out. */
const defaultsOf = (step: StepPeople) =>
  step.defaultEveryone ? ('everyone' as const) : step.defaults;

export interface PeopleEditorProps {
  readonly flow: Flow;
  readonly env: ApprovalEnvView | undefined;
  /** `start` or the node's key. */
  readonly stepKey: string;
  /** The step's name, to say what was saved. */
  readonly name: string;
  /** The heading; without one, whatever holds the editor names it. */
  readonly title?: string;
  readonly roleTitle: (key: string) => string;
  readonly fieldTitle?: ((name: string) => string) | undefined;
}

/** The people of a step, with what this person may do about them. */
export function PeopleEditor(props: PeopleEditorProps): ReactElement | null {
  const editing = useContext(PeopleEditingContext);
  const step = stepPeople(props.flow, props.env, props.stepKey);
  if (!step) return null;
  // Another version, or another step, starts over.
  return (
    <StepPeopleView
      key={`${editing?.version.no ?? ''}:${step.key}`}
      {...props}
      step={step}
      editing={editing}
    />
  );
}

function StepPeopleView({
  env,
  stepKey,
  name,
  title,
  roleTitle,
  fieldTitle,
  step,
  editing,
}: PeopleEditorProps & {
  readonly step: StepPeople;
  readonly editing: PeopleEditing | undefined;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const toaster = useToaster();
  const link = linkState(useLocation().state);
  const linked = link?.people === stepKey;
  const [open, setOpen] = useState(linked && link?.edit === true);
  const [restoring, setRestoring] = useState(false);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // On a phone the panel is under the flow, out of sight.
    if (linked) box.current?.scrollIntoView?.({ block: 'center' });
  }, [linked]);

  const version = editing?.version;
  const editable = editing?.editable ?? false;
  const frozen = version?.frozen ?? false;
  const missing =
    !frozen && version?.missing.some((item) => item.nodeKey === stepKey);
  const unavailable = version?.unavailablePeople.includes(stepKey) ?? false;
  const outdated =
    !frozen && (version?.defaultsUpdated.includes(stepKey) ?? false);

  const apply = async (patch: EnvPatch, done: string): Promise<boolean> => {
    if (!editing) return false;
    setBusy(true);
    try {
      await editing.save(patch);
      toaster.show({ type: 'success', title: done });
      return true;
    } catch (error) {
      toaster.show({ type: 'error', title: errorMessage(t, error) });
      return false;
    } finally {
      setBusy(false);
    }
  };
  const words = { env, stepKey, roleTitle, fieldTitle };

  const badge = step.override ? <ModifiedBadge /> : undefined;
  const content = (
    <>
      <div ref={box} className='grid gap-2.5' data-slot='approval-step-people'>
        {open && editable && editing ? (
          <PeopleForm
            step={step}
            files={editing.version.files}
            live={editing.live}
            busy={busy}
            fieldTitle={fieldTitle}
            onDirty={editing.setDirty}
            onCancel={() => setOpen(false)}
            onSave={async (value) => {
              if (
                await apply(
                  savePatch(step, value),
                  t('admin.environmentPeople.saved', { step: name }),
                )
              )
                setOpen(false);
            }}
          />
        ) : (
          <>
            <div className='rounded-lg border border-input bg-card px-3 py-2.5 text-sm'>
              {step.everyone || step.current.length ? (
                <Conditions
                  {...words}
                  conditions={step.everyone ? 'everyone' : step.current}
                />
              ) : (
                <p className='text-(--status-warning)'>
                  {t(
                    stepKey === 'start'
                      ? 'admin.basic.initiatorsEmpty'
                      : 'admin.flowView.people.missing',
                  )}
                </p>
              )}
            </div>
            {missing || unavailable ? (
              <Hint tone='warning'>
                {t(
                  `admin.environmentPeople.${unavailable ? 'unavailableStep' : 'missingStep'}`,
                )}
              </Hint>
            ) : null}
            {outdated ? (
              <div
                role='status'
                className='grid gap-2 rounded-lg bg-muted px-3 py-2.5 text-xs'
              >
                <p>{t('admin.environmentPeople.defaultsChanged')}</p>
                <div className='grid gap-1'>
                  <p className='font-medium'>
                    {t('admin.environmentPeople.newDefault')}
                  </p>
                  <Conditions {...words} conditions={defaultsOf(step)} />
                </div>
              </div>
            ) : null}
            {editable ? (
              <div className='flex flex-wrap items-center gap-2'>
                <Button
                  size='sm'
                  variant='outline'
                  disabled={busy}
                  onClick={() => setOpen(true)}
                >
                  <Pencil aria-hidden />
                  {t('admin.environmentPeople.edit')}
                </Button>
                {step.restorable ? (
                  <Button
                    size='sm'
                    variant='ghost'
                    disabled={busy}
                    onClick={() => setRestoring(true)}
                  >
                    <RotateCcw aria-hidden />
                    {t('admin.environmentPeople.restore')}
                  </Button>
                ) : null}
                {outdated ? (
                  <Button
                    size='sm'
                    variant='ghost'
                    disabled={busy}
                    onClick={() =>
                      void apply(
                        keepPatch(step),
                        t('admin.environmentPeople.kept', { step: name }),
                      )
                    }
                  >
                    {t('admin.environmentPeople.keep')}
                  </Button>
                ) : null}
              </div>
            ) : editing?.adjust ? (
              <div className='flex flex-wrap items-center gap-x-3 gap-y-2'>
                <Button
                  size='sm'
                  variant='outline'
                  disabled={editing.adjusting}
                  onClick={() => editing.adjust?.(stepKey)}
                >
                  <UserPen aria-hidden />
                  {t('admin.environmentPeople.adjust')}
                </Button>
                <p className='min-w-0 flex-1 basis-48 text-xs text-muted-foreground'>
                  {t(
                    `admin.environmentPeople.${frozen ? 'frozenStep' : 'activeStep'}`,
                  )}
                </p>
              </div>
            ) : null}
          </>
        )}
      </div>
      <AlertDialog open={restoring} onOpenChange={setRestoring}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('admin.environmentPeople.restoreTitle', { step: name })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('admin.environmentPeople.restoreDescription')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className='rounded-lg border px-3 py-2.5 text-sm'>
            <Conditions {...words} conditions={defaultsOf(step)} />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('center.dialog.cancel')}</AlertDialogCancel>
            <Button
              disabled={busy}
              onClick={() =>
                void apply(
                  restorePatch(step),
                  t('admin.environmentPeople.restored', { step: name }),
                ).then(() => setRestoring(false))
              }
            >
              {t('admin.environmentPeople.restore')}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
  return title ? (
    <Section title={title} aside={badge}>
      {content}
    </Section>
  ) : (
    <div className='grid justify-items-start gap-2.5 *:w-full *:data-[slot=badge]:w-fit'>
      {badge}
      {content}
    </div>
  );
}

/** Edits the people of one step; nothing changes until it is saved. */
function PeopleForm(props: PeopleFormProps): ReactElement {
  return (
    <EnvironmentScopes>
      <PeopleFields {...props} />
    </EnvironmentScopes>
  );
}

interface PeopleFormProps {
  readonly step: StepPeople;
  readonly files: Readonly<Record<string, string>>;
  readonly live: boolean;
  readonly busy: boolean;
  readonly fieldTitle?: ((name: string) => string) | undefined;
  readonly onDirty: (dirty: boolean) => void;
  readonly onCancel: () => void;
  readonly onSave: (
    value: readonly UserScopeCondition[] | 'everyone',
  ) => Promise<void>;
}

function PeopleFields({
  step,
  files,
  live,
  busy,
  fieldTitle = (name) => name,
  onDirty,
  onCancel,
  onSave,
}: PeopleFormProps): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const types = useUserScopeTypes();
  // The preview resolves through the Users API, which only someone who may view users can call.
  const canPreview = useUserPermission('view');
  const handling = step.field === 'assignee';
  // An environment cannot name the applicant as who handles a step, so a default doing so starts empty.
  const [people, setPeople] = useState(() => {
    const initial = step.current.filter(
      (entry) => !handling || entry.type !== 'applicant',
    );
    return { initial, value: initial };
  });
  const { initial, value } = people;
  const [everyone, setEveryone] = useState(step.everyone);
  const [discarding, setDiscarding] = useState(false);
  const dirty =
    everyone !== step.everyone ||
    (!everyone && !sameConditions(value, initial));
  useEffect(() => {
    onDirty(dirty);
    return () => onDirty(false);
  }, [dirty, onDirty]);

  const incomplete = value.some((entry) => {
    const type = types.find((item) => item.key === entry.type);
    return (
      !type ||
      (type.validate && !type.validate(entry.params)) ||
      (type.isComplete && !type.isComplete(entry.params))
    );
  });
  // Nobody has to receive a copy where the flow leaves it to this environment.
  const mayBeEmpty = step.field === 'to' && step.placeholder;
  const problem = everyone
    ? undefined
    : !value.length && !mayBeEmpty
      ? t('admin.environmentPeople.needPeople')
      : incomplete
        ? t('admin.environmentPeople.incomplete')
        : undefined;

  const variables = step.key !== 'start';
  const scene: UserScopePickerProps['scene'] = {
    subject: true,
    subjectLabel: t('admin.flowView.people.subject'),
    variables,
    // Who may start is decided before there is an applicant or a form.
    groups: (variables
      ? (['subject', 'fixed', 'variables'] as const)
      : (['fixed'] as const)
    ).map((key) => ({ key, title: t(`admin.environmentPeople.group_${key}`) })),
    types: types
      .filter(({ key, explicitOnly }) =>
        key === 'applicant'
          ? step.field === 'to'
          : !explicitOnly && key !== 'subjectId',
      )
      .map(({ key }) => key),
    fields: variables
      ? (readDocumentModel(files['model.json'])?.fields ?? []).map((field) => ({
          path: 'values.' + field.name,
          title: fieldTitle(field.name),
          type: field.type,
          ...(field.target ? { target: field.target } : {}),
          multiple: ['hasMany', 'belongsToMany'].includes(field.type),
        }))
      : [],
  };

  return (
    <div className='grid min-w-0 gap-3'>
      {step.defaultEveryone ? (
        <RadioGroup
          value={everyone ? 'all' : 'selected'}
          onValueChange={(next) => setEveryone(next === 'all')}
          disabled={busy}
          aria-label={t('admin.start.who')}
          className='flex flex-wrap gap-x-5 gap-y-2'
        >
          {(['all', 'selected'] as const).map((option) => (
            <Label key={option} className='font-normal'>
              <RadioGroupItem value={option} />
              {t(
                `admin.start.${option === 'all' ? 'allUsers' : 'selectedUsers'}`,
              )}
            </Label>
          ))}
        </RadioGroup>
      ) : null}
      {everyone ? null : (
        <UserScopePicker
          value={value}
          onChange={(next) => setPeople((held) => ({ ...held, value: next }))}
          scene={scene}
          disabled={busy}
          alwaysMultiple
          preview={canPreview}
          previewSubjectLabel={t('admin.environmentPeople.previewFor')}
        />
      )}
      {step.key === 'start' && !step.defaultEveryone ? (
        <Hint>{t('admin.environmentPeople.everyoneLocked')}</Hint>
      ) : null}
      {handling && step.current.some((entry) => entry.type === 'applicant') ? (
        <Hint>{t('admin.environmentPeople.applicantReplaced')}</Hint>
      ) : null}
      {live ? <Hint>{t('admin.environmentPeople.liveHint')}</Hint> : null}
      {dirty && problem ? <Hint tone='warning'>{problem}</Hint> : null}
      <div className='flex flex-wrap justify-end gap-2'>
        <Button
          size='sm'
          variant='outline'
          disabled={busy}
          onClick={() => (dirty ? setDiscarding(true) : onCancel())}
        >
          {t('center.dialog.cancel')}
        </Button>
        <Button
          size='sm'
          disabled={busy || !dirty || Boolean(problem)}
          onClick={() => void onSave(everyone ? 'everyone' : value)}
        >
          {busy ? <Loader aria-hidden className='animate-spin' /> : null}
          {t('admin.environmentPeople.save')}
        </Button>
      </div>
      <AlertDialog open={discarding} onOpenChange={setDiscarding}>
        <AlertDialogContent size='sm'>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('admin.environmentPeople.discardTitle')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('center.leave.description')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {t('admin.environmentPeople.keepEditing')}
            </AlertDialogCancel>
            <Button variant='destructive' onClick={onCancel}>
              {t('admin.environmentPeople.discard')}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
