import { Radio as RadioPrimitive } from '@base-ui/react/radio';
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group';
import { useAppLocale } from '@nocobase/app-plugin-i18n/client';
import { useTranslation } from '@nocobase/i18n/client';
import { Check, Globe, Palette, Search } from 'lucide-react';
import {
  useId,
  useMemo,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from 'react';

import { PageContainer } from '#components/page-container';
import { PageHeader } from '#components/page-header';
import { Button } from '#components/ui/button';
import { Card, CardContent, CardHeader } from '#components/ui/card';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from '#components/ui/combobox';
import { InputGroupAddon } from '#components/ui/input-group';
import { Label } from '#components/ui/label';
import { Separator } from '#components/ui/separator';
import { Spinner } from '#components/ui/spinner';
import { cn } from 'cn';

import { useLocaleChange } from '../../layouts/components/use-locale-change.js';
import {
  COLOR_MODES,
  isColorMode,
  useAppTheme,
  type ColorMode,
} from '../../theme/theme-context.js';
import { themePresets, type ThemePresetId } from '../../theme/theme-presets.js';
import { COLOR_MODE_ICONS } from '../../theme/theme-settings.js';

/**
 * Language and appearance: the same preferences as the account menu's Language and Theme shortcuts, so a change in one
 * shows in the other. They belong to whoever is signed in and follow them to other browsers; no permission applies.
 */
export default function AppearancePage(): ReactElement {
  const { t } = useTranslation();
  const { locales } = useAppLocale();

  return (
    <PageContainer>
      <PageHeader title={t('settings.personal.appearance.title')} />
      <div className='flex max-w-3xl flex-col gap-4'>
        {locales.length > 1 ? (
          <PreferenceSection
            icon={Globe}
            title={t('settings.personal.appearance.languageSection')}
          >
            <LanguageField />
          </PreferenceSection>
        ) : null}
        <PreferenceSection
          icon={Palette}
          title={t('settings.personal.appearance.appearanceSection')}
        >
          <ColorModeField />
          {themePresets.length > 1 ? (
            <>
              <Separator />
              <PresetField />
            </>
          ) : null}
        </PreferenceSection>
      </div>
    </PageContainer>
  );
}

function PreferenceSection({
  icon: Icon,
  title,
  children,
}: {
  readonly icon: ComponentType<{ className?: string }>;
  readonly title: string;
  readonly children: ReactNode;
}): ReactElement {
  const id = useId();
  return (
    <section aria-labelledby={id}>
      <Card className='gap-0 py-0'>
        <CardHeader className='border-b py-3'>
          <h2
            id={id}
            className='flex items-center gap-2 font-heading text-base font-semibold'
          >
            <Icon aria-hidden='true' className='size-4 shrink-0' />
            {title}
          </h2>
        </CardHeader>
        <CardContent className='flex flex-col gap-5 py-4'>
          {children}
        </CardContent>
      </Card>
    </section>
  );
}

/** The language's name in the interface's current language, such as “Chinese (China)”; empty when unknown. */
function localizedName(code: string, interfaceLocale: string): string {
  try {
    return (
      new Intl.DisplayNames([interfaceLocale], { type: 'language' }).of(code) ??
      ''
    );
  } catch {
    return '';
  }
}

interface LanguageOption {
  readonly code: string;
  /** The name in the language itself, so it can be found from any interface language. */
  readonly native: string;
  /** The name in the interface's current language, left out when it reads the same. */
  readonly localized: string;
}

function LanguageField(): ReactElement {
  const { t } = useTranslation();
  const { locale, locales, switching } = useAppLocale();
  const handleLocaleChange = useLocaleChange();
  const triggerId = useId();
  const options = useMemo(
    () =>
      new Map<string, LanguageOption>(
        locales.map((definition) => {
          const localized = localizedName(definition.locale, locale);
          return [
            definition.locale,
            {
              code: definition.locale,
              native: definition.label,
              localized: localized === definition.label ? '' : localized,
            },
          ];
        }),
      ),
    [locales, locale],
  );
  const current = options.get(locale);

  return (
    <div className='flex flex-wrap items-center justify-between gap-x-4 gap-y-2'>
      <Label htmlFor={triggerId} className='font-semibold'>
        {t('settings.personal.appearance.language')}
      </Label>
      <Combobox
        items={[...options.keys()]}
        value={locale}
        disabled={switching}
        itemToStringLabel={(code: string) => options.get(code)?.native ?? code}
        filter={(code: string, query: string) => {
          const option = options.get(code);
          const text = query.trim().toLowerCase();
          return (
            !text ||
            [code, option?.native, option?.localized].some((value) =>
              value?.toLowerCase().includes(text),
            )
          );
        }}
        onValueChange={(next) => handleLocaleChange(next)}
      >
        <ComboboxTrigger
          id={triggerId}
          aria-busy={switching || undefined}
          render={
            <Button
              variant='outline'
              className='h-9 w-full justify-between gap-2 font-normal sm:w-72'
            />
          }
        >
          <span className='flex min-w-0 items-baseline gap-2'>
            <span className='truncate font-medium'>
              {current?.native ?? locale}
            </span>
            {current?.localized ? (
              <span className='truncate text-xs text-muted-foreground'>
                {current.localized}
              </span>
            ) : null}
          </span>
          {switching ? <Spinner className='ms-auto size-4' /> : null}
        </ComboboxTrigger>
        <ComboboxContent align='end'>
          <ComboboxInput
            aria-label={t('settings.personal.appearance.searchLanguages')}
            placeholder={t('settings.personal.appearance.searchLanguages')}
            showTrigger={false}
          >
            <InputGroupAddon align='inline-start'>
              <Search aria-hidden='true' />
            </InputGroupAddon>
          </ComboboxInput>
          <ComboboxEmpty>
            {t('settings.personal.appearance.noLanguages')}
          </ComboboxEmpty>
          <ComboboxList>
            {(code: string) => {
              const option = options.get(code);
              return (
                <ComboboxItem key={code} value={code} className='py-1.5'>
                  <span className='flex min-w-0 items-baseline gap-2'>
                    <span className='font-medium'>
                      {option?.native ?? code}
                    </span>
                    {option?.localized ? (
                      <span className='truncate text-xs text-muted-foreground'>
                        {option.localized}
                      </span>
                    ) : null}
                  </span>
                </ComboboxItem>
              );
            }}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  );
}

function ColorModeField(): ReactElement {
  const { t } = useTranslation();
  const { mode, resolvedMode, setMode } = useAppTheme();
  const labelId = useId();
  const modeLabel = (value: ColorMode) =>
    t('appearance.' + value, {
      defaultValue: value[0].toUpperCase() + value.slice(1),
    });
  return (
    <ChoiceField
      labelId={labelId}
      label={t('appearance.mode', { defaultValue: 'Color mode' })}
      value={mode}
      onChange={(value) => {
        if (isColorMode(value)) setMode(value);
      }}
      className='sm:grid-cols-3'
    >
      {COLOR_MODES.map((value) => {
        const Icon = COLOR_MODE_ICONS[value];
        return (
          <ChoiceCard
            key={value}
            value={value}
            preview={<ModeThumbnail mode={value} />}
          >
            <Icon aria-hidden='true' className='size-4 shrink-0' />
            <span className='truncate'>{modeLabel(value)}</span>
            {value === 'system' ? (
              // Which of the two the system currently gives.
              <span className='truncate font-normal text-muted-foreground'>
                · {modeLabel(resolvedMode)}
              </span>
            ) : null}
          </ChoiceCard>
        );
      })}
    </ChoiceField>
  );
}

function PresetField(): ReactElement {
  const { t } = useTranslation();
  const { preset, setPreset } = useAppTheme();
  const labelId = useId();
  return (
    <ChoiceField
      labelId={labelId}
      label={t('settings.personal.appearance.preset')}
      value={preset}
      onChange={(value) => {
        const selected = themePresets.find((item) => item.id === value);
        if (selected) setPreset(selected.id);
      }}
      className='sm:grid-cols-2'
    >
      {themePresets.map((item) => (
        <ChoiceCard
          key={item.id}
          value={item.id}
          preview={<PresetPreview preset={item.id} />}
        >
          <span className='truncate'>
            {t(item.labelKey, {
              defaultValue: item.id.charAt(0).toUpperCase() + item.id.slice(1),
            })}
          </span>
        </ChoiceCard>
      ))}
    </ChoiceField>
  );
}

/** A titled group of choice cards: one radio group, named by its visible title. */
function ChoiceField({
  labelId,
  label,
  value,
  onChange,
  className,
  children,
}: {
  readonly labelId: string;
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: unknown) => void;
  readonly className?: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div className='flex flex-col gap-3'>
      <span id={labelId} className='text-sm font-semibold'>
        {label}
      </span>
      <RadioGroupPrimitive
        aria-labelledby={labelId}
        value={value}
        onValueChange={onChange}
        className={cn('grid grid-cols-1 gap-3', className)}
      >
        {children}
      </RadioGroupPrimitive>
    </div>
  );
}

