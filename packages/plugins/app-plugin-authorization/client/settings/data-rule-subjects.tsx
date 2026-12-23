import { useTranslation } from '@nocobase/i18n/client';
import { AUTHORIZATION_NAMESPACE } from '../../shared.js';
import { CheckIcon, PlusIcon, XIcon } from 'lucide-react';
import { useRef, useState, type ReactElement } from 'react';

import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import { Input } from '#components/ui/input';
import { Label } from '#components/ui/label';
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from '#components/ui/popover';
import type { AuthorizationOptionsResponse } from '../authorization-client.js';
import type { DataRuleKind } from './data-rule-kinds.js';
import {
  subjectKey,
  useText,
  type RuleSubject,
} from './data-rule-subject-titles.js';
import { LoadMoreButton, SettingsError, SettingsLoading } from './shared.js';
import { useSubjectPages } from './use-subject-pages.js';

type SubjectType = AuthorizationOptionsResponse['subjectTypes'][number];

/** Every signed-in person holds this subject on each request, so whoever joins later is covered as well. */
const EVERYONE = 'authenticated';

/**
 * Who a sharing or restriction rule applies to: chips in a box that opens a searchable list in place, wherever it is
 * clicked. A rule reaches a person through any one of its subjects, which the line under the box spells out.
 */
export function RuleSubjects({
  kind,
  catalog,
  value,
  titles,
  readOnly,
  error,
  onChange,
}: {
  readonly kind: DataRuleKind;
  readonly catalog: AuthorizationOptionsResponse;
  readonly value: readonly RuleSubject[];
  /** The subjects' display names, from `useSubjectTitles`. */
  readonly titles: ReadonlyMap<string, string>;
  readonly readOnly: boolean;
  readonly error?: string | undefined;
  /** `title` names a subject just added, which `titles` may not hold yet. */
  readonly onChange: (value: readonly RuleSubject[], title?: string) => void;
}): ReactElement {
  const { t } = useTranslation(AUTHORIZATION_NAMESPACE);
  const text = useText();
  const boxRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const typeOf = (type: string): SubjectType | undefined =>
    catalog.subjectTypes.find((item) => item.type === type);
  const nameOf = (subject: RuleSubject): string => {
    const option = typeOf(subject.type);
    return (
      titles.get(subjectKey(subject)) ??
      (option?.selection.type === 'fixed' ? text(option.title) : subject.id)
    );
  };
  const toggle = (subject: RuleSubject, title: string): void => {
    const rest = value.filter(
      (item) => subjectKey(item) !== subjectKey(subject),
    );
    if (rest.length < value.length) onChange(rest);
    else onChange([...value, subject], title);
  };
  const everyone = value.find((subject) => subject.type === EVERYONE);
  const coverage = everyone
    ? value.length > 1
      ? t('settings.ruleSubjects.coversEveryoneAndOthers', {
          name: nameOf(everyone),
        })
      : t('settings.ruleSubjects.coversEveryone')
    : value.length > 1
      ? t('settings.ruleSubjects.coversAny')
      : undefined;
  // A group cannot carry aria-required, so the required hint and any error describe the group and its Add button.
  const described = [
    `${kind.key}-subjects-required`,
    ...(error ? [`${kind.key}-subjects-error`] : []),
  ].join(' ');

  return (
    <div
      role='group'
      aria-labelledby={`${kind.key}-subjects`}
      aria-describedby={described}
      className='flex flex-col gap-1.5'
    >
      <Label id={`${kind.key}-subjects`}>
        {t(`settings.${kind.texts}.subjects`)}
        <span aria-hidden='true' className='text-destructive'>
          *
        </span>
      </Label>
      <span id={`${kind.key}-subjects-required`} className='sr-only'>
        {t('settings.ruleSubjects.required')}
      </span>
      <div
        ref={boxRef}
        aria-invalid={error ? true : undefined}
        tabIndex={error ? -1 : undefined}
        className='relative isolate flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border border-input px-2 py-1.5 has-[[data-slot=popover-trigger]:focus-visible]:border-ring has-[[data-slot=popover-trigger]:focus-visible]:ring-[3px] has-[[data-slot=popover-trigger]:focus-visible]:ring-ring/50 aria-invalid:border-destructive'
      >
        {value.length ? (
          <div
            role='list'
            aria-labelledby={`${kind.key}-subjects`}
            className='contents'
          >
            {value.map((subject) => {
              const option = typeOf(subject.type);
              return (
                <Badge
                  key={subjectKey(subject)}
                  role='listitem'
                  variant='secondary'
                  className='relative z-10 max-w-full gap-1'
                >
                  {/* A fixed subject is its own kind, so naming the kind would say the same twice. */}
                  {option?.selection.type === 'fixed' ? null : (
                    <span className='text-muted-foreground'>
                      {option ? text(option.title) : subject.type}
                    </span>
                  )}
                  <span className='truncate'>{nameOf(subject)}</span>
                  {!readOnly && (
                    <button
                      type='button'
                      className='rounded-sm opacity-70 hover:opacity-100'
                      aria-label={t('settings.ruleSubjects.removeSubject', {
                        name: nameOf(subject),
                      })}
                      onClick={() =>
                        onChange(
                          value.filter(
                            (item) => subjectKey(item) !== subjectKey(subject),
                          ),
                        )
                      }
                    >
                      <XIcon className='size-3' />
                    </button>
                  )}
                </Badge>
              );
            })}
          </div>
        ) : null}
        {!readOnly && (
          <Popover open={open} onOpenChange={setOpen}>
            {/* The button's `after` layer covers the box, so its empty space opens the list too; chips sit above. */}
            <PopoverTrigger
              render={
                <Button
                  type='button'
                  size='sm'
                  variant='ghost'
                  className='static h-6 px-2 after:absolute after:inset-0 after:cursor-pointer after:rounded-md hover:bg-transparent focus-visible:border-transparent focus-visible:ring-0'
                  aria-describedby={described}
                />
              }
            >
              <PlusIcon />
              {t('settings.ruleSubjects.addSubject')}
            </PopoverTrigger>
            <PopoverContent
              anchor={boxRef}
              align='start'
              className='w-(--anchor-width) min-w-64'
            >
              <SubjectPicker
                path={kind.path}
                types={catalog.subjectTypes}
                chosen={new Set(value.map(subjectKey))}
                onToggle={toggle}
              />
            </PopoverContent>
          </Popover>
        )}
      </div>
      {coverage && (
        <p
          data-slot='rule-subjects-coverage'
          aria-live='polite'
          className='text-xs text-muted-foreground'
        >
          {coverage}
        </p>
      )}
      {error && (
        <p
          id={`${kind.key}-subjects-error`}
          className='text-sm text-destructive'
        >
          {error}
        </p>
      )}
    </div>
  );
}

