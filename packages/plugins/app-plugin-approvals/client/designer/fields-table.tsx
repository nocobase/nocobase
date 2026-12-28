/**
 * The form fields of a version as the designer's Form fields tab lists them (ui.md 5.7): each field with its name, its
 * kind, how the form shows it and whether it is required, nested fields under their field. The header and the rows are
 * shared: the Approvals Pro designer adds selecting, expanding and the row actions, and the community version page
 * lists every field read-only with the options of a choice field.
 */
import { cn } from 'cn';
import { Check, Eye, ListTree } from 'lucide-react';
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';

import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#components/ui/tabs';
import { DefaultForm } from '../components/default-form.js';
import type { FormValues } from '../lib/form-values.js';
import { useApprovalFlowsTranslation } from '../lib/i18n.js';
import {
  packageMessage,
  type PackageMessage,
  type PackageText,
} from '../lib/package-text.js';
import {
  fieldDisplay,
  fieldViews,
  modelDisplayEntry,
  modelFieldAt,
  modelFields,
  parseDocumentModel,
  readDocumentModel,
  type ApprovalInfo,
  type DocumentField,
  type FieldPermissions,
  type VisibleAccess,
} from '../../shared/definition.js';
import {
  CHILD_FIELD_INDENT,
  FIELD_COLUMNS,
  documentFieldTitle,
  fieldInterface,
  fieldOptionLabels,
  fieldWidgetLabel,
  validFields,
} from './document-fields.js';
import { fieldIcons, fieldTone } from './field-kind-visuals.js';

/** The column headings above the rows. */
export function FieldsTableHeader(): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  return (
    <div
      aria-hidden
      // Marked as a table heading so that the application's table style applies to this grid too.
      data-slot='table-head'
      className={cn(
        FIELD_COLUMNS,
        'h-12 border-b bg-hover text-sm font-semibold text-foreground max-md:hidden',
      )}
    >
      <span>{t('admin.fields.field')}</span>
      <span>{t('admin.fieldDesigner.type')}</span>
      <span>{t('admin.fields.shownAs')}</span>
      <span>{t('admin.fields.required')}</span>
    </div>
  );
}

export interface FieldRowProps {
  readonly field: DocumentField;
  /** The field's path, `parent.child` for a nested field. */
  readonly path: string;
  /** The field's title as the reader sees it. */
  readonly label: string;
  readonly selected?: boolean;
  /** Whether the field has problems, shown on its name. */
  readonly invalid?: boolean;
  /** Opens the field; the whole row becomes the button, named by `selectLabel`. */
  readonly onSelect?: () => void;
  readonly selectLabel?: string;
  /** Beside the name, such as the button that shows or hides nested fields. */
  readonly toggle?: ReactNode;
  /** Short note beside the name, such as an assignment-field marker. */
  readonly note?: ReactNode;
  /** The last column, such as the row's menu. */
  readonly actions?: ReactNode;
  /** The option texts of a choice field, listed under its name. */
  readonly options?: readonly string[];
}

/** One field's row; the caller puts it in a list item and lists the nested fields after it. */
export function FieldRow({
  field,
  path,
  label,
  selected = false,
  invalid = false,
  onSelect,
  selectLabel,
  toggle,
  note,
  actions,
  options,
}: FieldRowProps): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const kind = fieldInterface(field);
  const KindIcon = fieldIcons[kind];
  const children = Array.isArray(field.fields)
    ? validFields(field.fields)
    : undefined;
  const component = t(fieldWidgetLabel({ ...field, fields: children }, path));
  return (
    <div
      className={cn(
        FIELD_COLUMNS,
        'min-h-10 border-b py-1.5',
        onSelect && 'relative isolate transition-colors hover:bg-muted/60',
        selected && 'bg-accent',
      )}
    >
      {onSelect ? (
        <Button
          variant='ghost'
          aria-pressed={selected}
          className='absolute inset-0 z-10 size-full cursor-pointer rounded-none hover:bg-transparent focus-visible:ring-inset active:not-aria-[haspopup]:translate-y-0'
          aria-label={selectLabel}
          onClick={onSelect}
        />
      ) : null}
      <div className={cn('min-w-0', path.includes('.') && CHILD_FIELD_INDENT)}>
        <div className='grid min-w-0 items-baseline md:flex md:gap-1.5'>
          <div className='flex min-w-0 items-center gap-1'>
            <span
              className={cn(
                'truncate text-sm font-medium',
                invalid && 'text-destructive',
              )}
              title={label}
            >
              {label}
            </span>
            {toggle}
          </div>
          {note}
          {label !== field.name ? (
            <code
              className='truncate text-xs text-muted-foreground md:max-w-2/5'
              title={field.name}
            >
              {field.name}
            </code>
          ) : null}
          <span className='break-words text-xs text-muted-foreground md:hidden'>
            {component}
            {field.nullable === false
              ? t('center.flow.separator') + t('admin.fields.required')
              : ''}
          </span>
        </div>
        {options?.length ? (
          <p className='break-words text-xs text-muted-foreground'>
            {t('admin.fields.optionList', {
              options: options.join(t('center.people.separator')),
            })}
          </p>
        ) : null}
      </div>
      <Badge
        variant='secondary'
        className='h-auto max-w-full justify-self-start whitespace-normal'
        style={fieldTone(kind)}
      >
        <KindIcon data-icon='inline-start' className='shrink-0' aria-hidden />
        {t(`admin.fieldDesigner.kind.${kind}`)}
      </Badge>
      <span className='text-xs text-muted-foreground max-md:hidden'>
        {component}
      </span>
      <span className='text-xs text-muted-foreground max-md:hidden'>
        {field.nullable === false ? (
          <>
            <Check className='size-4 text-foreground' aria-hidden />
            <span className='sr-only'>{t('admin.fields.required')}</span>
          </>
        ) : (
          '—'
        )}
      </span>
      {actions ?? <span />}
    </div>
  );
}