/** One radio option drawn as a card: a picture of the choice above its name and a check mark. */
function ChoiceCard({
  value,
  preview,
  children,
}: {
  readonly value: string;
  readonly preview: ReactNode;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <RadioPrimitive.Root
      value={value}
      className='group/choice flex min-w-0 cursor-pointer flex-col gap-2.5 rounded-lg border bg-card p-2.5 text-start outline-none transition-colors hover:bg-hover focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:border-primary data-checked:ring-1 data-checked:ring-primary data-disabled:cursor-not-allowed data-disabled:opacity-50'
    >
      {preview}
      <span className='flex min-w-0 items-center justify-between gap-2'>
        <span className='flex min-w-0 items-center gap-1.5 text-sm font-semibold'>
          {children}
        </span>
        <span
          aria-hidden='true'
          className='flex size-4 shrink-0 items-center justify-center rounded-full border border-input text-primary-foreground group-data-checked/choice:border-primary group-data-checked/choice:bg-primary'
        >
          <Check className='hidden size-3 stroke-3 group-data-checked/choice:block' />
        </span>
      </span>
    </RadioPrimitive.Root>
  );
}

// The color mode pictures show each mode whatever mode the page is in, so their colors are fixed rather than tokens:
// the light and dark backgrounds, surfaces, lines and brand blues of the template's presets.
const MODE_PANES = {
  light: {
    ground: 'bg-[#fafafa]',
    surface: 'border-[#e4e4e7] bg-white',
    line: 'bg-[#e4e4e7]',
    brand: 'bg-[#002ad1]',
  },
  dark: {
    ground: 'bg-[#1c1c1e]',
    surface: 'border-white/10 bg-[#27272a]',
    line: 'bg-[#3f3f46]',
    brand: 'bg-[#8ca9ff]',
  },
} as const;

