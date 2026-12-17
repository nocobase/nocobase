import {
  Bell,
  Box,
  Monitor,
  Moon,
  Settings,
  Sun,
  type LucideIcon,
} from 'lucide-react';
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group';
import { cn } from 'cn';
import {
  useId,
  useSyncExternalStore,
  type ReactElement,
  type ReactNode,
} from 'react';

import { StatusBadge } from '#components/status-badge';
import {
  Card as UiCard,
  CardContent,
  CardHeader,
  CardTitle,
} from '#components/ui/card';
import { FieldLabel } from '#components/ui/field';
import { Input } from '#components/ui/input';
import { RadioGroup, RadioGroupItem } from '#components/ui/radio-group';
import { Switch } from '#components/ui/switch';

import type { Translate } from '../../lib/format.js';
import { fieldsOf, type Field, type SettingsFormProps } from './fields.js';
import { ChoiceCard, ModeThumbnail, PresetPreview } from './choice-cards.js';
import { LockNote, ResetButton } from './setting-field.js';

const LOGOS = ['light', 'dark', 'mark', 'markDark'] as const;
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

/**
 * A logo or icon address the shell would show, by the Default template's rule (`imageUrl` in its
 * `client/lib/shell-config.ts`): a path served by the application, an `http(s)` URL or an inline image.
 */
function imageUrl(value: unknown): string {
  const url = text(value).trim();
  return /^\/(?!\/)/u.test(url) ||
    /^https?:\/\//iu.test(url) ||
    /^data:image\//iu.test(url)
    ? url
    : '';
}

/** The color scheme a `system` choice shows on this browser. */
function useSystemDark(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia?.('(prefers-color-scheme: dark)');
      query?.addEventListener('change', onChange);
      return () => query?.removeEventListener('change', onChange);
    },
    () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false,
    () => false,
  );
}

/** Whether the application itself shows its dark scheme, which the template marks with `.dark` on the root. */
function useAppDark(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const observer = new MutationObserver(onChange);
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class'],
      });
      return () => observer.disconnect();
    },
    () => document.documentElement.classList.contains('dark'),
    () => false,
  );
}