function readJson<T extends object>(text: string | undefined): T | undefined {
  try {
    const value = JSON.parse(text ?? '') as T | null;
    return value && typeof value === 'object' && !Array.isArray(value)
      ? value
      : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The default start form as the applicant sees it: the fields the start step may see, in the start form's order, with
 * their default values. What is typed stays on the page; nothing is saved.
 */
export function StartFormPreview({
  files,
  text,
  message,
}: {
  readonly files: Readonly<Record<string, string>>;
  readonly text: PackageText;
  readonly message: PackageMessage;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const info = readJson<ApprovalInfo>(files['approval.json']);
  const views = useMemo(() => {
    const model = parseDocumentModel(files['model.json']);
    const permissions = readJson<FieldPermissions>(files['permissions.json']);
    const access = new Map<string, VisibleAccess>();
    for (const [name, row] of Object.entries(permissions?.fields ?? {})) {
      const value = row?.start;
      if (model?.properties[name] && value && value !== 'hide')
        access.set(name, value);
    }
    return fieldViews(
      access,
      modelFields(model),
      (field) =>
        fieldDisplay(
          field,
          modelDisplayEntry(modelFieldAt(model, field.name)),
          message,
        ),
      info?.startFormOrder,
    );
  }, [files, message, info?.startFormOrder]);
  const [values, setValues] = useState<FormValues | undefined>(undefined);
  const shown =
    values ??
    Object.fromEntries(
      views
        .filter((field) => field.defaultValue !== undefined)
        .map((field) => [field.name, field.defaultValue]),
    );
  return (
    <div className='grid w-full max-w-3xl min-w-0 gap-3'>
      <div className='w-full rounded-xl bg-card p-4 text-card-foreground ring-1 ring-foreground/10'>
        <p className='mb-3 text-sm font-semibold'>
          {info?.name ? text(info.name) : ''}
        </p>
        {views.length ? (
          <DefaultForm
            fields={views}
            values={shown}
            onChange={(name, value) =>
              setValues((current) => ({ ...(current ?? shown), [name]: value }))
            }
          />
        ) : (
          <p className='text-sm text-muted-foreground'>
            {t('admin.layout.noFields')}
          </p>
        )}
      </div>
      <p className='text-xs text-muted-foreground'>
        {t('admin.fieldDesigner.generatedStartForm')}
      </p>
    </div>
  );
}

/**
 * Every field of a version read-only, nested fields under their field, with the options of each choice field, and the
 * default start form built from them, as the designer's two views of the tab.
 */
export function FieldsTable({
  files,
  text,
  language,
}: {
  readonly files: Readonly<Record<string, string>>;
  readonly text: PackageText;
  /** The reader's language, for the option labels. */
  readonly language: string;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const [search, setSearch] = useSearchParams();
  const view = search.get('fieldView') === 'form' ? 'form' : 'fields';
  const message = useMemo(
    () => packageMessage(files, language),
    [files, language],
  );
  const fields = validFields(
    readDocumentModel(files['model.json'])?.fields ?? [],
  );
  const row = (field: DocumentField, path: string): ReactElement => {
    const children = Array.isArray(field.fields)
      ? validFields(field.fields)
      : undefined;
    return (
      <li key={path}>
        <FieldRow
          field={field}
          path={path}
          label={documentFieldTitle(text, field, path)}
          options={fieldOptionLabels(message, field, path)}
        />
        {children?.length ? (
          <ul>
            {children.map((child) => row(child, path + '.' + child.name))}
          </ul>
        ) : null}
      </li>
    );
  };
  return (
    <section
      aria-label={t('admin.tabs.fields')}
      className='min-w-0 overflow-clip rounded-xl bg-card text-card-foreground ring-1 ring-foreground/10'
    >
      <Tabs
        className={view === 'fields' ? 'gap-0' : undefined}
        value={view}
        onValueChange={(next) =>
          setSearch(
            (current) => {
              const params = new URLSearchParams(current);
              if (next === 'form') params.set('fieldView', 'form');
              else params.delete('fieldView');
              return params;
            },
            { replace: true },
          )
        }
      >
        <div className='flex flex-wrap items-center gap-2 border-b px-3 py-2.5'>
          <TabsList>
            <TabsTrigger value='fields'>
              <ListTree aria-hidden />
              {t('admin.fields.title')}
            </TabsTrigger>
            <TabsTrigger value='form'>
              <Eye aria-hidden />
              {t('admin.fields.startForm')}
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value='form' className='flex flex-col gap-3 p-3 sm:p-4'>
          <StartFormPreview files={files} text={text} message={message} />
        </TabsContent>
        <TabsContent value='fields'>
          {fields.length ? (
            <>
              <FieldsTableHeader />
              <ul>{fields.map((field) => row(field, field.name))}</ul>
            </>
          ) : (
            <p className='p-8 text-center text-sm text-muted-foreground'>
              {t('admin.fields.empty')}
            </p>
          )}
        </TabsContent>
      </Tabs>
    </section>
  );
}