function ModeThumbnail({ mode }: { readonly mode: ColorMode }): ReactElement {
  return (
    <span
      aria-hidden='true'
      className='flex h-14 overflow-hidden rounded-md border border-foreground/10'
    >
      {mode === 'system' ? (
        <>
          <ModePane pane='light' />
          <ModePane pane='dark' />
        </>
      ) : (
        <ModePane pane={mode} />
      )}
    </span>
  );
}

function ModePane({ pane }: { readonly pane: 'light' | 'dark' }): ReactElement {
  const colors = MODE_PANES[pane];
  return (
    <span className={cn('flex flex-1 gap-1.5 p-1.5', colors.ground)}>
      <span
        className={cn(
          'flex w-4.5 flex-col gap-1 rounded-sm border p-1',
          colors.surface,
        )}
      >
        <span className={cn('h-1.5 rounded-xs', colors.brand)} />
        <span className={cn('h-1 rounded-xs', colors.line)} />
        <span className={cn('h-1 rounded-xs', colors.line)} />
      </span>
      <span className='flex flex-1 flex-col gap-1'>
        <span className={cn('h-1.5 w-3/5 rounded-xs', colors.brand)} />
        <span
          className={cn(
            'flex flex-1 flex-col gap-1 rounded-sm border px-1 py-1',
            colors.surface,
          )}
        >
          <span className={cn('h-1 w-11/12 rounded-xs', colors.line)} />
          <span className={cn('h-1 w-2/3 rounded-xs', colors.line)} />
        </span>
      </span>
    </span>
  );
}

const PREVIEW_ROWS = [0, 1, 2, 3, 4, 5];

/**
 * A miniature page in the preset's own tokens: `.theme-preview[data-theme]` carries the preset's colors in the current
 * mode and its spacing, which `client/styles.css` turns into the picture's padding and row height, so the number of
 * rows that fit the fixed-size picture shows how dense the preset is.
 */
function PresetPreview({
  preset,
}: {
  readonly preset: ThemePresetId;
}): ReactElement {
  return (
    <span
      aria-hidden='true'
      data-theme={preset}
      className='theme-preview grid h-[6.75rem] grid-cols-[2.75rem_minmax(0,1fr)] overflow-hidden rounded-md border border-foreground/10 bg-background'
    >
      <span className='flex flex-col gap-(--preview-gap) border-e bg-card p-(--preview-pad)'>
        <span className='h-[0.4375rem] shrink-0 rounded-xs border-s-[0.15rem] border-primary bg-accent' />
        <span className='h-[0.4375rem] shrink-0 rounded-xs bg-muted' />
        <span className='h-[0.4375rem] shrink-0 rounded-xs bg-muted' />
        <span className='h-[0.4375rem] shrink-0 rounded-xs bg-muted' />
      </span>
      <span className='flex min-w-0 flex-col gap-(--preview-gap) overflow-hidden p-(--preview-pad)'>
        <span className='flex shrink-0 items-center justify-between gap-2'>
          <span className='h-2 w-1/2 rounded-xs bg-foreground/70' />
          <span className='h-(--preview-row) w-9 shrink-0 rounded-sm bg-primary' />
        </span>
        <span className='flex min-h-0 flex-col overflow-hidden rounded-sm border bg-card'>
          {PREVIEW_ROWS.map((row) => (
            <span
              key={row}
              className='flex h-(--preview-row) shrink-0 items-center justify-between gap-2 border-b px-[0.375rem] last:border-b-0'
            >
              <span className='h-[0.3125rem] w-2/5 rounded-xs bg-muted-foreground/45' />
              <span className='h-[0.3125rem] w-1/4 rounded-xs bg-muted' />
              <span className='h-[0.4375rem] w-[1.125rem] rounded-full bg-accent' />
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}
