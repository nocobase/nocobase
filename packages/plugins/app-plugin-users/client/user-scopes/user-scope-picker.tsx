import { ApiClientError, useApiClient } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  GripVerticalIcon,
  PlusIcon,
  Trash2Icon,
  UsersIcon,
} from 'lucide-react';
import { cn } from 'cn';
import {
  Component,
  Suspense,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import { Badge } from '../components/ui/badge.js';
import { Button } from '../components/ui/button.js';
import { Label } from '../components/ui/label.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu.js';
import { Skeleton } from '../components/ui/skeleton.js';
import { USERS_NAMESPACE } from '../namespace.js';
import {
  UsersClient,
  type ResolvedUserScope,
  type UserScopeCondition,
  type UserScopeUser,
} from '../user-client.js';
import { AlwaysMultipleContext } from './choice-mode.js';
import { PersonField } from './person-field.js';
import {
  useUserScopeTypes,
  type UserScopeChoice,
  type UserScopeGroupKey,
  type UserScopeScene,
  type UserScopeTypeDefinition,
} from './registry.js';
import { UserScopeTrace } from './trace.js';

const DEFAULT_SCENE: UserScopeScene = {
  subject: false,
  variables: false,
  fields: [],
};

export interface UserScopePickerProps {
  readonly scene?: UserScopeScene;
  /** The conditions, in the order the resolved people follow. */
  readonly value: readonly UserScopeCondition[];
  readonly onChange: (value: UserScopeCondition[]) => void;
  readonly disabled?: boolean;
  /** Shows the Preview button, which asks the server whom the complete conditions name. Defaults to true. */
  readonly preview?: boolean;
  /** Offer multiple choices immediately in role and other choice fields, with no mode switch. */
  readonly alwaysMultiple?: boolean;
  /** How many resolved people the preview names; the rest are counted. Defaults to 20. */
  readonly previewSize?: number;
  /**
   * Whom the preview resolves conditions relative to a person for, such as "my department's leaders": the person who
   * would start the work. Without it, previewing such a condition first asks whom to preview for.
   */
  readonly previewSubjectId?: string;
  /** The label of the field that asks whom to preview for, already translated. Defaults to "Preview for". */
  readonly previewSubjectLabel?: string;
  /**
   * Why the preview cannot run yet, such as the person to preview for still loading. When set, the Preview button is
   * disabled and this text is shown beside it.
   */
  readonly previewUnavailable?: string;
  readonly className?: string;
}

type ConditionErrors = ReadonlyMap<number, string>;

const NO_ERRORS: ConditionErrors = new Map();

/** A preview, for the configuration whose `scopeKey` is `key`. */
type PreviewState =
  | {
      readonly key: string;
      readonly status: 'loading';
      readonly errors: ConditionErrors;
    }
  | {
      readonly key: string;
      readonly status: 'done';
      readonly result: ResolvedUserScope;
      readonly errors: ConditionErrors;
    }
  /** The server refused, or the picker found, conditions that cannot resolve; `errors` marks them. */
  | {
      readonly key: string;
      readonly status: 'refused';
      readonly errors: ConditionErrors;
    }
  | {
      readonly key: string;
      readonly status: 'failed';
      readonly message: string;
      readonly errors: ConditionErrors;
    };

type ConditionState =
  'unknown' | 'invalid' | 'incomplete' | 'ready' | 'unavailable' | 'variables';

/**
 * Edits a user scope: an ordered list of conditions, each one of the condition types registered on
 * `userScopeTypesToken`, such as specific users, users with a role, or a type another plugin adds. Conditions can be
 * added, reordered and removed, and the preview shows whom the server resolves them to, with a refused condition
 * marked where it is. The value is what `userScopeServiceToken.resolve()` and `POST /api/users/scopes/resolve` take.
 */
export function UserScopePicker({
  value,
  onChange,
  disabled = false,
  preview: showPreview = true,
  scene: hostScene = DEFAULT_SCENE,
  alwaysMultiple = false,
  previewSize = 20,
  previewSubjectId: hostSubjectId,
  previewSubjectLabel,
  previewUnavailable,
  className,
}: UserScopePickerProps): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const types = useUserScopeTypes();
  const subjectLabel = hostScene.subjectLabel ?? t('userScopes.subject');
  const scene = useMemo(
    () => ({ ...hostScene, subjectLabel }),
    [hostScene, subjectLabel],
  );
  const api = useApiClient();
  const client = useMemo(() => new UsersClient(api), [api]);
  const keys = useConditionKeys(value);
  const [dragging, setDragging] = useState<number>();
  const [over, setOver] = useState<number>();
  const list = useRef<HTMLOListElement>(null);
  const sortable = !disabled && value.length > 1;
  const endDrag = () => {
    setDragging(undefined);
    setOver(undefined);
  };
  const idBase = useId();
  // The preview belongs to the configuration it was asked for: a different value, whether edited here or replaced by
  // the caller, shows none of it, and an answer that arrives after another preview started is dropped.
  const [previewState, setPreviewState] = useState<PreviewState>();
  const request = useRef(0);
  // Whom to preview for, when a condition depends on it and the host names nobody.
  const [askSubject, setAskSubject] = useState(false);
  const [person, setPerson] = useState<UserScopeUser>();
  const relative = value.some((condition) =>
    needsSubject(
      types.find((item) => item.key === condition.type),
      condition.params,
    ),
  );
  const previewSubjectId = hostSubjectId ?? (relative ? person?.id : undefined);
  const valueKey = useMemo(
    () => `${previewSubjectId ?? ''}:${scopeKey(value)}`,
    [value, previewSubjectId],
  );
  const offered = offeredChoices(types, scene);
  const menu = scene.groups
    ? scene.groups.flatMap(({ key, title }) => {
        const items = offered.filter((entry) => entry.group === key);
        return items.length ? [{ key, title, items }] : [];
      })
    : offered.length
      ? [{ key: 'all', title: undefined, items: offered }]
      : [];
  const states = value.map((condition) =>
    conditionState(
      types.find((item) => item.key === condition.type),
      condition.params,
      scene,
    ),
  );

  const preview =
    showPreview &&
    !states.includes('variables') &&
    !states.includes('unavailable');
  const current =
    preview && previewState?.key === valueKey ? previewState : undefined;
  const result = current?.status === 'done' ? current.result : undefined;
  const errors = new Map(current?.errors);
  states.forEach((state, index) => {
    if (state === 'unavailable')
      errors.set(index, t('userScopes.errors.unavailable'));
  });

  const title = (
    named: Pick<
      UserScopeTypeDefinition,
      'title' | 'titleI18nKey' | 'titleI18nNs'
    >,
  ) =>
    named.titleI18nKey
      ? t(named.titleI18nKey, {
          ns: named.titleI18nNs,
          defaultValue: named.title,
          subject: subjectLabel,
        })
      : named.title;
  const titleOf = (type: UserScopeTypeDefinition, params: unknown) =>
    title(choiceOf(type, params) ?? type);

  // An edit drops the preview and any answer still on its way, so the configuration can be previewed again even when
  // the edit is undone and the conditions match the ones that were being previewed.
  const change = (
    next: UserScopeCondition[],
    list: readonly string[] = keys.list,
  ) => {
    request.current += 1;
    setPreviewState(undefined);
    keys.plan(next, list);
    onChange(next);
  };

  const add = ({ type, choice }: OfferedChoice) => {
    change(
      [...value, { type: type.key, params: choice.defaultParams() }],
      [...keys.list, create()],
    );
  };
  const remove = (index: number) => {
    change(
      value.filter((_, position) => position !== index),
      keys.list.filter((_, position) => position !== index),
    );
  };
  const move = (index: number, target: number) => {
    if (!sortable || index === target || target < 0 || target >= value.length)
      return;
    const next = [...value];
    next.splice(target, 0, ...next.splice(index, 1));
    const list = [...keys.list];
    list.splice(target, 0, ...list.splice(index, 1));
    change(next, list);
  };
  const cardAtPoint = (x: number, y: number) => {
    const card = document
      .elementFromPoint(x, y)
      ?.closest<HTMLElement>('[data-condition-index]');
    if (card && card.parentElement === list.current)
      return Number(card.dataset.conditionIndex);
    return undefined;
  };
  const replace = (index: number, params: unknown) => {
    const next = [...value];
    next[index] = { type: value[index].type, params };
    change(next);
  };

  const runPreview = (subjectId = previewSubjectId) => {
    const id = ++request.current;
    const key = `${subjectId ?? ''}:${scopeKey(value)}`;
    // The server resolves the whole list and refuses an unfinished or malformed condition, as it does when the scope
    // is used; such conditions are marked here without asking it.
    const local = new Map<number, string>();
    states.forEach((state, index) => {
      if (state === 'incomplete')
        local.set(index, t('userScopes.errors.incomplete'));
      if (state === 'invalid')
        local.set(index, t('userScopes.errors.invalidParams'));
    });
    if (local.size) {
      setPreviewState({ key, status: 'refused', errors: local });
      return;
    }
    if (relative && !subjectId) {
      setPreviewState(undefined);
      setAskSubject(true);
      return;
    }
    setPreviewState({ key, status: 'loading', errors: NO_ERRORS });
    client.resolveScope(value, previewSize, subjectId).then(
      (resolved) => {
        if (id !== request.current) return;
        setPreviewState({
          key,
          status: 'done',
          result: resolved,
          errors: NO_ERRORS,
        });
      },
      (error: unknown) => {
        if (id !== request.current) return;
        const refused = refusedCondition(error);
        const message = scopeErrorMessage(error, t, Boolean(subjectId));
        setPreviewState(
          refused !== undefined && refused < value.length
            ? { key, status: 'refused', errors: new Map([[refused, message]]) }
            : { key, status: 'failed', message, errors: NO_ERRORS },
        );
      },
    );
  };

  return (
    <div
      data-slot='user-scope-picker'
      className={cn('flex min-w-0 flex-col gap-3', className)}
    >
      {value.length === 0 ? (
        <p className='rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground'>
          {t('userScopes.empty')}
        </p>
      ) : (
        <>
          {value.length > 1 && (
            <p id={`${idBase}-relation`} className='sr-only'>
              {t('userScopes.anyCondition')}
            </p>
          )}
          <ol
            ref={list}
            className='flex flex-col gap-2'
            aria-label={t('userScopes.conditions')}
            {...(value.length > 1
              ? { 'aria-describedby': `${idBase}-relation` }
              : {})}
          >
            {value.map((condition, index) => {
              const type = types.find((item) => item.key === condition.type);
              const label = t('userScopes.conditionLabel', {
                position: index + 1,
                title: type ? titleOf(type, condition.params) : condition.type,
              });
              const Editor = type?.Editor;
              const state = states[index];
              return (
                <li
                  key={keys.list[index]}
                  aria-label={label}
                  data-condition-index={index}
                  draggable={sortable}
                  onPointerDownCapture={(event) => {
                    if (!sortable || event.button !== 0 || !event.isPrimary)
                      return;
                    const card = event.currentTarget;
                    const target = event.target as Element;
                    if (!card.contains(target)) return;
                    const control = target.closest(
                      'button, input, textarea, select, a, label, [contenteditable=true], [role=combobox]',
                    );
                    const handle =
                      control?.hasAttribute('data-sort-handle') ?? false;
                    const canDrag = !control || handle;
                    card.draggable = canDrag && event.pointerType === 'mouse';
                    // Touch and pen drag only from the handle, so a finger anywhere else on the card scrolls the page.
                    if (!handle || event.pointerType === 'mouse') return;
                    event.preventDefault();
                    if (control instanceof HTMLElement)
                      control.focus({ preventScroll: true });
                    card.setPointerCapture(event.pointerId);
                    setDragging(index);
                  }}
                  onPointerMove={(event) => {
                    if (
                      dragging === index &&
                      event.currentTarget.hasPointerCapture(event.pointerId)
                    )
                      setOver(cardAtPoint(event.clientX, event.clientY));
                  }}
                  onPointerUp={(event) => {
                    if (
                      dragging !== index ||
                      !event.currentTarget.hasPointerCapture(event.pointerId)
                    )
                      return;
                    const target = cardAtPoint(event.clientX, event.clientY);
                    if (target !== undefined) move(index, target);
                    endDrag();
                  }}
                  onLostPointerCapture={(event) => {
                    if (
                      event.target === event.currentTarget &&
                      event.pointerType !== 'mouse'
                    )
                      endDrag();
                  }}
                  onPointerCancel={(event) => {
                    // Native mouse dragging sends pointercancel after dragstart.
                    if (event.pointerType !== 'mouse') endDrag();
                  }}
                  onDragStart={(event) => {
                    const card = event.currentTarget;
                    if (!sortable || !card.draggable || event.target !== card) {
                      event.preventDefault();
                      return;
                    }
                    event.dataTransfer.effectAllowed = 'move';
                    event.dataTransfer.setData('text/plain', label);
                    setDragging(index);
                  }}
                  onDragOver={(event) => {
                    if (dragging === undefined) return;
                    event.preventDefault();
                    setOver(index);
                  }}
                  onDrop={(event) => {
                    if (dragging === undefined) return;
                    event.preventDefault();
                    move(dragging, index);
                    endDrag();
                  }}
                  onDragEnd={endDrag}
                  className={cn(
                    'group/condition flex min-w-0 flex-col gap-2 rounded-lg border bg-card p-3',
                    dragging === index && 'opacity-50',
                    over === index && dragging !== index && 'border-ring',
                    errors.has(index) && 'border-destructive',
                  )}
                >
                  <div className='flex items-center gap-2'>
                    {sortable && (
                      <Button
                        type='button'
                        variant='ghost'
                        size='icon-sm'
                        className='-ms-1 cursor-grab touch-none text-muted-foreground active:cursor-grabbing'
                        aria-label={t('userScopes.reorder', { label })}
                        data-sort-handle
                        aria-keyshortcuts='ArrowUp ArrowDown'
                        onKeyDown={(event) => {
                          if (
                            event.key !== 'ArrowUp' &&
                            event.key !== 'ArrowDown'
                          )
                            return;
                          event.preventDefault();
                          move(
                            index,
                            index + (event.key === 'ArrowUp' ? -1 : 1),
                          );
                        }}
                      >
                        <GripVerticalIcon aria-hidden />
                      </Button>
                    )}
                    <span className='flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium tabular-nums'>
                      {index + 1}
                    </span>
                    <span className='min-w-0 flex-1 truncate text-sm font-medium'>
                      {type ? titleOf(type, condition.params) : condition.type}
                    </span>
                    <Button
                      type='button'
                      variant='ghost'
                      size='icon-sm'
                      className='opacity-0 group-hover/condition:opacity-100 group-focus-within/condition:opacity-100 [@media(hover:none)]:opacity-100'
                      aria-label={t('userScopes.remove', { label })}
                      disabled={disabled}
                      onClick={() => remove(index)}
                    >
                      <Trash2Icon />
                    </Button>
                  </div>
                  {!type || !Editor ? (
                    <p className='text-sm text-destructive'>
                      {t('userScopes.unknownType', { type: condition.type })}
                    </p>
                  ) : state === 'invalid' ? (
                    <InvalidCondition
                      disabled={disabled}
                      onReset={() => replace(index, type.defaultParams())}
                    />
                  ) : (
                    <EditorBoundary
                      params={condition.params}
                      fallback={
                        <InvalidCondition
                          disabled={disabled}
                          onReset={() => replace(index, type.defaultParams())}
                        />
                      }
                    >
                      <AlwaysMultipleContext.Provider value={alwaysMultiple}>
                        <Suspense
                          fallback={<Skeleton className='h-9 w-full' />}
                        >
                          <Editor
                            scene={scene}
                            value={condition.params}
                            label={label}
                            disabled={disabled}
                            {...(errors.has(index)
                              ? {
                                  error: errors.get(index),
                                  errorId: `${idBase}-${index}-error`,
                                }
                              : {})}
                            onChange={(params) => replace(index, params)}
                          />
                        </Suspense>
                      </AlwaysMultipleContext.Provider>
                    </EditorBoundary>
                  )}
                  {errors.has(index) && (
                    <p
                      id={`${idBase}-${index}-error`}
                      className='text-sm text-destructive'
                    >
                      {errors.get(index)}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        </>
      )}
      <div className='flex flex-wrap items-center gap-2'>
        <DropdownMenu>
          <DropdownMenuTrigger
            disabled={disabled || menu.length === 0}
            render={<Button type='button' variant='outline' size='sm' />}
          >
            <PlusIcon />
            {t('userScopes.addCondition')}
          </DropdownMenuTrigger>
          <DropdownMenuContent className='w-auto min-w-48'>
            {menu.map((group) => (
              <DropdownMenuGroup key={group.key}>
                {group.title && (
                  <DropdownMenuLabel>{group.title}</DropdownMenuLabel>
                )}
                {group.items.map((entry) => (
                  <DropdownMenuItem
                    key={`${entry.type.key}:${entry.choice.key}`}
                    onClick={() => add(entry)}
                  >
                    {title(entry.choice)}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        {preview && (
          <Button
            type='button'
            variant='ghost'
            size='sm'
            disabled={
              disabled ||
              current?.status === 'loading' ||
              value.length === 0 ||
              Boolean(previewUnavailable)
            }
            {...(previewUnavailable
              ? { 'aria-describedby': `${idBase}-preview-unavailable` }
              : {})}
            onClick={() => runPreview()}
          >
            <UsersIcon />
            {current?.status === 'loading'
              ? t('userScopes.previewing')
              : t('userScopes.preview')}
          </Button>
        )}
        {preview && previewUnavailable && (
          <p
            id={`${idBase}-preview-unavailable`}
            role='status'
            className='text-sm text-muted-foreground'
          >
            {previewUnavailable}
          </p>
        )}
      </div>
      {preview && askSubject && relative && !hostSubjectId && (
        <div className='flex max-w-sm flex-col gap-1.5'>
          <Label htmlFor={`${idBase}-subject`}>
            {previewSubjectLabel ?? t('userScopes.previewFor')}
          </Label>
          <PersonField
            id={`${idBase}-subject`}
            value={person}
            disabled={disabled}
            placeholder={t('userScopes.previewForPlaceholder')}
            onChange={(next) => {
              setPerson(next);
              runPreview(next.id);
            }}
          />
        </div>
      )}
      {preview && current?.status === 'failed' && (
        <p role='alert' className='text-sm text-destructive'>
          {current.message}
        </p>
      )}
      {preview && current?.status === 'refused' && (
        <p role='alert' className='text-sm text-destructive'>
          {t('userScopes.previewRefused')}
        </p>
      )}
      {preview && result && (
        <section
          aria-label={t('userScopes.previewResult')}
          aria-live='polite'
          className='flex flex-col gap-2 rounded-lg bg-muted/50 p-3'
        >
          <p className='text-sm font-medium'>
            {t('userScopes.resolvedCount', { count: result.total })}
          </p>
          {result.users.length > 0 && (
            <ol className='flex flex-wrap gap-1.5'>
              {result.users.map((user) => (
                <li key={user.id}>
                  <Badge variant='secondary' title={user.email}>
                    {user.name}
                  </Badge>
                </li>
              ))}
              {result.total > result.users.length && (
                <li className='text-xs text-muted-foreground self-center'>
                  {t('userScopes.andMore', {
                    count: result.total - result.users.length,
                  })}
                </li>
              )}
            </ol>
          )}
          {!!result.traces?.length && (
            <div className='flex flex-col gap-1 border-t pt-2'>
              <p className='text-xs text-muted-foreground'>
                {t('userScopes.trace.title')}
              </p>
              <ul className='flex flex-col gap-1 text-sm'>
                {result.traces.map((trace) => (
                  <li key={trace.condition} className='break-words'>
                    {trace.withheld ? (
                      t('userScopes.trace.withheld')
                    ) : (
                      <UserScopeTrace
                        subject={result.subject?.name ?? person?.name}
                        steps={trace.steps}
                        users={trace.users}
                        total={trace.total}
                      />
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

/** Identifies a configuration by content, so a preview is shown only beside the conditions it resolved. */
function scopeKey(value: readonly UserScopeCondition[]): string {
  try {
    return JSON.stringify(value);
  } catch {
    // Parameters that cannot be serialized cannot be sent either; such a configuration never shows a preview.
    return `unserializable:${Math.random()}`;
  }
}

function available(
  type: UserScopeTypeDefinition,
  scene: UserScopeScene,
): boolean {
  return (
    (scene.types ? scene.types.includes(type.key) : !type.explicitOnly) &&
    (!type.requires?.subject || scene.subject) &&
    (!type.requires?.variables || scene.variables)
  );
}

interface OfferedChoice {
  readonly type: UserScopeTypeDefinition;
  readonly choice: Pick<
    UserScopeChoice,
    'key' | 'title' | 'titleI18nKey' | 'titleI18nNs' | 'defaultParams'
  >;
  readonly group: UserScopeGroupKey;
}

/** What the menu offers in this scene: each type once, or once for each of its choices. */
function offeredChoices(
  types: readonly UserScopeTypeDefinition[],
  scene: UserScopeScene,
): OfferedChoice[] {
  return types
    .filter((type) => !type.retired && available(type, scene))
    .flatMap((type) =>
      (type.choices ?? [type]).map((choice) => ({
        type,
        choice,
        order: choice.order ?? type.order ?? 0,
        requires: { ...type.requires, ...choice.requires },
      })),
    )
    .filter(
      ({ requires }) =>
        (!requires.subject || scene.subject) &&
        (!requires.variables || scene.variables),
    )
    .sort((left, right) => left.order - right.order)
    .map(({ type, choice, requires }) => ({
      type,
      choice,
      group: requires.subject
        ? 'subject'
        : requires.variables
          ? 'variables'
          : 'fixed',
    }));
}

/** The choice whose shape the parameters have, if the type has several. */
function choiceOf(
  type: UserScopeTypeDefinition,
  params: unknown,
): UserScopeChoice | undefined {
  try {
    if (type.validate && !type.validate(params)) return undefined;
    return type.choices?.find((choice) => choice.matches(params));
  } catch {
    return undefined;
  }
}

function needsSubject(
  type: UserScopeTypeDefinition | undefined,
  params: unknown,
): boolean {
  if (!type) return false;
  try {
    return Boolean(
      type.requires?.subject ||
      ((!type.validate || type.validate(params)) &&
        type.needs?.(params).subject),
    );
  } catch {
    return false;
  }
}

/** Whether a condition's saved parameters fit its type, and are complete enough to resolve. */
function conditionState(
  type: UserScopeTypeDefinition | undefined,
  params: unknown,
  scene: UserScopeScene,
): ConditionState {
  if (!type) return 'unknown';
  try {
    if (type.validate && !type.validate(params)) return 'invalid';
    if (!available(type, scene)) return 'unavailable';
    if (type.isComplete && !type.isComplete(params)) return 'incomplete';
    const needs = type.needs?.(params);
    if (needs?.subject && !scene.subject) return 'unavailable';
    if (type.requires?.variables || needs?.variables?.length)
      return scene.variables ? 'variables' : 'unavailable';
    return 'ready';
  } catch {
    // A type without `validate` whose `isComplete` cannot read these parameters.
    return 'invalid';
  }
}

/** What replaces the editor of a condition whose saved parameters it cannot show. */
function InvalidCondition({
  disabled,
  onReset,
}: {
  readonly disabled: boolean;
  readonly onReset: () => void;
}): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  return (
    <div className='flex flex-wrap items-center gap-2'>
      <p className='min-w-0 flex-1 text-sm text-destructive'>
        {t('userScopes.invalidCondition')}
      </p>
      <Button
        type='button'
        variant='outline'
        size='sm'
        disabled={disabled}
        onClick={onReset}
      >
        {t('userScopes.resetCondition')}
      </Button>
    </div>
  );
}

/**
 * Keeps an editor that throws on parameters it does not expect from taking the whole picker down: the condition shows
 * as invalid instead, with Reset and Remove, and the editor is tried again once its parameters change.
 */
const PENDING: unique symbol = Symbol('pending');

interface EditorBoundaryProps {
  /** The parameters the editor shows; a change gives the editor another try. */
  readonly params: unknown;
  readonly fallback: ReactNode;
  readonly children: ReactNode;
}

interface EditorBoundaryState {
  readonly failed: boolean;
  /** The parameters the editor failed on. */
  readonly failedFor: unknown;
}

class EditorBoundary extends Component<
  EditorBoundaryProps,
  EditorBoundaryState
> {
  public override state: EditorBoundaryState = {
    failed: false,
    failedFor: undefined,
  };

  public static getDerivedStateFromError(): EditorBoundaryState {
    return { failed: true, failedFor: PENDING };
  }

  public static getDerivedStateFromProps(
    props: EditorBoundaryProps,
    state: EditorBoundaryState,
  ): EditorBoundaryState | null {
    if (!state.failed) return null;
    if (state.failedFor === PENDING)
      return { failed: true, failedFor: props.params };
    return state.failedFor === props.params
      ? null
      : { failed: false, failedFor: undefined };
  }

  public override render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

let conditionKeys = 0;
const create = (): string => `condition-${(conditionKeys += 1)}`;

/** Stable React keys for the conditions, so an editor keeps its own state when its condition moves. */
/**
 * Stable React keys for the conditions. The picker's own edits (adding, removing, moving, editing one) keep each
 * condition's key with it; any other value, such as a configuration loaded or replaced by the caller, gets fresh keys,
 * even when it has as many conditions, so no editor keeps the state of a condition that is gone.
 */
function useConditionKeys(value: readonly UserScopeCondition[]): {
  readonly list: readonly string[];
  /** Records the keys the next value from this picker's own edit takes. */
  plan(next: readonly UserScopeCondition[], list: readonly string[]): void;
} {
  const fresh = (length: number) => Array.from({ length }, create);
  const [state, setState] = useState<{
    readonly value: readonly UserScopeCondition[];
    readonly key: string;
    readonly list: readonly string[];
    /** The keys the picker's own next edit gives its conditions, recorded by `plan`. */
    readonly planned?: {
      readonly key: string;
      readonly list: readonly string[];
    };
  }>(() => ({ value, key: scopeKey(value), list: fresh(value.length) }));
  let current = state;
  if (state.value !== value) {
    const key = scopeKey(value);
    const plan = state.planned;
    const list =
      key === state.key && state.list.length === value.length
        ? state.list
        : plan?.key === key && plan.list.length === value.length
          ? plan.list
          : fresh(value.length);
    current = { value, key, list };
    setState(current);
  }
  return {
    list: current.list,
    plan: (next, list) => {
      setState((old) => ({ ...old, planned: { key: scopeKey(next), list } }));
    },
  };
}

/** The position of the condition the server refused, from the field violation `conditions.<index>…`. */
function refusedCondition(error: unknown): number | undefined {
  if (!(error instanceof ApiClientError)) return undefined;
  const payload = error.payload as
    { error?: { fieldViolations?: readonly { field?: string }[] } } | undefined;
  const field = payload?.error?.fieldViolations?.[0]?.field;
  const match = field ? /^conditions\.(\d+)/u.exec(field) : null;
  return match ? Number(match[1]) : undefined;
}

function scopeErrorMessage(
  error: unknown,
  t: (key: string) => string,
  forSomeone: boolean,
): string {
  if (error instanceof ApiClientError && error.reason === 'USER_NOT_FOUND')
    return t('userScopes.errors.previewSubjectMissing');
  // Who may view users can still be refused someone else's preview, which takes the right to edit that account.
  if (error instanceof ApiClientError && error.status === 403 && forSomeone)
    return t('userScopes.errors.previewForForbidden');
  // The preview resolves through the Users API, which only someone who may view users can call.
  if (error instanceof ApiClientError && error.status === 403)
    return t('userScopes.errors.previewForbidden');
  const reason = error instanceof ApiClientError ? error.reason : undefined;
  switch (reason) {
    case 'USER_SCOPE_TYPE_NOT_FOUND':
      return t('userScopes.errors.typeNotFound');
    case 'USER_SCOPE_REFERENCE_NOT_FOUND':
      return t('userScopes.errors.referenceNotFound');
    case 'USER_SCOPE_VARIABLES_REQUIRED':
      return t('userScopes.errors.unavailable');
    case 'USER_SCOPE_SUBJECT_REQUIRED':
      return t('userScopes.errors.subjectRequired');
    case 'INVALID_USER_SCOPE_PARAMS':
      return t('userScopes.errors.invalidParams');
    default:
      return t('userScopes.errors.previewFailed');
  }
}
