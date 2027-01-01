/**
 * Who starts an approval or takes part in a step, on the community version page (ui.md 5.5, 5.10): the people in
 * effect, whether this environment changed them, and, where they can be changed, the picker in their place, which
 * saves each complete change, and going back to the defaults.
 */
import { useToaster } from '@nocobase/app-client';
import {
  UserScopePicker,
  useUserPermission,
  useUserScopeTypes,
  type UserScopePickerProps,
} from '@nocobase/app-plugin-users/client';
import { RotateCcw } from 'lucide-react';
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
  const linked = linkState(useLocation().state)?.people === stepKey;
  const [restoring, setRestoring] = useState(false);
  const [busy, setBusy] = useState(false);
  // Restoring the default drops a change that is still held.
  const [restores, setRestores] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // The panel scrolls on its own, so its people may be out of sight.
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

  const save = async (patch: EnvPatch): Promise<boolean> => {
    if (!editing) return false;
    try {
      await editing.save(patch);
      return true;
    } catch (error) {
      toaster.show({ type: 'error', title: errorMessage(t, error) });
      return false;
    }
  };
  const apply = async (patch: EnvPatch, done: string): Promise<boolean> => {
    setBusy(true);
    const saved = await save(patch);
    setBusy(false);
    if (saved) toaster.show({ type: 'success', title: done });
    return saved;
  };
  const words = { env, stepKey, roleTitle, fieldTitle };

  const badge = step.override ? <ModifiedBadge /> : undefined;
  const content = (
    <>
      <div ref={box} className='grid gap-2.5' data-slot='approval-step-people'>
        {editable && editing ? (
          <EnvironmentScopes>
            <PeopleFields
              key={restores}
              step={step}
              files={editing.version.files}
              fieldTitle={fieldTitle}
              onDirty={editing.setDirty}
              onSave={(value) => save(savePatch(step, value))}
            />
          </EnvironmentScopes>
        ) : (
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
        )}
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
        {editable && (step.restorable || outdated) ? (
          <div className='flex flex-wrap items-center gap-2'>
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
        ) : null}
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
                ).then((restored) => {
                  setRestoring(false);
                  if (restored) setRestores((count) => count + 1);
                })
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

type PeopleValue = readonly UserScopeCondition[] | 'everyone';

/**
 * The people of one step as cards. A complete change is saved at once; one that would leave the step without people,
 * or names nobody yet, stays here until it is finished, and so does one that could not be saved.
 */
function PeopleFields({
  step,
  files,
  fieldTitle = (name) => name,
  onDirty,
  onSave,
}: {
  readonly step: StepPeople;
  readonly files: Readonly<Record<string, string>>;
  readonly fieldTitle?: ((name: string) => string) | undefined;
  readonly onDirty: (dirty: boolean, saveFailed?: boolean) => void;
  /** Resolves to whether the people were saved. */
  readonly onSave: (value: PeopleValue) => Promise<boolean>;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const types = useUserScopeTypes();
  // The preview resolves through the Users API, which only someone who may view users can call.
  const canPreview = useUserPermission('view');
  // What the cards show until it is saved.
  const [pending, setPending] = useState<PeopleValue>();
  const [failed, setFailed] = useState(false);
  const latest = useRef<PeopleValue>(undefined);
  const sending = useRef(0);
  const saved: PeopleValue = step.everyone ? 'everyone' : step.current;
  const value = pending ?? saved;
  const everyone = value === 'everyone';

  // Nobody has to receive a copy where the flow leaves it to this environment.
  const mayBeEmpty = step.field === 'to' && step.placeholder;
  const lacksPeople = !everyone && !value.length && !mayBeEmpty;
  const isComplete = (entry: UserScopeCondition): boolean => {
    const type = types.find((item) => item.key === entry.type);
    return (
      !!type &&
      (!type.validate || type.validate(entry.params)) &&
      (!type.isComplete || type.isComplete(entry.params))
    );
  };
  const canSave = (next: PeopleValue): boolean =>
    next === 'everyone' ||
    ((next.length > 0 || mayBeEmpty) && next.every(isComplete));
  const held = pending !== undefined && (failed || !canSave(pending));
  useEffect(() => {
    onDirty(held, failed);
    return () => onDirty(false);
  }, [held, failed, onDirty]);

  const show = (next: PeopleValue | undefined): void => {
    latest.current = next;
    setPending(next);
    setFailed(false);
  };
  const send = async (next: PeopleValue): Promise<void> => {
    show(next);
    sending.current += 1;
    const done = await onSave(next);
    sending.current -= 1;
    // A later change takes care of itself.
    if (latest.current !== next) return;
    if (done) show(undefined);
    else setFailed(true);
  };
  const change = (next: PeopleValue): void => {
    if (samePeople(next, value)) return;
    if (!sending.current && samePeople(next, saved)) show(undefined);
    else if (canSave(next)) void send(next);
    else show(next);
  };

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
        key === 'applicant' ? variables : !explicitOnly && key !== 'subjectId',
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
          onValueChange={(next) =>
            change(next === 'all' ? 'everyone' : step.current)
          }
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
          onChange={change}
          scene={scene}
          alwaysMultiple
          preview={canPreview}
          previewSubjectLabel={t('admin.environmentPeople.previewFor')}
        />
      )}
      {step.key === 'start' && !step.defaultEveryone ? (
        <Hint>{t('admin.environmentPeople.everyoneLocked')}</Hint>
      ) : null}
      {pending !== undefined && (failed || lacksPeople) ? (
        <div className='flex flex-wrap items-center gap-2'>
          <Hint tone='warning'>
            {t(
              `admin.environmentPeople.${failed ? 'saveFailed' : 'needPeople'}`,
            )}
          </Hint>
          {failed ? (
            <Button
              size='sm'
              variant='outline'
              onClick={() => void send(pending)}
            >
              {t('center.list.retry')}
            </Button>
          ) : null}
          <Button size='sm' variant='ghost' onClick={() => show(undefined)}>
            {t('admin.environmentPeople.discard')}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

const samePeople = (left: PeopleValue, right: PeopleValue): boolean =>
  left === 'everyone' || right === 'everyone'
    ? left === right
    : sameConditions(left, right);
