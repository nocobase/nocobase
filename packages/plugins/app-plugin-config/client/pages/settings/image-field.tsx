/**
 * A logo or icon setting: a picture of the image on a ground that shows it, its address and a button that uploads one.
 * The picture loads the address the way the application shell does, below the mount path, so what it shows is what
 * the sidebar and the browser tab will show.
 */
import { ApiClientError } from '@nocobase/app-client';
import { CircleAlert, ImageIcon, ImageOff, Upload, X } from 'lucide-react';
import { cn } from 'cn';
import {
  useId,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import { Button } from '#components/ui/button';
import { Input } from '#components/ui/input';
import { Spinner } from '#components/ui/spinner';

import {
  APPEARANCE_ASSET_MAX_BYTES,
  appearanceAssetExtension,
} from '../../../shared/assets.js';
import type { Translate } from '../../lib/format.js';
import { imageSrc, imageUrl } from './brand-images.js';
import type { Field } from './fields.js';
import { FieldHeader } from './setting-field.js';

/** What a file picker offers: the extensions the server accepts. */
const ACCEPT = '.png,.jpg,.jpeg,.webp,.svg,.ico';

/** The checkered ground a picture is drawn on, light or dark, so a white or a black image still shows. */
function checkerboard(dark: boolean): string {
  return dark
    ? 'bg-[#18181b] bg-[repeating-conic-gradient(#27272a_0%_25%,transparent_0%_50%)] bg-size-[10px_10px] text-white/60'
    : 'bg-white bg-[repeating-conic-gradient(#f4f4f5_0%_25%,transparent_0%_50%)] bg-size-[10px_10px] text-muted-foreground';
}

export interface Uploads {
  /** Whether the application can store an uploaded image. */
  readonly enabled: boolean;
  /** Stores the image for a setting; undefined when the setting changed meanwhile, which keeps that change. */
  readonly upload: (path: string, file: File) => Promise<string | undefined>;
}

export function ImageField({
  field,
  label,
  placeholder,
  dark = false,
  tag,
  builtin,
  clearLabel,
  uploads,
  t,
}: {
  readonly field: Field;
  readonly label: string;
  readonly placeholder: string;
  /** The image is meant for the dark scheme, and is drawn on a dark ground. */
  readonly dark?: boolean;
  readonly tag?: string;
  /**
   * The picture of the image the setting shows while it names none (left out, or `true` from earlier versions), such
   * as the built-in watermark.
   */
  readonly builtin?: ReactNode;
  /**
   * Where an empty address means no image rather than the default: what the button that empties it is called. An
   * emptied input empties the setting as well.
   */
  readonly clearLabel?: string;
  readonly uploads: Uploads;
  readonly t: Translate;
}): ReactElement | null {
  const id = useId();
  const picker = useRef<HTMLInputElement>(null);
  // The address that failed to load, so the next address is tried afresh.
  const [failed, setFailed] = useState<string>();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string>();
  // A setting the application does not offer has no item, and no control either.
  if (!field.item) return null;
  const value = typeof field.value === 'string' ? field.value : '';
  const url = imageUrl(value);
  const invalid = value.trim() !== '' && !url;
  const src = imageSrc(url);
  const broken = !!src && failed === src;
  const usesBuiltin =
    builtin !== undefined &&
    (field.value === undefined || field.value === null || field.value === true);
  const clearable =
    clearLabel !== undefined && field.editable && (usesBuiltin || value !== '');
  const message = uploadError
    ? uploadError
    : invalid
      ? t('clientPanel.brand.image.invalid')
      : broken
        ? t('clientPanel.brand.image.failed')
        : field.refused
          ? t('settings.valueRefused')
          : undefined;
  const messageId = `${id}-message`;

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(undefined);
    // The server checks again; this answers at once for the usual mistakes.
    if (!appearanceAssetExtension(file.name))
      return setUploadError(t('clientPanel.brand.image.type'));
    if (file.size > APPEARANCE_ASSET_MAX_BYTES)
      return setUploadError(t('clientPanel.brand.image.size'));
    setUploading(true);
    try {
      const url = await uploads.upload(field.path, file);
      if (url !== undefined) field.set(url);
    } catch (error) {
      setUploadError(
        error instanceof ApiClientError && error.reason === 'FILE_TOO_LARGE'
          ? t('clientPanel.brand.image.size')
          : error instanceof ApiClientError && error.reason === 'INVALID_FILE'
            ? t('clientPanel.brand.image.type')
            : t('clientPanel.brand.image.uploadFailed'),
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      data-path={field.path}
      data-image-state={
        invalid
          ? 'invalid'
          : broken
            ? 'failed'
            : src
              ? 'image'
              : usesBuiltin
                ? 'builtin'
                : 'empty'
      }
      className='min-w-0 space-y-1.5'
    >
      <FieldHeader field={field} label={label} htmlFor={id} tag={tag} t={t} />
      <div className='flex items-center gap-2'>
        <span
          data-thumbnail={dark ? 'dark' : 'light'}
          className={cn(
            'flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border p-1',
            invalid || broken
              ? 'border-destructive bg-destructive/10 text-destructive'
              : checkerboard(dark),
          )}
        >
          {invalid || broken ? (
            <CircleAlert aria-hidden className='size-4' />
          ) : src ? (
            <img
              src={src}
              alt=''
              className='max-h-full max-w-full object-contain'
              onError={() => setFailed(src)}
              onLoad={() => setFailed(undefined)}
            />
          ) : usesBuiltin ? (
            builtin
          ) : clearLabel !== undefined ? (
            <ImageOff aria-hidden className='size-4 opacity-60' />
          ) : (
            <ImageIcon aria-hidden className='size-4 opacity-60' />
          )}
        </span>
        <div className='flex min-w-0 flex-1'>
          <div className='relative min-w-0 flex-1'>
            <Input
              id={id}
              value={value}
              placeholder={placeholder}
              disabled={!field.editable}
              aria-invalid={invalid || broken || field.refused || undefined}
              aria-describedby={message ? messageId : undefined}
              onChange={(event) => {
                setUploadError(undefined);
                const next = event.target.value;
                if (clearLabel !== undefined && !next.trim()) field.clear();
                else field.set(next);
              }}
              className={cn('min-w-0 rounded-r-none', clearable && 'pr-8')}
            />
            {clearable && (
              <button
                type='button'
                aria-label={`${clearLabel}: ${label}`}
                title={clearLabel}
                onClick={() => {
                  setUploadError(undefined);
                  field.clear();
                }}
                className='absolute top-1/2 right-1.5 flex size-5 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50'
              >
                <X aria-hidden className='size-3.5' />
              </button>
            )}
          </div>
          <Button
            type='button'
            variant='outline'
            disabled={!field.editable || !uploads.enabled || uploading}
            aria-label={`${t('clientPanel.brand.image.upload')}: ${label}`}
            onClick={() => picker.current?.click()}
            className='-ml-px rounded-l-none'
          >
            {uploading ? <Spinner /> : <Upload aria-hidden />}
            <span className='max-sm:sr-only'>
              {t('clientPanel.brand.image.upload')}
            </span>
          </Button>
          <input
            ref={picker}
            type='file'
            accept={ACCEPT}
            hidden
            data-upload={field.path}
            onChange={(event) => {
              const file = event.target.files?.[0];
              // The same file chosen again after an error is a new choice.
              event.target.value = '';
              void choose(file);
            }}
          />
        </div>
      </div>
      {message && (
        <p
          id={messageId}
          role={uploadError || invalid ? 'alert' : undefined}
          className='text-xs text-destructive'
        >
          {message}
        </p>
      )}
    </div>
  );
}
