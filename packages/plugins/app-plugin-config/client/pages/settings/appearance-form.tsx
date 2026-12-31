import { Radio as RadioPrimitive } from '@base-ui/react/radio';
import {
  resolveAppUrl,
  SYSTEM_SETTINGS_ROUTE_PATH,
  usePersonalSettingsNavigation,
} from '@nocobase/app-client';
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group';
import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';
import { cn } from 'cn';
import { useId, type ReactElement, type ReactNode } from 'react';

import {
  Card as UiCard,
  CardContent,
  CardHeader,
  CardTitle,
} from '#components/ui/card';
import { Input } from '#components/ui/input';

import { currentValue, type Translate } from '../../lib/format.js';
import {
  ChoiceCard,
  ModeThumbnail,
  PresetPreview,
  SidebarThumbnail,
} from './choice-cards.js';
import { fieldsOf, type Field, type SettingsFormProps } from './fields.js';
import { imageUrl, resolveLogo, resolveWatermark } from './brand-images.js';
import { BrandMark } from './brand-mark.js';
import { ImageField, type Uploads } from './image-field.js';
import { Preview } from './preview.js';
import { FieldHeader, RefusedNote } from './setting-field.js';
import { useThemeColors } from './theme-colors.js';

const LOGOS = ['light', 'dark', 'mark', 'markDark'] as const;
/** The logos meant for the dark scheme, drawn on a dark ground. */
const DARK_LOGOS = new Set<string>(['dark', 'markDark']);
const SCHEMES = ['light', 'dark', 'system'] as const;
const SIDEBARS = ['sidebar', 'floating', 'inset'] as const;
const ENTRIES = ['sidebar', 'header', 'none'] as const;
const OPEN_MODES = ['page', 'dialog'] as const;
/** Theme presets the page has words for; any other preset the server lists is offered by its id. */
const KNOWN_THEMES = new Set(['default', 'compact']);

const SCHEME_ICONS: Readonly<Record<(typeof SCHEMES)[number], LucideIcon>> = {
  system: Monitor,
  light: Sun,
  dark: Moon,
};

const text = (value: unknown): string =>
  typeof value === 'string' ? value : '';

