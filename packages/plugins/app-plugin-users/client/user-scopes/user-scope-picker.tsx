import { ApiClientError, useApiClient } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  ArrowDownIcon,
  ArrowUpIcon,
  PlusIcon,
  Trash2Icon,
  UsersIcon,
} from 'lucide-react';
import { cn } from 'cn';
import { useMemo, useRef, useState, type ReactElement } from 'react';

import { Badge } from '../components/ui/badge.js';
import { Button } from '../components/ui/button.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu.js';
import { USERS_NAMESPACE } from '../namespace.js';
import {
  UsersClient,
  type ResolvedUserScope,
  type UserScopeCondition,
} from '../user-client.js';
import { useUserScopeTypes, type UserScopeTypeDefinition } from './registry.js';

export interface UserScopePickerProps {
  /** The conditions, in the order the resolved people follow. */
  readonly value: readonly UserScopeCondition[];
  readonly onChange: (value: UserScopeCondition[]) => void;
  readonly disabled?: boolean;
  /** Shows the Preview button, which asks the server whom the complete conditions name. Defaults to true. */
  readonly preview?: boolean;
  /** How many resolved people the preview names; the rest are counted. Defaults to 20. */
  readonly previewSize?: number;
  readonly className?: string;
}

type ConditionErrors = ReadonlyMap<number, string>;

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
  preview = true,
  previewSize = 20,
  className,
}: UserScopePickerProps): ReactElement {
  const { t } = useTranslation(USERS_NAMESPACE);
  const types = useUserScopeTypes();
  const api = useApiClient();
  const client = useMemo(() => new UsersClient(api), [api]);
  const keys = useConditionKeys(value.length);
  const [result, setResult] = useState<ResolvedUserScope>();
  const [previewing, setPreviewing] = useState(false);
  const [previewError, setPreviewError] = useState<string>();
  const [errors, setErrors] = useState<ConditionErrors>(new Map());
  const request = useRef(0);

  const title = (type: UserScopeTypeDefinition) =>
    type.titleI18nKey
      ? t(type.titleI18nKey, { ns: type.titleI18nNs, defaultValue: type.title })
      : type.title;

  const change = (next: UserScopeCondition[]) => {
    // A changed scope makes the last preview and its refusals stale.
    request.current += 1;
    setResult(undefined);
    setPreviewError(undefined);
    setErrors(new Map());
    setPreviewing(false);
    onChange(next);
  };

  const add = (type: UserScopeTypeDefinition) => {
    keys.insert(value.length);
    change([...value, { type: type.key, params: type.defaultParams() }]);
  };
  const remove = (index: number) => {
    keys.remove(index);
    change(value.filter((_, position) => position !== index));
  };
  const move = (index: number, offset: -1 | 1) => {
    const target = index + offset;
    if (target < 0 || target >= value.length) return;
    keys.swap(index, target);
    const next = [...value];
    next.splice(target, 0, ...next.splice(index, 1));
    change(next);
  };

  const complete = value.filter((condition) => {
    const type = types.find((item) => item.key === condition.type);
    return !type || (type.isComplete?.(condition.params) ?? true);
  });

  const runPreview = () => {
    const id = ++request.current;
    setPreviewing(true);
    setPreviewError(undefined);
    setErrors(new Map());
    // Incomplete conditions are left out, so positions the server reports are mapped back to the full list.
    const positions = value.flatMap((condition, index) =>
      complete.includes(condition) ? [index] : [],
    );
    client.resolveScope(complete, previewSize).then(
      (resolved) => {
        if (id !== request.current) return;
        setResult(resolved);
        setPreviewing(false);
      },
      (error: unknown) => {
        if (id !== request.current) return;
        setPreviewing(false);
        setResult(undefined);
        const refused = refusedCondition(error);
        const message = scopeErrorMessage(error, t);
        if (refused !== undefined && positions[refused] !== undefined)
          setErrors(new Map([[positions[refused], message]]));
        else setPreviewError(message);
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
        <ol
          className='flex flex-col gap-2'
          aria-label={t('userScopes.conditions')}
        >
          {value.map((condition, index) => {
            const type = types.find((item) => item.key === condition.type);
            const label = t('userScopes.conditionLabel', {
              position: index + 1,
              title: type ? title(type) : condition.type,
            });
            const Editor = type?.Editor;
            return (
              <li
                key={keys.list[index]}
                aria-label={label}
                className={cn(
                  'flex min-w-0 flex-col gap-2 rounded-lg border bg-card p-3',
                  errors.has(index) && 'border-destructive',
                )}
              >
                <div className='flex items-center gap-2'>
                  <span className='flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium tabular-nums'>
                    {index + 1}
                  </span>
                  <span className='min-w-0 flex-1 truncate text-sm font-medium'>
                    {type ? title(type) : condition.type}
                  </span>
                  {index > 0 && (
                    <Badge variant='outline' className='hidden sm:inline-flex'>
                      {t('userScopes.or')}
                    </Badge>
                  )}
                  <div className='flex shrink-0 items-center'>
                    <Button
                      type='button'
                      variant='ghost'
                      size='icon-sm'
                      aria-label={t('userScopes.moveUp', { label })}
                      disabled={disabled || index === 0}
                      onClick={() => move(index, -1)}
                    >
                      <ArrowUpIcon />
                    </Button>
                    <Button
                      type='button'
                      variant='ghost'
                      size='icon-sm'
                      aria-label={t('userScopes.moveDown', { label })}
                      disabled={disabled || index === value.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      <ArrowDownIcon />
                    </Button>
                    <Button
                      type='button'
                      variant='ghost'
                      size='icon-sm'
                      aria-label={t('userScopes.remove', { label })}
                      disabled={disabled}
                      onClick={() => remove(index)}
                    >
                      <Trash2Icon />
                    </Button>
                  </div>
                </div>
                {Editor ? (
                  <Editor
                    value={condition.params}
                    label={label}
                    disabled={disabled}
                    {...(errors.has(index) ? { error: errors.get(index) } : {})}
                    onChange={(params) => {
                      const next = [...value];
                      next[index] = { type: condition.type, params };
                      change(next);
                    }}
                  />
                ) : (
                  <p className='text-sm text-destructive'>
                    {t('userScopes.unknownType', { type: condition.type })}
                  </p>
                )}
                {!Editor && errors.has(index) && (
                  <p className='text-sm text-destructive'>
                    {errors.get(index)}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      )}
      <div className='flex flex-wrap items-center gap-2'>
        <DropdownMenu>
          <DropdownMenuTrigger
            disabled={disabled || types.length === 0}
            render={<Button type='button' variant='outline' size='sm' />}
          >
            <PlusIcon />
            {t('userScopes.addCondition')}
          </DropdownMenuTrigger>
          <DropdownMenuContent className='w-auto min-w-48'>
            {types.map((type) => (
              <DropdownMenuItem key={type.key} onClick={() => add(type)}>
                {title(type)}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        {preview && (
          <Button
            type='button'
            variant='ghost'
            size='sm'
            disabled={disabled || previewing || complete.length === 0}
            onClick={runPreview}
          >
            <UsersIcon />
            {previewing ? t('userScopes.previewing') : t('userScopes.preview')}
          </Button>
        )}
      </div>
      {preview && previewError && (
        <p role='alert' className='text-sm text-destructive'>
          {previewError}
        </p>
      )}
      {preview && errors.size > 0 && (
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
        </section>
      )}
    </div>
  );
}

let conditionKeys = 0;
const create = (): string => `condition-${(conditionKeys += 1)}`;

/** Stable React keys for the conditions, so an editor keeps its own state when its condition moves. */
function useConditionKeys(length: number): {
  readonly list: readonly string[];
  insert(index: number): void;
  remove(index: number): void;
  swap(left: number, right: number): void;
} {
  const [list, setList] = useState<string[]>(() =>
    Array.from({ length }, create),
  );
  // A value replaced from outside, such as a loaded configuration, gets fresh keys.
  let current = list;
  if (list.length !== length) {
    current = Array.from({ length }, (_, index) => list[index] ?? create());
    setList(current);
  }
  return {
    list: current,
    insert: (index) =>
      setList((keys) => [
        ...keys.slice(0, index),
        create(),
        ...keys.slice(index),
      ]),
    remove: (index) =>
      setList((keys) => keys.filter((_, position) => position !== index)),
    swap: (left, right) =>
      setList((keys) => {
        const swapped = [...keys];
        swapped.splice(right, 0, ...swapped.splice(left, 1));
        return swapped;
      }),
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

function scopeErrorMessage(error: unknown, t: (key: string) => string): string {
  const reason = error instanceof ApiClientError ? error.reason : undefined;
  switch (reason) {
    case 'USER_SCOPE_TYPE_NOT_FOUND':
      return t('userScopes.errors.typeNotFound');
    case 'USER_SCOPE_REFERENCE_NOT_FOUND':
      return t('userScopes.errors.referenceNotFound');
    case 'INVALID_USER_SCOPE_PARAMS':
      return t('userScopes.errors.invalidParams');
    default:
      return t('userScopes.errors.previewFailed');
  }
}
