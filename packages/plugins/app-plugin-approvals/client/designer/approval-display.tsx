/**
 * The approval display (ui.md 5.8), shared by the Approvals Pro designer and the community version page: the title template as text and variable chips, with variables to insert and an
 * example; up to three summary fields in order; and how a todo and its notification look at each handling node,
 * where a field the node hides is left out of the summary.
 */
import { cn } from 'cn';
import { Bell, GripVertical, Info, Plus, TriangleAlert, X } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { ApprovalMark } from '../components/approval-mark.js';
import { TypeChip } from '../components/flow-diagram/node-visuals.js';
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectValue,
  SelectItem,
} from '#components/ui/select';
import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import { Toggle } from '#components/ui/toggle';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#components/ui/dropdown-menu';
import { nodeName } from '../lib/flow-describe.js';
import { useApprovalFlowsTranslation } from '../lib/i18n.js';
import type { PackageText } from '../lib/package-text.js';
import {
  MAX_SUMMARY_FIELDS as MAX_SUMMARY,
  type ApprovalInfo,
  type FieldPermissions,
  type Flow,
} from '../../shared/definition.js';
import type { ApprovalCollectionField } from '../../shared/management-views.js';
import { columnNodes } from './flow-model.js';

type Segment = { kind: 'text'; text: string } | { kind: 'var'; name: string };

const VARIABLE = /\{\{\s*([A-Za-z0-9_.]+)\s*\}\}/g;

/** A title template as text and variables, always starting and ending with text so each gap can be typed in. */
function segmentsOf(template: string): Segment[] {
  const segments: Segment[] = [];
  let at = 0;
  for (const match of template.matchAll(VARIABLE)) {
    segments.push({ kind: 'text', text: template.slice(at, match.index) });
    segments.push({ kind: 'var', name: match[1] });
    at = match.index + match[0].length;
  }
  segments.push({ kind: 'text', text: template.slice(at) });
  return segments;
}

const templateOf = (segments: readonly Segment[]): string =>
  segments
    .map((segment) =>
      segment.kind === 'text' ? segment.text : `{{${segment.name}}}`,
    )
    .join('');