export function AppearanceForm({
  language,
  saveBar,
  uploads,
  t,
  ...props
}: SettingsFormProps & {
  /** The default language's control, which is not a `client` setting, shown beside the application's name. */
  readonly language: ReactNode;
  /** The bar that saves, kept at the foot of the form column so it lines up with the cards rather than the preview. */
  readonly saveBar?: ReactNode;
  readonly uploads: Uploads;
  readonly t: Translate;
}): ReactElement {
  const field = fieldsOf(props);
  const title = field('app.title');
  const favicon = field('app.favicon');
  const watermark = withBuiltinReset(
    field('app.watermark'),
    props.onDraft,
    t('clientPanel.brand.watermarkBuiltin'),
  );
  const scheme = field('app.defaultColorScheme');
  const theme = field('app.defaultTheme');
  const sidebar = field('layout.sidebarVariant');
  const entry = field('systemSettings.entry');
  const openMode = field('personalSettings.openMode');
  const footerTitle = field('layout.sidebarFooter.title');
  const footerSubtitle = field('layout.sidebarFooter.subtitle');
  const footerHref = field('layout.sidebarFooter.href');
  const logos = Object.fromEntries(
    LOGOS.map((logo) => [logo, field(`app.logo.${logo}`)]),
  ) as Record<(typeof LOGOS)[number], Field>;
  const themes = (theme.item?.enum ?? []).filter(
    (value): value is string => typeof value === 'string',
  );
  // What the Default template's shell uses while a setting is empty: the first preset the server allows, and each logo
  // falling back as the shell's do.
  const defaultTheme = themes[0] ?? 'default';
  const shownTheme = text(theme.value) || defaultTheme;
  // Without themes to choose from, the pictures keep the theme the page is in.
  const themeColors = useThemeColors(themes.length ? shownTheme : undefined);
  const logoShorthand = field('app.logo');
  const single = imageUrl(logoShorthand.value);
  const logo = resolveLogo(
    single
      ? { light: single, dark: single, mark: single, markDark: single }
      : {
          light: imageUrl(logos.light.value),
          dark: imageUrl(logos.dark.value),
          mark: imageUrl(logos.mark.value),
          markDark: imageUrl(logos.markDark.value),
        },
  );
  const hasLogoFields = LOGOS.some((name) => logos[name].item);
  const footerFields = [footerTitle, footerSubtitle, footerHref];
  const footerShorthand = field('layout.sidebarFooter');
  const hasFooterFields = footerFields.some((footer) => footer.item);
  const shownWatermark = resolveWatermark(watermark.value);
  // Every change the save bar would save, the default language included.
  const unsaved = Object.keys(props.drafts).length > 0;
  const imagePlaceholder = t('clientPanel.brand.imagePlaceholder');
  return (
    <div
      data-client-panel
      ref={themeColors}
      className={
        'grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-6'
      }
    >
      {/* Beside the form where there is room, in view while its changes are made further down. */}
      <div className={'xl:sticky xl:top-6 xl:order-last'}>
        <Preview
          title={text(title.value)}
          favicon={imageUrl(favicon.value)}
          scheme={text(scheme.value) || 'system'}
          theme={shownTheme}
          sidebar={text(sidebar.value) || 'sidebar'}
          entry={text(entry.value) || 'sidebar'}
          footerTitle={text(footerTitle.value).trim()}
          footerSubtitle={text(footerSubtitle.value).trim()}
          watermark={shownWatermark}
          logo={logo}
          unsaved={unsaved}
          t={t}
        />
      </div>
      <div data-form-column className='min-w-0 space-y-4'>
        <Card title={t('clientPanel.basics.title')}>
          <div className='grid gap-4 md:grid-cols-2'>
            <TextField
              field={title}
              label={t('clientPanel.brand.appTitle')}
              placeholder='NocoBase'
              t={t}
            />
            {language}
          </div>
        </Card>

        <Card
          title={t('clientPanel.brand.title')}
          description={
            uploads.enabled
              ? t('clientPanel.brand.hint')
              : t('clientPanel.brand.hintNoUploads')
          }
        >
          {!hasLogoFields && logoShorthand.item && (
            <ShorthandNote
              field={logoShorthand}
              setting={t('clientPanel.brand.logo')}
              t={t}
            />
          )}
          {/* The brand's six images in one grid: the logos, then the browser tab icon and the watermark. */}
          <div className='grid gap-4 sm:grid-cols-2' data-brand-images>
            {hasLogoFields &&
              LOGOS.map((name) => (
                <ImageField
                  key={name}
                  field={logos[name]}
                  label={t(`clientPanel.brand.logos.${name}`)}
                  placeholder={
                    name === 'light'
                      ? imagePlaceholder
                      : t(`clientPanel.brand.fallbacks.${name}`)
                  }
                  dark={DARK_LOGOS.has(name)}
                  {...(DARK_LOGOS.has(name)
                    ? { tag: t('clientPanel.brand.darkPreview') }
                    : {})}
                  uploads={uploads}
                  t={t}
                />
              ))}
            <ImageField
              field={favicon}
              label={t('clientPanel.brand.favicon')}
              placeholder={imagePlaceholder}
              tag='Favicon'
              uploads={uploads}
              t={t}
            />
            <ImageField
              field={watermark}
              label={t('clientPanel.brand.watermark')}
              placeholder={
                shownWatermark === 'builtin'
                  ? t('clientPanel.brand.watermarkBuiltin')
                  : t('clientPanel.brand.watermarkNone')
              }
              builtin={<BrandMark className='size-full text-primary' />}
              clearLabel={t('clientPanel.brand.watermarkHide')}
              uploads={uploads}
              t={t}
            />
          </div>
        </Card>

        <Card
          title={t('clientPanel.appearance.title')}
          description={
            <>
              {t('clientPanel.appearance.hint')} <PreferencesLink t={t} />
            </>
          }
        >
          <CardChoices
            field={scheme}
            label={t('clientPanel.appearance.scheme')}
            fallback='system'
            className='sm:grid-cols-3'
            t={t}
          >
            {SCHEMES.map((value) => {
              const Icon = SCHEME_ICONS[value];
              return (
                <ChoiceCard
                  key={value}
                  value={value}
                  preview={<ModeThumbnail mode={value} />}
                >
                  <Icon aria-hidden='true' className='size-4 shrink-0' />
                  <span className='truncate'>
                    {t(`clientPanel.appearance.schemes.${value}.title`)}
                  </span>
                </ChoiceCard>
              );
            })}
          </CardChoices>
          {themes.length > 0 && (
            <CardChoices
              field={theme}
              label={t('clientPanel.appearance.theme')}
              fallback={defaultTheme}
              className='sm:grid-cols-2'
              t={t}
            >
              {themes.map((value) => (
                <ChoiceCard
                  key={value}
                  value={value}
                  preview={<PresetPreview preset={value} />}
                >
                  <span className='truncate'>
                    {KNOWN_THEMES.has(value)
                      ? t(`clientPanel.appearance.themes.${value}.title`)
                      : value}
                  </span>
                </ChoiceCard>
              ))}
            </CardChoices>
          )}
        </Card>

        <Card title={t('clientPanel.layout.title')}>
          <CardChoices
            field={sidebar}
            label={t('clientPanel.layout.sidebar')}
            fallback='sidebar'
            className='sm:grid-cols-3'
            t={t}
          >
            {SIDEBARS.map((value) => (
              <ChoiceCard
                key={value}
                value={value}
                preview={<SidebarThumbnail variant={value} />}
              >
                <span className='truncate'>
                  {t(`clientPanel.layout.sidebars.${value}.title`)}
                </span>
              </ChoiceCard>
            ))}
          </CardChoices>
          {(entry.item || openMode.item) && (
            // The entry's three choices are longer than the open mode's two, so they get more of the row.
            <div className='grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]'>
              <Segmented
                field={entry}
                label={t('clientPanel.layout.entry')}
                options={ENTRIES.map((value) => ({
                  value,
                  title: t(`clientPanel.layout.entries.${value}.title`),
                }))}
                fallback='sidebar'
                // Without an entry the address is the only way back here, which the field has to say and show.
                note={
                  <>
                    {t('clientPanel.layout.entries.none.description')}{' '}
                    <SettingsAddress />
                  </>
                }
                t={t}
              />
              <Segmented
                field={openMode}
                label={t('catalog.personalSettingsOpenMode.title')}
                options={OPEN_MODES.map((value) => ({
                  value,
                  title: t(`clientPanel.layout.openModes.${value}`),
                }))}
                fallback='page'
                note={t('clientPanel.layout.openModeHint')}
                t={t}
              />
            </div>
          )}
          {/* The footer's own text is declared only where the application offers it (Professional and Enterprise). */}
          {(hasFooterFields || footerShorthand.item) && (
            <div className='space-y-3 border-t pt-4' data-footer-fields>
              <p className='text-sm leading-5 font-medium'>
                {t('clientPanel.layout.footer')}
              </p>
              {hasFooterFields ? (
                <div className='grid gap-4 md:grid-cols-3'>
                  <TextField
                    field={footerTitle}
                    label={t('clientPanel.layout.footerTitle')}
                    t={t}
                  />
                  <TextField
                    field={footerSubtitle}
                    label={t('clientPanel.layout.footerSubtitle')}
                    t={t}
                  />
                  <TextField
                    field={footerHref}
                    label={t('clientPanel.layout.footerHref')}
                    placeholder='https://'
                    t={t}
                  />
                </div>
              ) : (
                <ShorthandNote
                  field={footerShorthand}
                  setting={t('clientPanel.layout.footer')}
                  t={t}
                />
              )}
            </div>
          )}
        </Card>
        {saveBar}
      </div>
    </div>
  );
}

