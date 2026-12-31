/** The controls of a directory connection, which the settings of an authenticator and of a sync source have in common. */
import { PlusIcon, XIcon } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import {
  isWrongServer,
  MAX_SERVERS,
  serversOf,
  textOf,
  valueAt,
  type Values,
} from '../lib/directory-values.js';
import { Messages } from './field-layout.js';
import { PasswordInput } from './password-input.js';
import { Button } from './ui/button.js';
import { Input } from './ui/input.js';
import { Label } from './ui/label.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select.js';
import { Textarea } from './ui/textarea.js';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip.js';

interface ControlProps {
  readonly id: string;
  readonly disabled: boolean;
  readonly 'aria-required'?: true;
  readonly 'aria-invalid'?: true;
  readonly 'aria-describedby'?: string;
}

interface FieldOptions {
  readonly hint?: string;
  readonly problem?: string;
  readonly mandatory?: boolean;
}

export interface DirectoryFields {
  /** A label, a control and its messages. */
  readonly field: (
    path: string,
    control: (props: ControlProps) => ReactNode,
    options?: FieldOptions,
  ) => ReactElement;
  readonly text: (
    path: string,
    options?: FieldOptions & { readonly placeholder?: string },
  ) => ReactElement;
  readonly choice: (
    path: string,
    current: string,
    onChoose: (next: string) => void,
    options?: FieldOptions,
  ) => ReactElement;
  readonly servers: (problem: string | undefined) => ReactElement;
  /** `saved`: a password is saved, and stays when none is entered. */
  readonly password: (saved: boolean, options?: FieldOptions) => ReactElement;
  readonly certificate: (problem?: string) => ReactElement;
}

