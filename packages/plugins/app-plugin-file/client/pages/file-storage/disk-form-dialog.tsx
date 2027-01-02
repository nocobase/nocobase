import { cn } from 'cn';
import { useService } from '@nocobase/app-client';
import { ChevronRight, Info } from 'lucide-react';
import {
  lazy,
  Suspense,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactElement,
} from 'react';

import type {
  CreateDiskValues,
  DiskChange,
  DiskChanges,
  DiskFieldDescription,
  DiskFieldValue,
} from '../../../shared/storage.js';
import { BrandLoadingMark } from '../../components/brand-loading-mark.js';
import { Alert, AlertDescription } from '../../components/ui/alert.js';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../components/ui/alert-dialog.js';
import { Button } from '../../components/ui/button.js';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../../components/ui/collapsible.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog.js';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '../../components/ui/field.js';
import { Input } from '../../components/ui/input.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import { Spinner } from '../../components/ui/spinner.js';
import type { DiskFormValues } from '../../drivers.js';
import { clientDriveDriversToken } from '../../token.js';
import {
  useDiskSettingsApi,
  type CheckResult,
  type FileStorageView,
  type StorageDisk,
} from './data.js';
import { DiskFeedback } from './disk-feedback.js';
import { DiskField } from './disk-field.js';
import { serviceAddressField } from '../../../shared/disk-fields.js';
import {
  changedValues,
  placedErrors,
  DISK_NAME_PATTERN,
  initialValues,
  shownFields,
  valueErrors,
} from './disk-form-values.js';
import {
  diskFailure,
  isBuiltin,
  type DiskFailure,
  type Translate,
} from './disk-text.js';
import { DriverIcon } from './driver-icon.js';

interface FormState {
  readonly driver: string;
  readonly name: string;
  readonly values: DiskFormValues;
}

const NO_FAILURE: DiskFailure = { fields: {}, outdated: false };