export function AppearanceForm({
  language,
  saveBar,
  t,
  ...props
}: SettingsFormProps & {
  /** The default language's control, which is not a `client` setting, shown beside the application's name. */
  readonly language: ReactNode;
  /** The bar that saves, kept at the foot of the form column so it lines up with the cards rather than the preview. */
  readonly saveBar?: ReactNode;
  readonly t: Translate;
}): ReactElement {
  const field = fieldsOf(props);
  const title = field('app.title');
  const favicon = field('app.favicon');
  const watermark = field('app.watermark');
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
  // What the Default template's shell uses while a setting is empty: the first preset the server allows, the watermark
  // unless a logo of the application's own replaces the NocoBase mark, and each logo falling back as the shell's do.
  const defaultTheme = themes[0] ?? 'default';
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
  const showsWatermark =
    typeof watermark.value === 'boolean' ? watermark.value : !logo;
  const unsaved = Object.keys(props.drafts).some((path) =>
    path.startsWith(`${props.section}.`),
  );
  return (
    <div
      data-client-panel
      className={
        'grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-6'
      }
    >
      {/* Beside the form where there is room, in view while its changes are made further down. */}
      <div className={'xl:sticky xl:top-6 xl:order-last'}>
        <Preview
          title={text(title.value)}
          scheme={text(scheme.value) || 'system'}
          theme={text(theme.value) || defaultTheme}
          sidebar={text(sidebar.value) || 'sidebar'}
          entry={text(entry.value) || 'sidebar'}
          footerTitle={text(footerTitle.value).trim()}
          footerSubtitle={text(footerSubtitle.value).trim()}
          watermark={showsWatermark}
          logo={logo}
          unsaved={unsaved}
          t={t}
        />
      </div>
      <div data-form-column className='min-w-0 space-y-4'>
        <Card title={t('clientPanel.basics.title')}>
          <div className='grid gap-3 md:grid-cols-3'>
            <TextField
              field={title}
              label={t('clientPanel.brand.appTitle')}
              placeholder='NocoBase'
              t={t}
            />
            {language}
            <TextField
              field={favicon}
              label={t('clientPanel.brand.favicon')}
              placeholder={t('clientPanel.brand.imagePlaceholder')}
              image
              t={t}
            />
          </div>
        </Card>

        <Card title={t('clientPanel.brand.title')}>
          {hasLogoFields ? (
            <div className='grid gap-3 sm:grid-cols-2'>
              {LOGOS.map((logo) => (
                <TextField
                  key={logo}
                  field={logos[logo]}
                  label={t(`clientPanel.brand.logos.${logo}`)}
                  placeholder={t('clientPanel.brand.imagePlaceholder')}
                  image
                  boxed
                  t={t}
                />
              ))}
            </div>
          ) : (
            logoShorthand.item && (
              <ShorthandNote
                field={logoShorthand}
                setting={t('clientPanel.brand.logo')}
                t={t}
              />
            )
          )}
          <SwitchField
            field={watermark}
            checked={showsWatermark}
            label={t('clientPanel.brand.watermark')}
            t={t}
          />
        </Card>

        <Card title={t('clientPanel.appearance.title')}>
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
          <Choices
            field={sidebar}
            label={t('clientPanel.layout.sidebar')}
            options={SIDEBARS.map((value) => ({
              value,
              title: t(`clientPanel.layout.sidebars.${value}.title`),
            }))}
            fallback='sidebar'
            t={t}
          />
          <Choices
            field={entry}
            label={t('clientPanel.layout.entry')}
            options={ENTRIES.map((value) => ({
              value,
              title: t(`clientPanel.layout.entries.${value}.title`),
              // Without an entry the address is the only way back here, which the choice has to say.
              description:
                value === 'none'
                  ? t(`clientPanel.layout.entries.${value}.description`)
                  : undefined,
            }))}
            fallback='sidebar'
            t={t}
          />
          {openMode.item && (
            <Choices
              field={openMode}
              label={t('catalog.personalSettingsOpenMode.title')}
              options={OPEN_MODES.map((value) => ({
                value,
                title: t(`clientPanel.layout.openModes.${value}`),
              }))}
              fallback='page'
              t={t}
            />
          )}
          {/* The footer's own text is declared only where the application offers it (Professional and Enterprise). */}
          {(hasFooterFields || footerShorthand.item) && (
            <div className='space-y-2'>
              <p className='text-sm font-medium'>
                {t('clientPanel.layout.footer')}
              </p>
              {hasFooterFields ? (
                <div className='grid gap-3 md:grid-cols-3'>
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

function Card({
  title,
  children,
}: {
  readonly title: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <UiCard role='region' aria-label={title} className='gap-0 py-0'>
      <CardHeader className='border-b py-3'>
        <CardTitle className='text-sm font-semibold'>
          <h3>{title}</h3>
        </CardTitle>
      </CardHeader>
      <CardContent className='space-y-4 py-4'>{children}</CardContent>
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
  image = false,
  boxed = false,
  t,
}: {
  readonly field: Field;
  readonly label: string;
  readonly placeholder?: string;
  /** Shows the image the value points at. */
  readonly image?: boolean;
  readonly boxed?: boolean;
  readonly t: Translate;
}): ReactElement | null {
  const id = useId();
  // A setting the application does not offer has no item, and no control either.
  if (!field.item) return null;
  const value = text(field.value);
  const src = image ? imageUrl(value) : '';
  return (
    <div
      data-path={field.path}
      className={`min-w-0 space-y-1.5 ${boxed ? 'rounded-lg border bg-muted/50 p-2.5' : ''}`}
    >
      <div className='flex flex-wrap items-center gap-1.5'>
        <label htmlFor={id} className='text-xs font-medium'>
          {label}
        </label>
        <LockNote field={field} t={t} />
      </div>
      <div className='flex items-center gap-2'>
        {image && (
          <span className='flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-card'>
            {src ? (
              <img
                src={src}
                alt=''
                className='max-h-full max-w-full object-contain'
              />
            ) : null}
          </span>
        )}
        <Input
          id={id}
          value={value}
          placeholder={placeholder}
          disabled={!field.editable}
          onChange={(event) => field.set(event.target.value)}
        />
        <ResetButton field={field} label={label} t={t} />
      </div>
    </div>
  );
}

function SwitchField({
  field,
  checked,
  label,
  t,
}: {
  readonly field: Field;
  /** What the application shows, which an empty setting decides by a rule of its own. */
  readonly checked: boolean;
  readonly label: string;
  readonly t: Translate;
}): ReactElement | null {
  const id = useId();
  // A setting the application does not offer has no item, and no control either.
  if (!field.item) return null;
  return (
    <div
      data-path={field.path}
      className='flex items-start justify-between gap-3 rounded-lg border bg-muted/50 px-3 py-2.5'
    >
      <div className='min-w-0 space-y-0.5'>
        <div className='flex flex-wrap items-center gap-1.5'>
          <label htmlFor={id} className='text-sm font-medium'>
            {label}
          </label>
          <LockNote field={field} t={t} />
        </div>
      </div>
      <Switch
        id={id}
        aria-label={label}
        checked={checked}
        disabled={!field.editable}
        onCheckedChange={(next) => field.set(next)}
      />
    </div>
  );
}

interface Choice {
  readonly value: string;
  readonly title: string;
  readonly description?: string | undefined;
  readonly icon?: LucideIcon;
}

/** A setting's label with what is said beside it: that it is locked. */
function ChoiceLabel({
  field,
  label,
  t,
}: {
  readonly field: Field;
  readonly label: string;
  readonly t: Translate;
}): ReactElement {
  return (
    <div className='flex flex-wrap items-center gap-1.5'>
      <p className='text-sm font-medium' id={`${field.path}-label`}>
        {label}
      </p>
      <LockNote field={field} t={t} />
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
      <ChoiceLabel field={field} label={label} t={t} />
      <RadioGroupPrimitive
        aria-labelledby={`${field.path}-label`}
        value={text(field.value) || fallback}
        disabled={!field.editable}
        onValueChange={(next) => typeof next === 'string' && field.set(next)}
        className={cn('grid grid-cols-1 gap-3', className)}
      >
        {children}
      </RadioGroupPrimitive>
    </div>
  );
}

/** A row of cards of which one is chosen, the way a radio group is. */
function Choices({
  field,
  label,
  options,
  fallback,
  t,
}: {
  readonly field: Field;
  readonly label: string;
  readonly options: readonly Choice[];
  /** What the application uses while the setting is empty. */
  readonly fallback: string;
  readonly t: Translate;
}): ReactElement | null {
  // A setting the application does not offer has no item, and no control either.
  if (!field.item) return null;
  const selected = text(field.value) || fallback;
  return (
    <div data-path={field.path} className='space-y-2'>
      <ChoiceLabel field={field} label={label} t={t} />
      <RadioGroup
        aria-labelledby={`${field.path}-label`}
        value={selected}
        disabled={!field.editable}
        onValueChange={(next) => typeof next === 'string' && field.set(next)}
        className='grid gap-2 sm:grid-cols-3'
      >
        {options.map(({ value, title, description, icon: Icon }) => (
          <FieldLabel
            key={value}
            data-choice={value}
            className='w-full min-w-0 cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 font-normal transition-colors hover:bg-muted has-data-checked:border-primary has-data-checked:bg-primary/5 has-data-disabled:cursor-not-allowed has-data-disabled:opacity-60'
          >
            <RadioGroupItem value={value} className='mt-0.5' />
            {Icon && (
              <Icon
                className='mt-0.5 size-4 shrink-0 text-muted-foreground'
                aria-hidden
              />
            )}
            <span className='min-w-0'>
              <span className='block text-sm font-medium'>{title}</span>
              {description && (
                <span className='block text-xs text-muted-foreground'>
                  {description}
                </span>
              )}
            </span>
          </FieldLabel>
        ))}
      </RadioGroup>
    </div>
  );
}

/** The application shell in miniature, drawn from the values the controls show. */
function Preview({
  title,
  scheme,
  theme,
  sidebar,
  entry,
  footerTitle,
  footerSubtitle,
  watermark,
  logo: logos,
  unsaved,
  t,
}: {
  readonly title: string;
  readonly scheme: string;
  readonly theme: string;
  readonly sidebar: string;
  readonly entry: string;
  readonly footerTitle: string;
  readonly footerSubtitle: string;
  readonly watermark: boolean;
  readonly logo: ResolvedLogo | undefined;
  readonly unsaved: boolean;
  readonly t: Translate;
}): ReactElement {
  const systemDark = useSystemDark();
  const appDark = useAppDark();
  const dark = scheme === 'dark' || (scheme === 'system' && systemDark);
  // The preview draws with the theme's own tokens; a scheme other than the page's shows them inverted.
  const inverted = dark !== appDark;
  const name = title || 'NocoBase';
  const logo = logos ? (dark ? logos.dark : logos.light) : undefined;
  const compact = theme === 'compact';
  const gap = compact ? 'gap-1' : 'gap-1.5';
  const ground = inverted
    ? 'bg-foreground text-background'
    : 'bg-muted text-foreground';
  const surface = inverted ? 'bg-background/10' : 'bg-card';
  const line = inverted ? 'border-background/15' : 'border-border';
  const bar = inverted ? 'bg-background/25' : 'bg-muted-foreground/20';
  const tile = inverted ? 'bg-background/5' : 'bg-background';
  const side =
    sidebar === 'floating'
      ? `m-2 rounded-lg border shadow-sm ${line} ${surface}`
      : sidebar === 'inset'
        ? ''
        : `border-r ${line} ${surface}`;
  const main =
    sidebar === 'inset'
      ? `my-2 mr-2 rounded-lg border shadow-sm ${line} ${surface}`
      : '';
  return (
    <figure
      aria-label={t('clientPanel.preview.label')}
      className='space-y-1.5'
      data-preview
      data-scheme={dark ? 'dark' : 'light'}
      data-sidebar={sidebar}
      data-entry={entry}
    >
      <figcaption className='flex flex-wrap items-center gap-2 text-xs text-muted-foreground'>
        {t('clientPanel.preview.label')}
        {unsaved && (
          <StatusBadge tone='info'>
            {t('clientPanel.preview.unsaved')}
          </StatusBadge>
        )}
      </figcaption>
      <div
        data-theme={theme}
        className={`theme-preview relative flex h-48 overflow-hidden rounded-lg border text-xs ${ground}`}
      >
        <aside className={`flex w-36 shrink-0 flex-col p-2 ${gap} ${side}`}>
          <div className='flex min-w-0 items-center gap-1.5 pb-1'>
            {logo ? (
              <img src={logo} alt='' className='h-4 max-w-24 object-contain' />
            ) : (
              <span className='flex size-4 shrink-0 items-center justify-center rounded bg-primary text-xs leading-none font-bold text-primary-foreground'>
                {name.slice(0, 1).toUpperCase()}
              </span>
            )}
            <span className='truncate font-semibold' data-preview-title>
              {name}
            </span>
          </div>
          <span className='h-2 w-4/5 rounded bg-primary/70' />
          <span className={`h-2 w-3/5 rounded ${bar}`} />
          <span className={`h-2 w-2/3 rounded ${bar}`} />
          <div className='mt-auto space-y-1'>
            {entry === 'sidebar' && (
              <span className='flex items-center gap-1 opacity-80'>
                <Settings className='size-3' aria-hidden />
                {t('clientPanel.preview.settings')}
              </span>
            )}
            {footerTitle && (
              <span className='block min-w-0' data-preview-footer>
                <span className='block truncate font-medium'>
                  {footerTitle}
                </span>
                {footerSubtitle && (
                  <span className='block truncate opacity-60'>
                    {footerSubtitle}
                  </span>
                )}
              </span>
            )}
          </div>
        </aside>
        <div className={`flex min-w-0 flex-1 flex-col ${main}`}>
          <div
            className={`flex items-center justify-end gap-1.5 border-b px-2 py-1.5 ${line}`}
          >
            <Bell className='size-3 opacity-60' aria-hidden />
            {entry === 'header' && (
              <span
                className={`flex items-center gap-1 rounded-full border px-1.5 ${line}`}
              >
                <Settings className='size-3' aria-hidden />
                {t('clientPanel.preview.inHeader')}
              </span>
            )}
            <span className='size-4 rounded-full bg-primary/60' />
          </div>
          <div className={`grid flex-1 grid-cols-3 p-2 ${gap}`}>
            {[0, 1, 2].map((index) => (
              <span key={index} className={`rounded border ${line} ${tile}`} />
            ))}
          </div>
        </div>
        {watermark && (
          <Box
            aria-hidden
            data-preview-watermark
            className='pointer-events-none absolute top-6 right-3 size-24 text-primary opacity-10'
          />
        )}
      </div>
    </figure>
  );
}

interface ResolvedLogo {
  readonly light: string;
  readonly dark: string;
  readonly mark: string;
  readonly markDark: string;
}

/**
 * The logos the shell shows, by the Default template's rule (`resolveLogo` in its `client/lib/shell-config.ts`): the
 * first of light, mark, dark and mark (dark) stands in for those not set. Undefined when none is set.
 */
function resolveLogo(value: {
  readonly light: string;
  readonly dark: string;
  readonly mark: string;
  readonly markDark: string;
}): ResolvedLogo | undefined {
  const base = value.light || value.mark || value.dark || value.markDark;
  if (!base) return undefined;
  return {
    light: base,
    dark: value.dark || base,
    mark: value.mark || base,
    markDark: value.markDark || value.mark || value.dark || base,
  };
}