/** Draws the controls of one form. */
export function directoryFields({
  id,
  value,
  set,
  labels,
  hintOf,
  isDisabled,
  readOnly = false,
  t,
}: {
  /** Prefix of the element ids. */
  readonly id: string;
  readonly value: Values;
  readonly set: (path: string, next: unknown) => void;
  /** The names and choices of the settings, from the server. */
  readonly labels: ReadonlyMap<
    string,
    {
      readonly label: string;
      readonly options?: readonly {
        readonly value: string;
        readonly label: string;
      }[];
    }
  >;
  readonly hintOf: (path: string, hint?: string) => string | undefined;
  readonly isDisabled: (path: string) => boolean;
  readonly readOnly?: boolean;
  readonly t: (key: string, values?: Record<string, unknown>) => string;
}): DirectoryFields {
  const labelOf = (path: string): string => labels.get(path)?.label ?? path;
  const field = (
    path: string,
    control: (props: ControlProps) => ReactNode,
    {
      hint,
      problem,
      mandatory = false,
    }: {
      readonly hint?: string;
      readonly problem?: string;
      readonly mandatory?: boolean;
    } = {},
  ): ReactElement => {
    const controlId = `${id}-${path}`;
    const shownHint = hintOf(path, hint);
    return (
      <div className='grid content-start gap-1.5'>
        <Label htmlFor={controlId} required={mandatory && !readOnly}>
          {labelOf(path)}
        </Label>
        {control({
          id: controlId,
          disabled: isDisabled(path),
          'aria-required': mandatory || undefined,
          'aria-invalid': problem ? true : undefined,
          'aria-describedby':
            [
              problem ? `${controlId}-problem` : '',
              shownHint ? `${controlId}-hint` : '',
            ]
              .filter(Boolean)
              .join(' ') || undefined,
        })}
        <Messages id={controlId} hint={shownHint} problem={problem} />
      </div>
    );
  };
  const text = (
    path: string,
    options: Parameters<typeof field>[2] & {
      readonly placeholder?: string;
    } = {},
  ): ReactElement =>
    field(
      path,
      (props) => (
        <Input
          {...props}
          autoComplete='off'
          autoCapitalize='none'
          spellCheck={false}
          placeholder={options.placeholder}
          value={textOf(valueAt(value, path))}
          onChange={(event) => set(path, event.target.value)}
        />
      ),
      options,
    );
  const choice = (
    path: string,
    current: string,
    onChoose: (next: string) => void,
    options?: Parameters<typeof field>[2],
  ): ReactElement => {
    const items = [...(labels.get(path)?.options ?? [])];
    return field(
      path,
      (props) => (
        <Select
          items={items}
          value={items.some((item) => item.value === current) ? current : null}
          disabled={props.disabled}
          onValueChange={(next) => {
            if (typeof next === 'string') onChoose(next);
          }}
        >
          <SelectTrigger {...props} className='w-full font-normal'>
            <SelectValue placeholder={t('authenticator.choose')} />
          </SelectTrigger>
          <SelectContent align='start' alignItemWithTrigger={false}>
            {items.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ),
      options,
    );
  };
  const servers = serversOf(value);
  const setServer = (index: number, server: string | undefined): void =>
    set(
      'url',
      server === undefined
        ? servers.filter((_, position) => position !== index)
        : servers.map((item, position) => (position === index ? server : item)),
    );
  return {
    field,
    text,
    choice,
    servers: (problem) => (
      <div className='grid min-w-0 gap-1.5'>
        <Label htmlFor={`${id}-url`} required={!readOnly}>
          {labelOf('url')}
        </Label>
        <div className='grid gap-2'>
          {servers.map((server, index) => (
            // A server is only a text: its place in the list is all that tells it from another one.
            // eslint-disable-next-line react/no-array-index-key
            <div key={index} className='flex items-center gap-2'>
              <Input
                id={index === 0 ? `${id}-url` : undefined}
                aria-label={t('authenticator.server', { index: index + 1 })}
                aria-required={index === 0 || undefined}
                // The first one stands for all of them when only the server knows which one is wrong.
                aria-invalid={
                  (problem &&
                    (servers.some(isWrongServer)
                      ? isWrongServer(server)
                      : index === 0)) ||
                  undefined
                }
                aria-describedby={`${id}-url-problem ${id}-url-hint`}
                autoComplete='off'
                autoCapitalize='none'
                spellCheck={false}
                inputMode='url'
                placeholder='ldaps://dc1.example.com'
                disabled={isDisabled('url')}
                value={server}
                onChange={(event) => setServer(index, event.target.value)}
              />
              {servers.length > 1 && !readOnly ? (
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        type='button'
                        variant='ghost'
                        size='icon'
                        disabled={isDisabled('url')}
                        aria-label={t('authenticator.removeServer', {
                          index: index + 1,
                        })}
                        onClick={() => setServer(index, undefined)}
                      />
                    }
                  >
                    <XIcon aria-hidden />
                  </TooltipTrigger>
                  <TooltipContent>
                    {t('authenticator.removeServer', { index: index + 1 })}
                  </TooltipContent>
                </Tooltip>
              ) : null}
            </div>
          ))}
        </div>
        <Messages
          id={`${id}-url`}
          hint={hintOf('url', t('authenticator.serversHint'))}
          problem={problem}
        />
        {readOnly ? null : (
          <Button
            type='button'
            variant='outline'
            size='sm'
            className='mt-1 w-fit'
            disabled={isDisabled('url') || servers.length >= MAX_SERVERS}
            onClick={() => set('url', [...servers, ''])}
          >
            <PlusIcon aria-hidden />
            {t('authenticator.addServer')}
          </Button>
        )}
      </div>
    ),
    password: (saved, options) =>
      field(
        'bindPassword',
        (props) => (
          <PasswordInput
            {...props}
            autoComplete='new-password'
            placeholder={saved ? t('authenticator.keepPassword') : undefined}
            value={textOf(value.bindPassword)}
            onChange={(event) => set('bindPassword', event.target.value)}
          />
        ),
        options,
      ),
    certificate: (problem) =>
      field(
        'tls.ca',
        (props) => (
          <Textarea
            {...props}
            rows={3}
            className='max-h-48 font-mono'
            autoComplete='off'
            autoCapitalize='none'
            spellCheck={false}
            placeholder='-----BEGIN CERTIFICATE-----'
            value={textOf(valueAt(value, 'tls.ca'))}
            onChange={(event) => set('tls.ca', event.target.value)}
          />
        ),
        { hint: t('authenticator.caHint'), problem },
      ),
  };
}