/**
 * The watermark's Reset to default always brings the built-in NocoBase watermark back, whatever config.yml says and
 * whether or not the change was saved: it drops an unsaved change from it, removes a stored value when what remains
 * is the built-in one, and otherwise stores `true`, which is the built-in one over config.yml's switch or image.
 */
function withBuiltinReset(
  field: Field,
  onDraft: SettingsFormProps['onDraft'],
  hint: string,
): Field {
  const { item } = field;
  if (!item || !field.editable || resolveWatermark(field.value) === 'builtin')
    return { ...field, reset: undefined };
  const reset =
    field.draft?.op === 'set' &&
    resolveWatermark(currentValue(item)) === 'builtin'
      ? () => onDraft(field.path, undefined)
      : item.source === 'store' &&
          item.actions.includes('reset') &&
          resolveWatermark(item.baseValue) === 'builtin'
        ? () => onDraft(field.path, { op: 'unset' })
        : () => onDraft(field.path, { op: 'set', value: true });
  return { ...field, reset, resetHint: hint };
}

function Card({
  title,
  description,
  children,
}: {
  readonly title: string;
  /** A short line beside the title on what the card's settings are; a line break in it starts a new line. */
  readonly description?: ReactNode;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <UiCard role='region' aria-label={title} className='gap-0 py-0'>
      <CardHeader className='flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b py-3'>
        <CardTitle className='text-sm font-semibold'>
          <h3>{title}</h3>
        </CardTitle>
        {description && (
          <p className='text-xs whitespace-pre-line text-muted-foreground'>
            {description}
          </p>
        )}
      </CardHeader>
      <CardContent className='space-y-5 py-4'>{children}</CardContent>
    </UiCard>
  );
}

/** The value config.yml gives, short enough to read in a sentence: a long address or inline image is cut. */
function shownValue(value: unknown): string {
  const shown = typeof value === 'string' ? value : JSON.stringify(value);
  return shown.length > 48 ? `${shown.slice(0, 47)}…` : shown;
}

/**
 * Says config.yml sets a group of fields as one value, which hides them here, and that removing it there brings them
 * back.
 */
function ShorthandNote({
  field,
  setting,
  t,
}: {
  readonly field: Field;
  readonly setting: string;
  readonly t: Translate;
}): ReactElement {
  return (
    <p
      data-shorthand={field.path}
      className='rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground'
    >
      {t('settings.shorthand', {
        setting,
        value: shownValue(field.value),
      })}
    </p>
  );
}