/** The kinds that are one subject, such as everyone, above a search of the directory kinds. Several can be ticked. */
function SubjectPicker({
  path,
  types,
  chosen,
  onToggle,
}: {
  readonly path: string;
  readonly types: readonly SubjectType[];
  readonly chosen: ReadonlySet<string>;
  readonly onToggle: (subject: RuleSubject, title: string) => void;
}): ReactElement {
  const { t, i18n } = useTranslation(AUTHORIZATION_NAMESPACE);
  const text = useText();
  const directories = types.filter(
    (item) => item.selection.type === 'collection',
  );
  const [type, setType] = useState(directories[0]?.type ?? '');
  const [query, setQuery] = useState('');
  const { key, result, error, loadingMore, loadMore, retry } = useSubjectPages({
    path,
    type,
    search: query.trim(),
    enabled: type !== '',
  });
  const searchLabel = t('settings.ruleSubjects.searchSubjects');

  const row = (subject: RuleSubject, title: string, description?: string) => {
    const added = chosen.has(subjectKey(subject));
    return (
      <li key={subjectKey(subject)}>
        <Button
          type='button'
          variant='ghost'
          className='h-auto min-h-9 w-full justify-start gap-2 px-2 py-1.5 text-left font-normal'
          aria-pressed={added}
          aria-label={title}
          onClick={() => onToggle(subject, title)}
        >
          <CheckIcon aria-hidden className={added ? '' : 'invisible'} />
          <span className='min-w-0'>
            <span className='block truncate'>{title}</span>
            {description && (
              <span className='block truncate text-xs text-muted-foreground'>
                {description}
              </span>
            )}
          </span>
        </Button>
      </li>
    );
  };

  return (
    <>
      <PopoverTitle className='sr-only'>
        {t('settings.ruleSubjects.addSubjectTitle')}
      </PopoverTitle>
      <PopoverDescription className='text-xs'>
        {t('settings.ruleSubjects.addSubjectDescription', {
          types: new Intl.ListFormat(i18n.language, {
            type: 'disjunction',
          }).format(types.map((item) => text(item.title))),
        })}
      </PopoverDescription>
      {types.length > directories.length && (
        <ul className='grid gap-0.5'>
          {types.map((item) =>
            item.selection.type === 'fixed'
              ? row(
                  { type: item.type, id: item.selection.id },
                  text(item.title),
                )
              : null,
          )}
        </ul>
      )}
      {directories.length > 1 && (
        <div
          role='group'
          aria-label={t('settings.ruleSubjects.subjectType')}
          className='flex flex-wrap gap-1'
        >
          {directories.map((item) => (
            <Button
              key={item.type}
              type='button'
              size='sm'
              variant={item.type === type ? 'secondary' : 'ghost'}
              aria-pressed={item.type === type}
              onClick={() => setType(item.type)}
            >
              {text(item.title)}
            </Button>
          ))}
        </div>
      )}
      {type && (
        <>
          <Input
            type='search'
            value={query}
            placeholder={searchLabel}
            aria-label={searchLabel}
            onChange={(event) => setQuery(event.target.value)}
          />
          <SettingsError error={error} retry={retry} />
          {!result || result.key !== key ? (
            error ? null : (
              <SettingsLoading />
            )
          ) : result.items.length === 0 ? (
            <p className='py-4 text-center text-sm text-muted-foreground'>
              {t('settings.ruleSubjects.noSubjects')}
            </p>
          ) : (
            <ul className='grid max-h-60 gap-0.5 overflow-y-auto'>
              {result.items.map((item) =>
                row(
                  { type, id: item.id },
                  text(item.title),
                  item.description === undefined
                    ? undefined
                    : text(item.description),
                ),
              )}
              <LoadMoreButton
                shown={result.items.length}
                total={result.total}
                loading={loadingMore}
                onClick={loadMore}
              />
            </ul>
          )}
        </>
      )}
    </>
  );
}