export function ApprovalDisplay({
  info,
  flow,
  permissions,
  fields: allFields,
  unused,
  languages,
  text,
  canDesign,
  writeInfo,
}: {
  /** `approval.json`, undefined when it cannot be read. */
  readonly info: ApprovalInfo | undefined;
  readonly flow: Flow | undefined;
  readonly permissions: FieldPermissions | undefined;
  /** The form's fields, each titled as the field display names it. */
  readonly fields: readonly ApprovalCollectionField[];
  /** The fields Field design leaves out. */
  readonly unused?: ReadonlySet<string>;
  /** The languages a title can be given in besides the original. */
  readonly languages: readonly string[];
  readonly text: PackageText;
  /** Whether the title and summary can be changed here; without it everything reads only. */
  readonly canDesign: boolean;
  readonly writeInfo?: (next: ApprovalInfo) => void;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  // The fields Field design leaves out are not offered (ui.md 5.7).
  const fields = allFields.filter((field) => !unused?.has(field.name));
  const [dragging, setDragging] = useState<string>();
  const [over, setOver] = useState<string>();
  const [editing, setEditing] = useState<Segment[] | undefined>(undefined);
  const [titleLocale, setTitleLocale] = useState('default');
  const [focus, setFocus] = useState<number | undefined>(undefined);
  const [step, setStep] = useState<string | undefined>(undefined);
  if (!info)
    return (
      <p className='text-sm text-destructive'>{t('admin.basic.unreadable')}</p>
    );
  const summary = info.summary ?? [];
  const configured =
    (titleLocale === 'default'
      ? info.title
      : info.localizedTitles?.[titleLocale]) ?? '';
  const segments = editing ?? segmentsOf(configured);
  const commit = (next: readonly Segment[]) => {
    setEditing(undefined);
    const template = templateOf(next);
    if (template === configured) return;
    if (titleLocale !== 'default') {
      const localizedTitles = { ...info.localizedTitles };
      if (template.trim()) localizedTitles[titleLocale] = template;
      else delete localizedTitles[titleLocale];
      writeInfo?.({ ...info, localizedTitles });
      return;
    }
    const rest = { ...info };
    delete rest.title;
    writeInfo?.(template.trim() ? { ...rest, title: template } : rest);
  };
  const fieldTitle = (name: string) =>
    name === 'applicant.nickname'
      ? t('admin.display.applicant')
      : name === 'createdAt'
        ? t('admin.display.createdAt')
        : (allFields.find((field) => field.name === name)?.title ?? name);
  const used = new Set(
    segments.flatMap((segment) =>
      segment.kind === 'var' ? [segment.name] : [],
    ),
  );
  const variables = [
    'applicant.nickname',
    'createdAt',
    ...fields
      .filter((field) => !field.relation && !field.system)
      .map((field) => field.name),
  ].filter((name) => !used.has(name));
  const insert = (name: string) => {
    // After the text being typed in, else at the end.
    const at = focus ?? segments.length - 1;
    const next = [...segments];
    next.splice(at + 1, 0, { kind: 'var', name }, { kind: 'text', text: '' });
    commit(next);
  };
  const removeVariable = (index: number) => {
    const next = [...segments];
    const before = next[index - 1];
    const after = next[index + 1];
    next.splice(index - 1, 3, {
      kind: 'text',
      text:
        (before?.kind === 'text' ? before.text : '') +
        (after?.kind === 'text' ? after.text : ''),
    });
    commit(next);
  };
  const setSummary = (next: string[]) =>
    writeInfo?.({ ...info, summary: next });
  const move = (index: number, by: number) => {
    if (
      !canDesign ||
      index < 0 ||
      !by ||
      index + by < 0 ||
      index + by >= summary.length
    )
      return;
    const next = [...summary];
    const [field] = next.splice(index, 1);
    next.splice(index + by, 0, field);
    setSummary(next);
  };
  const fieldAt = (row: HTMLLIElement, x: number, y: number) => {
    const target = row.ownerDocument
      .elementFromPoint(x, y)
      ?.closest<HTMLElement>('[data-summary-field]');
    return target && target.parentElement === row.parentElement
      ? target.dataset.summaryField
      : undefined;
  };
  const endDrag = () => {
    setDragging(undefined);
    setOver(undefined);
  };
  const visible = (field: string, column: string) => {
    const access = permissions?.fields[field]?.[column];
    return access !== undefined && access !== 'hide';
  };
  const nodes = flow
    ? columnNodes(flow).filter((node) => node.type !== 'cc')
    : [];
  const hidden = nodes.flatMap((node) =>
    summary
      .filter((field) => !visible(field, node.key))
      .map((field) => ({ node, field })),
  );
  const sample = (template: string) =>
    template.replace(VARIABLE, (_match, path: string) =>
      path === 'applicant.nickname'
        ? t('admin.display.sampleApplicant')
        : `[${fieldTitle(path)}]`,
    );
  const title =
    sample(templateOf(segments)).trim() ||
    t('admin.display.defaultTitle', { name: text(info.name) });
  const shownNode = nodes.find((node) => node.key === step) ?? nodes[0];
  return (
    <div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_24rem]'>
      <div className='space-y-4'>
        <Card>
          <CardHeader>
            <CardTitle>
              <h3>{t('admin.display.title')}</h3>
            </CardTitle>
            <CardDescription>{t('admin.display.titleHint')}</CardDescription>
          </CardHeader>
          <CardContent className='grid gap-3'>
            {[
              ...new Set([
                ...languages,
                ...Object.keys(info.localizedTitles ?? {}),
              ]),
            ].length > 0 ? (
              <Select
                value={titleLocale}
                onValueChange={(value) => {
                  setEditing(undefined);
                  setFocus(undefined);
                  setTitleLocale(String(value));
                }}
              >
                <SelectTrigger aria-label={t('admin.display.titleLanguage')}>
                  <SelectValue>
                    {titleLocale === 'default'
                      ? t('admin.display.originalTitle')
                      : titleLocale}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='default'>
                    {t('admin.display.originalTitle')}
                  </SelectItem>
                  {[
                    ...new Set([
                      ...languages,
                      ...Object.keys(info.localizedTitles ?? {}),
                    ]),
                  ].map((locale) => (
                    <SelectItem key={locale} value={locale}>
                      {locale}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
            <div
              role='group'
              aria-label={t('admin.display.title')}
              className={cn(
                'flex min-h-9 flex-wrap items-center gap-1 rounded-md border border-input bg-card px-2 py-1 shadow-xs focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50',
                !canDesign && 'opacity-60',
              )}
            >
              {segments.map((segment, index) =>
                segment.kind === 'var' ? (
                  <span
                    // The segments are the template's parts: they have no identity of their own.
                    // eslint-disable-next-line @eslint-react/no-array-index-key
                    key={index}
                    className='inline-flex h-6 items-center gap-1 rounded-md bg-accent pr-0.5 pl-2 text-sm text-accent-foreground'
                  >
                    {fieldTitle(segment.name)}
                    {canDesign ? (
                      <Button
                        size='icon-xs'
                        variant='ghost'
                        className='size-5 hover:bg-primary/10'
                        aria-label={t('admin.display.removeVariable', {
                          name: fieldTitle(segment.name),
                        })}
                        onClick={() => removeVariable(index)}
                      >
                        <X aria-hidden />
                      </Button>
                    ) : null}
                  </span>
                ) : (
                  <input
                    // eslint-disable-next-line @eslint-react/no-array-index-key
                    key={index}
                    aria-label={
                      index === 0
                        ? t('admin.display.titleText')
                        : t('admin.display.titleTextAfter', {
                            name: fieldTitle(
                              (segments[index - 1] as { name: string }).name,
                            ),
                          })
                    }
                    value={segment.text}
                    disabled={!canDesign}
                    size={Math.max(
                      index === segments.length - 1 ? 8 : 1,
                      segment.text.length + 1,
                    )}
                    placeholder={
                      segments.length === 1
                        ? t('admin.display.titlePlaceholder')
                        : undefined
                    }
                    className='h-6 min-w-2 flex-auto bg-transparent text-sm outline-none last:flex-1'
                    onFocus={() => setFocus(index)}
                    onChange={(event) => {
                      const next = [...segments];
                      next[index] = { kind: 'text', text: event.target.value };
                      setEditing(next);
                    }}
                    onBlur={() => commit(segments)}
                  />
                ),
              )}
            </div>
            <div className='flex flex-wrap items-center gap-1.5'>
              <span className='text-xs text-muted-foreground'>
                {t('admin.display.insertLabel')}
              </span>
              {variables.map((name) => (
                <Button
                  key={name}
                  size='xs'
                  variant='outline'
                  disabled={!canDesign}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => insert(name)}
                >
                  <Plus aria-hidden />
                  {fieldTitle(name)}
                </Button>
              ))}
            </div>
            <p className='text-sm'>
              <span className='text-muted-foreground'>
                {t('admin.display.example')}
              </span>{' '}
              {title}
            </p>
            <p className='flex gap-2 text-xs text-muted-foreground'>
              <Info aria-hidden className='mt-px size-3.5 shrink-0' />
              {t('admin.display.insert')}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>
              <h3>{t('admin.display.summaryTitle')}</h3>
            </CardTitle>
            <CardDescription>
              {t('admin.display.summary', { max: MAX_SUMMARY })}
            </CardDescription>
            <CardAction>
              <Badge
                variant={summary.length > MAX_SUMMARY ? 'outline' : 'secondary'}
                className={
                  summary.length > MAX_SUMMARY
                    ? 'text-(--status-warning)'
                    : undefined
                }
              >
                {summary.length} / {MAX_SUMMARY}
              </Badge>
            </CardAction>
          </CardHeader>
          <CardContent className='grid gap-4'>
            {summary.length > MAX_SUMMARY ? (
              <p role='alert' className='text-sm text-(--status-warning)'>
                {t('admin.review.problemReason.summaryTooMany', {
                  count: summary.length,
                  max: MAX_SUMMARY,
                })}
              </p>
            ) : null}
            {summary.length ? (
              <ol
                aria-label={t('admin.display.summaryTitle')}
                className='divide-y rounded-lg border'
              >
                {summary.map((name, index) => {
                  const field = fields.find((entry) => entry.name === name);
                  return (
                    <li
                      key={name}
                      data-summary-field={name}
                      onPointerDown={(event) => {
                        if (
                          !canDesign ||
                          summary.length < 2 ||
                          !event.isPrimary ||
                          event.button !== 0 ||
                          (event.target as Element).closest('button')
                        )
                          return;
                        event.preventDefault();
                        event.currentTarget.focus({ preventScroll: true });
                        event.currentTarget.setPointerCapture(event.pointerId);
                        setDragging(name);
                      }}
                      onPointerMove={(event) => {
                        if (
                          dragging === name &&
                          event.currentTarget.hasPointerCapture(event.pointerId)
                        )
                          setOver(
                            fieldAt(
                              event.currentTarget,
                              event.clientX,
                              event.clientY,
                            ),
                          );
                      }}
                      onPointerUp={(event) => {
                        if (
                          dragging !== name ||
                          !event.currentTarget.hasPointerCapture(
                            event.pointerId,
                          )
                        )
                          return;
                        const target = fieldAt(
                          event.currentTarget,
                          event.clientX,
                          event.clientY,
                        );
                        if (target)
                          move(index, summary.indexOf(target) - index);
                        endDrag();
                      }}
                      onPointerCancel={endDrag}
                      onLostPointerCapture={endDrag}
                      tabIndex={canDesign ? 0 : undefined}
                      aria-keyshortcuts={
                        canDesign ? 'ArrowUp ArrowDown' : undefined
                      }
                      onKeyDown={(event) => {
                        if (
                          event.target !== event.currentTarget ||
                          !['ArrowUp', 'ArrowDown'].includes(event.key)
                        )
                          return;
                        event.preventDefault();
                        move(index, event.key === 'ArrowUp' ? -1 : 1);
                      }}
                      className={cn(
                        'flex items-center gap-2 px-2.5 py-2 text-sm',
                        canDesign &&
                          'touch-none cursor-grab select-none focus-visible:bg-muted active:cursor-grabbing',
                        dragging === name && 'opacity-50',
                        over === name && dragging !== name && 'bg-accent',
                      )}
                    >
                      <GripVertical
                        aria-hidden
                        className='size-4 text-muted-foreground'
                      />
                      <span className='min-w-0 flex-1 truncate font-medium'>
                        {fieldTitle(name)}
                      </span>
                      <span className='text-xs text-muted-foreground'>
                        {(() => {
                          if (!field) return undefined;
                          const mapped =
                            field.type === 'enum' || field.facts?.values?.length
                              ? 'select'
                              : field.type === 'string' || field.type === 'char'
                                ? 'text'
                                : field.type === 'text'
                                  ? 'textarea'
                                  : field.type === 'bigInt'
                                    ? 'integer'
                                    : field.type === 'float' ||
                                        field.type === 'double' ||
                                        field.type === 'number'
                                      ? 'decimal'
                                      : field.type === 'dateOnly'
                                        ? 'date'
                                        : field.type === 'datetimeTz' ||
                                            field.type === 'timestamp'
                                          ? 'datetime'
                                          : field.type === 'jsonb'
                                            ? 'json'
                                            : field.type;
                          const knownKinds = new Set([
                            'text',
                            'textarea',
                            'phone',
                            'email',
                            'url',
                            'integer',
                            'decimal',
                            'money',
                            'percent',
                            'select',
                            'multiSelect',
                            'boolean',
                            'date',
                            'datetime',
                            'time',
                            'json',
                            'user',
                            'file',
                            'relation',
                            'subtable',
                          ]);
                          return knownKinds.has(mapped)
                            ? t(`admin.fieldDesigner.kind.${mapped}`)
                            : field.type;
                        })()}
                      </span>
                      {canDesign ? (
                        <span className='flex'>
                          <Button
                            size='icon-xs'
                            variant='ghost'
                            aria-label={t('admin.display.removeSummary', {
                              name: fieldTitle(name),
                            })}
                            onClick={() =>
                              setSummary(
                                summary.filter((entry) => entry !== name),
                              )
                            }
                          >
                            <X aria-hidden />
                          </Button>
                        </span>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className='text-sm text-muted-foreground'>
                {t('admin.display.noSummary')}
              </p>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger
                disabled={
                  !canDesign ||
                  summary.length >= MAX_SUMMARY ||
                  !fields.some(
                    (field) => !field.system && !summary.includes(field.name),
                  )
                }
                render={
                  <Button variant='outline' className='w-full border-dashed' />
                }
              >
                <Plus aria-hidden />
                {t('admin.display.addField')}
              </DropdownMenuTrigger>
              <DropdownMenuContent align='start'>
                {fields
                  .filter(
                    (field) => !field.system && !summary.includes(field.name),
                  )
                  .map((field) => (
                    <DropdownMenuItem
                      key={field.name}
                      onClick={() => setSummary([...summary, field.name])}
                    >
                      {field.title}
                    </DropdownMenuItem>
                  ))}
              </DropdownMenuContent>
            </DropdownMenu>
            {hidden.length ? (
              <ul className='grid gap-1'>
                {hidden.map(({ node, field }) => (
                  <li
                    key={`${node.key}-${field}`}
                    className='flex gap-2 text-xs text-(--status-warning)'
                  >
                    <TriangleAlert
                      aria-hidden
                      className='mt-px size-3.5 shrink-0'
                    />
                    {t('admin.display.hiddenAt', {
                      node: nodeName(t, node, text),
                      field: fieldTitle(field),
                    })}
                  </li>
                ))}
              </ul>
            ) : null}
            <p className='flex gap-2 text-xs text-muted-foreground'>
              <Info aria-hidden className='mt-px size-3.5 shrink-0' />
              {t('admin.display.publishHint')}
            </p>
          </CardContent>
        </Card>
      </div>
      <Card size='sm' className='lg:sticky lg:top-4'>
        <CardHeader>
          <CardTitle className='text-sm font-medium text-muted-foreground'>
            <h3>{t('admin.display.preview')}</h3>
          </CardTitle>
          <CardDescription>{t('admin.display.previewHint')}</CardDescription>
        </CardHeader>
        <CardContent className='grid gap-4'>
          {nodes.length ? (
            <div className='flex flex-wrap gap-1.5'>
              {nodes.map((node) => (
                <Toggle
                  key={node.key}
                  variant='outline'
                  size='sm'
                  pressed={node.key === shownNode?.key}
                  onPressedChange={() => setStep(node.key)}
                  className='rounded-full aria-pressed:border-primary aria-pressed:bg-accent aria-pressed:text-accent-foreground'
                >
                  <TypeChip type={node.type} size='sm' />
                  {nodeName(t, node, text)}
                </Toggle>
              ))}
            </div>
          ) : null}
          {shownNode ? (
            <>
              <div
                data-testid='display-preview'
                className='flex gap-3 rounded-lg border p-3'
              >
                <ApprovalMark name={text(info.name)} icon={info.icon} />
                <div className='min-w-0 flex-1'>
                  <div className='flex items-start justify-between gap-2'>
                    <span className='truncate text-sm font-medium'>
                      {title}
                    </span>
                    <Badge className='shrink-0 bg-accent text-accent-foreground'>
                      {t('admin.display.pending')}
                    </Badge>
                  </div>
                  <dl className='mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs'>
                    {summary
                      .filter((field) => visible(field, shownNode.key))
                      .map((field) => (
                        <div key={field} className='flex gap-1'>
                          <dt className='text-muted-foreground'>
                            {fieldTitle(field)}
                          </dt>
                          <dd>[{fieldTitle(field)}]</dd>
                        </div>
                      ))}
                  </dl>
                  <p className='mt-1.5 text-xs text-muted-foreground'>
                    {t('admin.display.meta', {
                      step: nodeName(t, shownNode, text),
                      applicant: t('admin.display.sampleApplicant'),
                    })}
                  </p>
                </div>
              </div>
              <div className='flex gap-3 rounded-lg bg-muted/60 p-3'>
                <span className='grid size-8 shrink-0 place-items-center rounded-full bg-card'>
                  <Bell aria-hidden className='size-4' />
                </span>
                <div className='min-w-0 text-sm'>
                  <p className='font-medium'>
                    {t('admin.display.notifyTitle', {
                      name: text(info.name),
                    })}
                  </p>
                  <p className='truncate text-muted-foreground'>{title}</p>
                </div>
              </div>
            </>
          ) : (
            <p className='rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground'>
              {t('admin.display.previewHint')}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