function TextField({
  field,
  label,
  placeholder,
  t,
}: {
  readonly field: Field;
  readonly label: string;
  readonly placeholder?: string;
  readonly t: Translate;
}): ReactElement | null {
  const id = useId();
  // A setting the application does not offer has no item, and no control either.
  if (!field.item) return null;
  return (
    <div data-path={field.path} className='min-w-0 space-y-1.5'>
      <FieldHeader field={field} label={label} htmlFor={id} t={t} />
      <Input
        id={id}
        value={text(field.value)}
        placeholder={placeholder}
        disabled={!field.editable}
        aria-invalid={field.refused || undefined}
        aria-describedby={field.refused ? `${id}-error` : undefined}
        onChange={(event) => field.set(event.target.value)}
      />
      <RefusedNote field={field} id={`${id}-error`} t={t} />
    </div>
  );
}

/** Choices drawn as cards with a picture of each, as people's own Preferences page draws them. */
function CardChoices({
  field,
  label,
  fallback,
  className,
  t,
  children,
}: {
  readonly field: Field;
  readonly label: string;
  /** What the application uses while the setting is empty. */
  readonly fallback: string;
  readonly className?: string;
  readonly t: Translate;
  readonly children: ReactNode;
}): ReactElement | null {
  // A setting the application does not offer has no item, and no control either.
  if (!field.item) return null;
  return (
    <div data-path={field.path} className='space-y-2'>
      <FieldHeader
        field={field}
        label={label}
        labelId={`${field.path}-label`}
        t={t}
      />
      <RadioGroupPrimitive
        aria-labelledby={`${field.path}-label`}
        value={text(field.value) || fallback}
        disabled={!field.editable}
        onValueChange={(next) => typeof next === 'string' && field.set(next)}
        className={cn('grid grid-cols-1 gap-3', className)}
      >
        {children}
      </RadioGroupPrimitive>
      <RefusedNote field={field} t={t} />
    </div>
  );
}

/** A compact row of choices of which one is chosen, for a few short options; a note below says what they mean. */
function Segmented({
  field,
  label,
  options,
  fallback,
  note,
  t,
}: {
  readonly field: Field;
  readonly label: string;
  readonly options: readonly {
    readonly value: string;
    readonly title: string;
  }[];
  /** What the application uses while the setting is empty. */
  readonly fallback: string;
  readonly note?: ReactNode;
  readonly t: Translate;
}): ReactElement | null {
  // A setting the application does not offer has no item, and no control either.
  if (!field.item) return null;
  return (
    <div data-path={field.path} className='min-w-0 space-y-1.5'>
      <FieldHeader
        field={field}
        label={label}
        labelId={`${field.path}-label`}
        t={t}
      />
      <RadioGroupPrimitive
        aria-labelledby={`${field.path}-label`}
        value={text(field.value) || fallback}
        disabled={!field.editable}
        onValueChange={(next) => typeof next === 'string' && field.set(next)}
        className='inline-flex max-w-full flex-wrap gap-0.5 rounded-lg bg-muted p-0.5'
      >
        {options.map(({ value, title }) => (
          <RadioPrimitive.Root
            key={value}
            value={value}
            data-choice={value}
            className='inline-flex h-7 cursor-pointer items-center justify-center rounded-md px-2.5 text-sm whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:bg-background data-checked:font-medium data-checked:text-foreground data-checked:shadow-xs data-disabled:cursor-not-allowed data-disabled:opacity-50'
          >
            {title}
          </RadioPrimitive.Root>
        ))}
      </RadioGroupPrimitive>
      <RefusedNote field={field} t={t} />
      {note && <p className='text-xs text-muted-foreground'>{note}</p>}
    </div>
  );
}

const linkClass =
  'cursor-pointer font-medium text-primary underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none';

/** Opens the person's own Preferences, where what they choose wins over the defaults set here. */
function PreferencesLink({ t }: { readonly t: Translate }): ReactElement {
  const { open } = usePersonalSettingsNavigation();
  return (
    <button
      type='button'
      className={linkClass}
      onClick={() => open('page', 'preferences')}
    >
      {t('clientPanel.appearance.preferences')}
    </button>
  );
}

/**
 * The address System settings opens from, under the application's own base path (such as `/main/settings`), so an
 * administrator can keep it before hiding the entry. It opens in a new tab, leaving unsaved changes here as they are.
 */
function SettingsAddress(): ReactElement {
  const address = resolveAppUrl(SYSTEM_SETTINGS_ROUTE_PATH);
  return (
    <a
      href={address}
      target='_blank'
      rel='noreferrer'
      className={`${linkClass} break-all`}
    >
      {address}
    </a>
  );
}