/** Adds a disk, or changes one, after its settings passed a check of the storage itself. */
export function DiskFormDialog({
  disk,
  view,
  onClose,
  onSaved,
  onOutdated,
  t,
  locale,
}: {
  /** The disk to change; absent to add one. */
  readonly disk?: StorageDisk;
  readonly view: FileStorageView;
  readonly onClose: () => void;
  readonly onSaved: (change: DiskChange) => void;
  /** Someone else changed the settings: read them again. */
  readonly onOutdated: () => void;
  readonly t: Translate;
  readonly locale: string;
}): ReactElement {
  const api = useDiskSettingsApi();
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const creating = disk === undefined;
  const { drivers, revision } = view.configuration;
  const creatable = drivers.filter((item) => item.creatable);
  const [state, setState] = useState(() => {
    const driver = disk?.driver ?? creatable[0]?.driver ?? '';
    const start: FormState = {
      driver,
      name: disk?.name ?? '',
      values: initialValues(
        drivers.find((item) => item.driver === driver),
        disk,
      ),
    };
    return { initial: start, form: start, revision };
  });
  // Someone else saved first: start from the disk as it is now, and keep what was typed here.
  if (state.revision !== revision) {
    const { initial, form } = state;
    const latest = creating
      ? initial.values
      : initialValues(
          drivers.find((item) => item.driver === disk.driver),
          disk,
        );
    const typed = Object.fromEntries(
      Object.entries(form.values).filter(
        ([path, value]) => value !== initial.values[path],
      ),
    );
    setState({
      initial: { ...initial, values: latest },
      form: creating ? form : { ...form, values: { ...latest, ...typed } },
      revision,
    });
  }
  const { initial, form } = state;
  const driver = drivers.find((item) => item.driver === form.driver);
  const secrets = disk?.management.secrets ?? {};
  const address = serviceAddressField(form.driver);
  const addressChanged =
    !!address &&
    !creating &&
    String(form.values[address] ?? '').trim() !== initial.values[address];
  const fixedByDeployment = new Set(disk?.management.readonlyFields ?? []);
  const shown = shownFields(driver, form.values);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState<'save' | 'test'>();
  const [failure, setFailure] = useState(NO_FAILURE);
  const [tested, setTested] = useState<CheckResult>();
  const [discarding, setDiscarding] = useState(false);
  /** The visibility chosen instead of the saved one, until its consequences are confirmed. */
  const [switching, setSwitching] = useState<'public' | 'private'>();
  // Counts refused submissions; each one moves the focus to the first field that is wrong.
  const [refused, setRefused] = useState(0);
  useEffect(() => {
    if (refused)
      formRef.current
        ?.querySelector<HTMLElement>('[aria-invalid="true"]')
        ?.focus();
  }, [refused]);

  const name = form.name.trim();
  const invalid: Record<string, string> = {
    ...valueErrors(
      creating ? shown : shown.filter((field) => !field.immutable),
      form.values,
      secrets,
      t,
      addressChanged,
    ),
  };
  if (creating) {
    if (!name) invalid.name = t('storage.form.errors.required');
    else if (!DISK_NAME_PATTERN.test(name))
      invalid.name = t('storage.form.errors.name');
    else if (view.disks.some((item) => item.name === name))
      invalid.name = t('storage.form.errors.nameTaken');
  }
  const errors: Readonly<Record<string, string>> = {
    ...(submitted ? invalid : {}),
    ...failure.fields,
  };
  // What the server refused in a field this form does not show, such as one of a driver's own form.
  const unplaced = Object.entries(failure.fields)
    .filter(
      ([path]) =>
        path !== 'name' && !shown.some((field) => field.path === path),
    )
    .map(([path, message]) => `${path}: ${message}`);
  const message = failure.message ?? unplaced[0];

  const change = (next: Partial<FormState>, path?: string) => {
    setTested(undefined);
    setFailure(({ fields }) => ({
      ...NO_FAILURE,
      // Changing one field settles only what was said about it.
      fields:
        path === undefined
          ? {}
          : Object.fromEntries(
              Object.entries(fields).filter(([field]) => field !== path),
            ),
    }));
    setState((current) => ({
      ...current,
      form: { ...current.form, ...next },
    }));
  };
  const setValue = (
    path: string,
    value: DiskFieldValue | null,
    confirmed = false,
  ) => {
    if (
      path === 'visibility' &&
      !creating &&
      !confirmed &&
      (value === 'public' || value === 'private') &&
      value !== form.values.visibility &&
      value !== initial.values.visibility
    ) {
      setSwitching(value);
      return;
    }
    change({}, path);
    // Merged with the latest values, since a driver's own form may change several fields at once.
    setState((current) => ({
      ...current,
      form: {
        ...current.form,
        values: { ...current.form.values, [path]: value },
      },
    }));
  };

  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const close = () => {
    if (busy) return;
    if (dirty) setDiscarding(true);
    else onClose();
  };
  const reveal = (paths: readonly string[]) => {
    if (shown.some((field) => field.advanced && paths.includes(field.path)))
      setAdvancedOpen(true);
    setRefused((count) => count + 1);
  };
  const run = async (action: 'save' | 'test'): Promise<void> => {
    if (busy) return;
    setSubmitted(true);
    setFailure(NO_FAILURE);
    setTested(undefined);
    if (Object.keys(invalid).length) {
      reveal(Object.keys(invalid));
      return;
    }
    const values = changedValues(
      driver,
      form.values,
      initial.values,
      secrets,
      creating,
    );
    if (action === 'save' && !creating && !Object.keys(values).length) {
      onClose();
      return;
    }
    const added: CreateDiskValues = { name, driver: form.driver, values };
    const changes: DiskChanges = { values };
    setBusy(action);
    try {
      if (action === 'test')
        setTested(
          await api.test(creating ? added : { disk: disk.name, ...changes }),
        );
      else
        onSaved(
          creating
            ? await api.create(added, revision)
            : await api.update(disk.name, changes, revision),
        );
    } catch (cause) {
      const refusal = diskFailure(cause, t, locale);
      const reason = {
        ...refusal,
        fields: placedErrors(refusal.fields, driver, shown),
      };
      setFailure(reason);
      reveal(Object.keys(reason.fields));
      if (reason.outdated) onOutdated();
    } finally {
      setBusy(undefined);
    }
  };

  // A choice of the form alone is as fixed as the fields it would clear.
  const isDeployed = ({ path, formOnly }: DiskFieldDescription): boolean =>
    fixedByDeployment.has(path) ||
    (formOnly !== null &&
      (driver?.fields ?? []).some(
        (field) =>
          field.when?.field === path && fixedByDeployment.has(field.path),
      ));
  /** Why a field cannot be changed, however the form is filled in. */
  const fixedNote = (field: DiskFieldDescription): string | undefined => {
    if (creating) return undefined;
    if (isBuiltin(disk) && isDeployed(field)) return t('storage.form.builtin');
    if (field.immutable) return t('storage.form.fixed');
    if (isDeployed(field)) return t('storage.form.setByDeployment');
    // A change to public made before the disk became the default can still be taken back.
    if (
      field.path === 'visibility' &&
      disk.isDefault &&
      initial.values.visibility === 'private' &&
      form.values.visibility === 'private'
    )
      return t('storage.form.defaultPrivate');
    return undefined;
  };
  const isDisabled = (field: DiskFieldDescription): boolean =>
    busy !== undefined || fixedNote(field) !== undefined;
  const renderField = (field: DiskFieldDescription): ReactElement => (
    <DiskField
      key={field.path}
      field={field}
      id={`${formId}-${field.path}`}
      value={form.values[field.path] ?? null}
      onChange={(value) => setValue(field.path, value)}
      disabled={isDisabled(field)}
      note={fixedNote(field)}
      error={
        errors[field.path] ??
        (addressChanged && field.secret ? invalid[field.path] : undefined)
      }
      secretSet={!addressChanged && secrets[field.path] === true}
      t={t}
    />
  );
  const advanced = shown.filter((field) => field.advanced);
  const [advancedOpen, setAdvancedOpen] = useState(
    // Nothing but fixed fields above them would look as if the disk could not be changed at all.
    () =>
      !creating &&
      shown.every((field) => field.advanced || fixedNote(field) !== undefined),
  );
  const loadForm = useService(clientDriveDriversToken).get(
    form.driver,
  )?.settingsForm;
  const SettingsForm = useMemo(() => loadForm && lazy(loadForm), [loadForm]);
  const nameError = errors.name;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
      disablePointerDismissal={busy !== undefined}
    >
      <DialogContent className='flex flex-col sm:max-w-xl'>
        <DialogHeader>
          <DialogTitle>
            {t(creating ? 'storage.form.addTitle' : 'storage.form.editTitle')}
          </DialogTitle>
          <DialogDescription>
            {creating ? (
              t('storage.form.addDescription')
            ) : (
              <>
                {driver?.label ?? form.driver},{' '}
                <code className='break-all'>{disk.name}</code>
              </>
            )}
          </DialogDescription>
        </DialogHeader>
        <form
          ref={formRef}
          id={formId}
          noValidate
          className='-mx-6 -mb-5 min-h-0 overflow-y-auto px-6 pt-1 pb-5'
          onSubmit={(event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            event.stopPropagation();
            void run('save');
          }}
        >
          <FieldGroup className='gap-4'>
            {creating ? (
              <>
                <div className='grid items-start gap-4 sm:grid-cols-2'>
                  <Field>
                    <FieldLabel htmlFor={`${formId}-driver`}>
                      {t('storage.form.type')}
                    </FieldLabel>
                    <Select
                      items={creatable.map((item) => ({
                        value: item.driver,
                        label: item.label,
                      }))}
                      value={form.driver}
                      disabled={busy !== undefined}
                      onValueChange={(next) => {
                        if (typeof next !== 'string' || next === form.driver)
                          return;
                        setSubmitted(false);
                        change({
                          driver: next,
                          values: initialValues(
                            drivers.find((item) => item.driver === next),
                          ),
                        });
                      }}
                    >
                      <SelectTrigger
                        id={`${formId}-driver`}
                        className='w-full font-normal'
                        aria-describedby={
                          driver?.description
                            ? `${formId}-driver-description`
                            : undefined
                        }
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {creatable.map((item) => (
                          <SelectItem key={item.driver} value={item.driver}>
                            <DriverIcon
                              driver={item.driver}
                              className='size-4 text-muted-foreground'
                            />
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {driver?.description ? (
                      <FieldDescription id={`${formId}-driver-description`}>
                        {driver.description}
                      </FieldDescription>
                    ) : null}
                  </Field>
                  <Field data-invalid={nameError ? true : undefined}>
                    <FieldLabel htmlFor={`${formId}-name`} required>
                      {t('storage.form.name')}
                    </FieldLabel>
                    <Input
                      id={`${formId}-name`}
                      aria-invalid={nameError ? true : undefined}
                      aria-describedby={`${formId}-name-description`}
                      autoComplete='off'
                      spellCheck={false}
                      disabled={busy !== undefined}
                      value={form.name}
                      onChange={(event) =>
                        change({ name: event.target.value }, 'name')
                      }
                    />
                    <FieldDescription id={`${formId}-name-description`}>
                      {t('storage.form.nameHelp')}
                    </FieldDescription>
                    {nameError ? <FieldError>{nameError}</FieldError> : null}
                  </Field>
                </div>
                {driver?.hint ? (
                  <Alert role='note'>
                    <Info
                      aria-hidden='true'
                      className='text-muted-foreground'
                    />
                    <AlertDescription className='wrap-anywhere'>
                      {driver.hint.replaceAll(
                        '{{name}}',
                        name || t('storage.form.namePlaceholder'),
                      )}
                    </AlertDescription>
                  </Alert>
                ) : null}
              </>
            ) : null}
            {driver && SettingsForm ? (
              <Suspense
                fallback={<BrandLoadingMark className='mx-auto size-5' />}
              >
                {/* eslint-disable-next-line react-hooks/static-components -- The driver's own form is loaded once per type, not created on each render. */}
                <SettingsForm
                  driver={driver}
                  name={name}
                  creating={creating}
                  values={form.values}
                  onChange={(path, value) => setValue(path, value)}
                  secrets={secrets}
                  errors={errors}
                  isDisabled={(path) => {
                    const field = driver.fields.find(
                      (item) => item.path === path,
                    );
                    return field ? isDisabled(field) : busy !== undefined;
                  }}
                />
              </Suspense>
            ) : (
              <>
                {shown.filter((field) => !field.advanced).map(renderField)}
                {advanced.length ? (
                  <Collapsible
                    open={advancedOpen}
                    onOpenChange={setAdvancedOpen}
                  >
                    <CollapsibleTrigger
                      render={
                        <Button
                          type='button'
                          variant='ghost'
                          size='sm'
                          className='-ml-2 text-muted-foreground'
                        />
                      }
                    >
                      <ChevronRight
                        aria-hidden='true'
                        className={cn(
                          'transition-transform motion-reduce:transition-none',
                          advancedOpen && 'rotate-90',
                        )}
                      />
                      {t('storage.form.advanced')}
                    </CollapsibleTrigger>
                    <CollapsibleContent className='mt-4 grid gap-4'>
                      {advanced.map(renderField)}
                    </CollapsibleContent>
                  </Collapsible>
                ) : null}
              </>
            )}
            <FormOutcome
              message={message}
              check={failure.check}
              tested={tested}
              t={t}
              locale={locale}
            />
          </FieldGroup>
        </form>
        <DialogFooter>
          <Button
            type='button'
            variant='outline'
            className='sm:mr-auto'
            aria-busy={busy === 'test' || undefined}
            disabled={busy !== undefined}
            onClick={() => void run('test')}
          >
            {busy === 'test' ? <Spinner aria-hidden /> : null}
            {t('storage.form.test')}
          </Button>
          <Button
            type='button'
            variant='outline'
            disabled={busy !== undefined}
            onClick={close}
          >
            {t('storage.form.cancel')}
          </Button>
          <Button
            type='submit'
            form={formId}
            aria-busy={busy === 'save' || undefined}
            disabled={busy !== undefined}
          >
            {busy === 'save' ? <Spinner aria-hidden /> : null}
            {t(creating ? 'storage.form.add' : 'storage.form.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
      <AlertDialog
        open={switching !== undefined}
        onOpenChange={(open) => {
          if (!open) setSwitching(undefined);
        }}
      >
        {switching ? (
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {t(`storage.confirm.visibility.${switching}.title`)}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {t(`storage.confirm.visibility.${switching}.description`)}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('storage.form.cancel')}</AlertDialogCancel>
              <AlertDialogAction
                variant={switching === 'public' ? 'destructive' : 'default'}
                onClick={() => {
                  setValue('visibility', switching, true);
                  setSwitching(undefined);
                }}
              >
                {t(`storage.confirm.visibility.${switching}.confirm`)}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        ) : null}
      </AlertDialog>
      <AlertDialog
        open={discarding}
        onOpenChange={(open) => {
          if (!open) setDiscarding(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t('storage.form.discardTitle')}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('storage.form.discardDescription')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {t('storage.form.keepEditing')}
            </AlertDialogCancel>
            <AlertDialogAction variant='destructive' onClick={onClose}>
              {t('storage.form.discard')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}

/** What the last save or test answered, brought into view at the end of a form that may be longer than the screen. */
function FormOutcome({
  message,
  check,
  tested,
  t,
  locale,
}: {
  readonly message?: string;
  readonly check?: CheckResult;
  readonly tested?: CheckResult;
  readonly t: Translate;
  readonly locale: string;
}): ReactElement | null {
  const ref = useRef<HTMLDivElement>(null);
  const shown = message ?? tested?.checkedAt;
  useEffect(() => {
    if (shown) ref.current?.scrollIntoView?.({ block: 'nearest' });
  }, [shown, check]);
  if (!shown) return null;
  return (
    <div ref={ref}>
      <DiskFeedback
        title={
          message ??
          t(tested?.ok ? 'storage.form.testOk' : 'storage.form.testFailed')
        }
        check={message ? check : tested}
        t={t}
        locale={locale}
      />
    </div>
  );
}
