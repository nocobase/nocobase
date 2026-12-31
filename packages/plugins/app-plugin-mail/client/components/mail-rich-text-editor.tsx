import {
  Bold,
  Check,
  Eraser,
  FileText,
  ImagePlus,
  Upload,
  Italic,
  Link2,
  List,
  ListOrdered,
  PenLine,
  Redo2,
  Underline,
  Undo2,
  Unlink,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';

import {
  editorImageHtml,
  serializeEditorImages,
} from '../lib/mail-editor-images.js';
import { htmlToPlainText, sanitizeMailHtml } from '../lib/mail-template.js';
import { parseInertHtml } from '../lib/mail-html-safety.js';
import { setMailEditorHeading } from '../lib/mail-editor-headings.js';
import { MailImageResizer } from './mail-image-resizer.js';
import { cn } from '../lib/utils.js';
import { Button } from './ui/button.js';
import { Input } from './ui/input.js';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover.js';
import { MailSelect } from './mail-select.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu.js';

export interface MailRichTextValue {
  readonly html: string;
  readonly text: string;
}

export interface MailRichTextEditorLabels {
  readonly toolbar: string;
  readonly bold: string;
  readonly italic: string;
  readonly underline: string;
  readonly bulletList: string;
  readonly numberedList: string;
  readonly undo: string;
  readonly redo: string;
  readonly clearFormatting: string;
  readonly fontSize?: string;
  readonly heading?: string;
  readonly link?: string;
  readonly image?: string;
  readonly uploadImage?: string;
  readonly resizeImage?: string;
  readonly deleteImage?: string;
  readonly normal?: string;
  readonly heading1?: string;
  readonly heading2?: string;
  readonly heading3?: string;
  readonly heading4?: string;
  readonly heading5?: string;
  readonly heading6?: string;
  readonly fontSizeSmall?: string;
  readonly fontSizeNormal?: string;
  readonly fontSizeLarge?: string;
  /** The address fields of the link and image popovers, their confirm button and the link's removal. */
  readonly linkAddress?: string;
  readonly imageAddress?: string;
  readonly insert?: string;
  readonly removeLink?: string;
  readonly invalidAddress?: string;
}

export interface MailRichTextEditorInsertOption {
  readonly id: string;
  readonly label: string;
}

export interface MailRichTextEditorInsertMenu {
  readonly label: string;
  readonly options: readonly MailRichTextEditorInsertOption[];
  readonly emptyLabel?: string;
  readonly onSelect: (id: string) => void;
  readonly selectedId?: string;
}

export interface MailRichTextEditorInsertActions {
  readonly signature?: MailRichTextEditorInsertMenu;
  readonly template?: MailRichTextEditorInsertMenu;
}

export interface MailRichTextEditorProps {
  readonly imageSources?: Readonly<Record<string, string>>;
  /**
   * Uploads a local image and answers where the editor shows it. A `cid` marks an image sent as an attachment, such
   * as the composer's; without one the image stays in the body at `src`, such as a signature's or a template's.
   */
  readonly onUploadImage?: (
    file: File,
  ) => Promise<{ readonly cid?: string; readonly src: string }>;
  readonly ariaLabel: string;
  /** The id of a visible label naming the editor, which takes the place of `ariaLabel`. */
  readonly labelledBy?: string;
  readonly disabled?: boolean;
  readonly insertActions?: MailRichTextEditorInsertActions;
  readonly labels: MailRichTextEditorLabels;
  readonly onChange: (value: MailRichTextValue) => void;
  readonly placeholder?: string;
  readonly value: string;
}

const COMMANDS = [
  ['bold', Bold, 'bold'],
  ['italic', Italic, 'italic'],
  ['underline', Underline, 'underline'],
  ['insertUnorderedList', List, 'bulletList'],
  ['insertOrderedList', ListOrdered, 'numberedList'],
  ['undo', Undo2, 'undo'],
  ['redo', Redo2, 'redo'],
  ['removeFormat', Eraser, 'clearFormatting'],
] as const;

/** A list in the editor's toolbar: as high and as plain as its buttons. */
const TOOLBAR_SELECT =
  'w-auto border-0 bg-transparent px-2 hover:bg-muted dark:bg-transparent';

const FONT_SIZES = [10, 12, 14, 16, 18, 24, 32, 48] as const;

/** The commands whose state follows the selection, shown as pressed toolbar buttons. */
const STATEFUL_COMMANDS: ReadonlySet<string> = new Set([
  'bold',
  'italic',
  'underline',
  'insertUnorderedList',
  'insertOrderedList',
]);

const SAFE_LINK = /^(?:https?:\/\/|mailto:|tel:)\S+$/iu;
const SAFE_IMAGE = /^https?:\/\/\S+$/iu;

export function MailRichTextEditor({
  ariaLabel,
  labelledBy,
  imageSources,
  onUploadImage,
  disabled = false,
  insertActions,
  labels,
  onChange,
  placeholder,
  value,
}: MailRichTextEditorProps): ReactElement {
  const editorRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const selectionRef = useRef<Range | undefined>(undefined);
  const pendingFontSizeRef = useRef('14');
  const [heading, setHeading] = useState('p');
  const [fontSize, setFontSize] = useState('14');
  // What the selection is in: the formatting commands in effect and the link it is inside, if any.
  const [active, setActive] = useState<ReadonlySet<string>>(() => new Set());
  const [activeLink, setActiveLink] = useState<HTMLAnchorElement>();
  // The selection in the editor when a toolbar list opens, put back before what is chosen there applies to it.
  const rememberSelection = (): void => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (!editor || !selection?.rangeCount) return;
    const range = selection.getRangeAt(0);
    if (editor.contains(range.commonAncestorContainer))
      selectionRef.current = range.cloneRange();
  };
  const restoreSelection = (): void => {
    const editor = editorRef.current;
    const range = selectionRef.current;
    if (!editor || !range || !editor.contains(range.commonAncestorContainer))
      return;
    editor.focus();
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  };

  useEffect(() => {
    const syncHeading = (): void => {
      const editor = editorRef.current;
      const selection = window.getSelection();
      const node = selection?.focusNode;
      if (!editor || !node || !editor.contains(node)) return;
      const element = node instanceof Element ? node : node.parentElement;
      const block = element?.closest('h1,h2,h3,h4,h5,h6,p,div,li');
      setHeading(
        block && block !== editor && /^H[1-6]$/u.test(block.tagName)
          ? block.tagName.toLowerCase()
          : 'p',
      );
      syncActive();
    };
    document.addEventListener('selectionchange', syncHeading);
    return () => document.removeEventListener('selectionchange', syncHeading);
  }, []);

  function syncActive(): void {
    const editor = editorRef.current;
    const node = window.getSelection()?.focusNode;
    if (!editor || !node || !editor.contains(node)) return;
    const next = new Set<string>();
    for (const command of STATEFUL_COMMANDS) {
      try {
        if (document.queryCommandState?.(command)) next.add(command);
      } catch {
        // A browser without the command reports it as not in effect.
      }
    }
    const element = node instanceof Element ? node : node.parentElement;
    const link = element?.closest('a');
    setActiveLink(link && editor.contains(link) ? link : undefined);
    setActive((current) =>
      current.size === next.size && [...next].every((item) => current.has(item))
        ? current
        : next,
    );
  }

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const sanitized = editorImageHtml(value, imageSources ?? {});
    if (editor.innerHTML === sanitized) return;
    // Compared as nodes, not as markup: a resized image lists its attributes in another order than the value parses to,
    // and replacing the whole content for that would lose the selection, IME state and the image being resized.
    const next = parseInertHtml(sanitized).body;
    if (sameChildren(editor, next)) return;
    // Autosave can replace upload previews with draft attachment URLs. Update
    // only those attributes, preserving text nodes, selection and IME state.
    const candidate = editor.cloneNode(true) as HTMLElement;
    const images = [...next.querySelectorAll('img')];
    const updateSources = (container: HTMLElement): void => {
      container.querySelectorAll('img').forEach((image, index) => {
        const source = images[index]?.getAttribute('src');
        if (source === null || source === undefined)
          image.removeAttribute('src');
        else if (image.getAttribute('src') !== source)
          image.setAttribute('src', source);
      });
    };
    updateSources(candidate);
    if (sameChildren(candidate, next)) {
      updateSources(editor);
      return;
    }
    editor.innerHTML = sanitized;
  }, [value, imageSources]);

  const emitValue = (): void => {
    const editor = editorRef.current;
    if (!editor) return;
    // A collapsed selection applies the command to characters typed afterwards.
    for (const font of editor.querySelectorAll<HTMLElement>('font[size="7"]')) {
      font.style.fontSize = `${pendingFontSizeRef.current}px`;
      font.removeAttribute('size');
    }
    const html = serializeEditorImages(editor);
    onChange({ html, text: htmlToPlainText(html) });
  };

  const runCommand = (command: string, value?: string): void => {
    editorRef.current?.focus();
    document.execCommand?.(command, false, value);
    emitValue();
    syncActive();
  };

  const insertSoftBreak = (): void => {
    editorRef.current?.focus();
    document.execCommand?.('insertHTML', false, '<br>');
    emitValue();
  };

  const applyFontSize = (size: string): void => {
    const editor = editorRef.current;
    if (!editor) return;
    pendingFontSizeRef.current = size;
    editor.focus();
    // Reserve the largest legacy size as a marker without changing existing text.
    for (const font of editor.querySelectorAll<HTMLElement>('font[size="7"]')) {
      if (!font.style.fontSize) font.style.fontSize = '48px';
      font.removeAttribute('size');
    }
    document.execCommand?.('styleWithCSS', false, 'false');
    document.execCommand?.('fontSize', false, '7');
    emitValue();
  };

  // A link over the selected text, or the address itself where nothing is selected.
  const insertLink = (url: string): void => {
    restoreSelection();
    const selection = window.getSelection();
    if (activeLink) {
      activeLink.setAttribute('href', url);
      emitValue();
    } else if (!selection?.rangeCount || selection.getRangeAt(0).collapsed) {
      const link = document.createElement('a');
      link.href = url;
      link.textContent = url;
      runCommand('insertHTML', link.outerHTML);
    } else runCommand('createLink', url);
  };

  const removeLink = (): void => {
    const link = activeLink;
    if (!link) return;
    link.replaceWith(...link.childNodes);
    setActiveLink(undefined);
    emitValue();
  };

  const insertImage = (url: string): void => {
    restoreSelection();
    runCommand('insertImage', url);
  };

  const uploadImage = async (file: File): Promise<void> => {
    if (!onUploadImage) return;
    try {
      const image = await onUploadImage(file);
      const editor = editorRef.current;
      if (!editor) return;
      editor.focus();
      const selection = window.getSelection();
      const range = selectionRef.current;
      if (range && editor.contains(range.commonAncestorContainer)) {
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
      const node = document.createElement('img');
      node.src = image.src;
      node.alt = file.name;
      if (image.cid) node.setAttribute('data-mail-cid', image.cid);
      const insertion = selection?.rangeCount
        ? selection.getRangeAt(0)
        : undefined;
      if (insertion && editor.contains(insertion.commonAncestorContainer)) {
        insertion.deleteContents();
        insertion.insertNode(node);
        insertion.setStartAfter(node);
        insertion.collapse(true);
      } else editor.append(node);
      emitValue();
    } catch {
      // The editor's owner tells the person why an upload failed.
    } finally {
      if (imageInputRef.current) imageInputRef.current.value = '';
    }
  };

  return (
    <div
      className='overflow-hidden rounded-lg border border-input dark:bg-input/30'
      data-slot='rich-text-editor'
    >
      <div
        aria-label={labels.toolbar}
        className='flex flex-wrap items-center gap-1 border-b bg-muted/20 p-1'
        role='toolbar'
      >
        {/* While a list is open the editor keeps the selection it applies to, as the buttons below do. */}
        <MailSelect
          aria-label={labels.heading ?? 'Heading level'}
          className={TOOLBAR_SELECT}
          value={heading}
          disabled={disabled}
          onOpenChange={(open) => {
            if (open) rememberSelection();
          }}
          onValueChange={(next) => {
            if (!editorRef.current) return;
            restoreSelection();
            setMailEditorHeading(editorRef.current, next);
            setHeading(next);
            emitValue();
          }}
          options={[
            { value: 'p', label: labels.normal ?? 'Normal' },
            { value: 'h1', label: labels.heading1 ?? 'Heading 1' },
            { value: 'h2', label: labels.heading2 ?? 'Heading 2' },
            { value: 'h3', label: labels.heading3 ?? 'Heading 3' },
            { value: 'h4', label: labels.heading4 ?? 'Heading 4' },
            { value: 'h5', label: labels.heading5 ?? 'Heading 5' },
            { value: 'h6', label: labels.heading6 ?? 'Heading 6' },
          ]}
          title={labels.heading ?? 'Heading level'}
        />
        <MailSelect
          aria-label={labels.fontSize ?? 'Font size'}
          className={TOOLBAR_SELECT}
          value={fontSize}
          disabled={disabled}
          onOpenChange={(open) => {
            if (open) rememberSelection();
          }}
          onValueChange={(next) => {
            restoreSelection();
            setFontSize(next);
            applyFontSize(next);
          }}
          options={FONT_SIZES.map((size) => ({
            value: String(size),
            label: String(size),
          }))}
          title={labels.fontSize ?? 'Font size'}
        />
        {COMMANDS.map(([command, Icon, label]) => (
          <Button
            aria-label={labels[label]}
            aria-pressed={
              STATEFUL_COMMANDS.has(command) ? active.has(command) : undefined
            }
            className={cn(
              active.has(command) && 'bg-accent text-accent-foreground',
            )}
            disabled={disabled}
            key={command}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => runCommand(command)}
            size='icon'
            title={labels[label]}
            type='button'
            variant='ghost'
          >
            <Icon aria-hidden='true' />
          </Button>
        ))}
        <MailEditorAddressPopover
          active={activeLink !== undefined}
          addressLabel={labels.linkAddress ?? 'Link address'}
          cancelRemoveLabel={labels.removeLink ?? 'Remove link'}
          disabled={disabled}
          icon={<Link2 aria-hidden='true' />}
          initialValue={activeLink?.getAttribute('href') ?? 'https://'}
          insertLabel={labels.insert ?? 'Insert'}
          invalidLabel={
            labels.invalidAddress ?? 'Enter an address starting with https://.'
          }
          isValid={(url) => SAFE_LINK.test(url)}
          label={labels.link ?? 'Insert link'}
          onOpen={rememberSelection}
          onRemove={activeLink ? removeLink : undefined}
          onSubmit={insertLink}
        />
        <MailEditorAddressPopover
          addressLabel={labels.imageAddress ?? 'Image address'}
          disabled={disabled}
          icon={<ImagePlus aria-hidden='true' />}
          initialValue='https://'
          insertLabel={labels.insert ?? 'Insert'}
          invalidLabel={
            labels.invalidAddress ?? 'Enter an address starting with https://.'
          }
          isValid={(url) => SAFE_IMAGE.test(url)}
          label={labels.image ?? 'Insert image'}
          onOpen={rememberSelection}
          onSubmit={insertImage}
        />
        {onUploadImage ? (
          <>
            <input
              ref={imageInputRef}
              type='file'
              accept='image/png,image/jpeg,image/gif,image/webp'
              className='sr-only'
              aria-label={labels.uploadImage ?? 'Upload image'}
              disabled={disabled}
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void uploadImage(file);
              }}
            />
            <Button
              aria-label={labels.uploadImage ?? 'Upload image'}
              title={labels.uploadImage ?? 'Upload image'}
              type='button'
              variant='ghost'
              size='icon'
              disabled={disabled}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                const selection = window.getSelection();
                selectionRef.current = selection?.rangeCount
                  ? selection.getRangeAt(0).cloneRange()
                  : undefined;
                imageInputRef.current?.click();
              }}
            >
              <Upload aria-hidden='true' />
            </Button>
          </>
        ) : null}
        {insertActions?.signature ? (
          <MailRichTextInsertMenu
            icon={<PenLine aria-hidden='true' />}
            menu={insertActions.signature}
            disabled={disabled}
          />
        ) : null}
        {insertActions?.template ? (
          <MailRichTextInsertMenu
            icon={<FileText aria-hidden='true' />}
            menu={insertActions.template}
            disabled={disabled}
          />
        ) : null}
      </div>
      <div className='relative'>
        <div
          aria-label={labelledBy ? undefined : ariaLabel}
          aria-labelledby={labelledBy}
          aria-multiline='true'
          className='min-h-48 px-3 py-2 text-[14px] leading-6 outline-none empty:before:pointer-events-none empty:before:text-muted-foreground empty:before:content-[attr(data-placeholder)] [&>div]:my-0 [&>div+div]:mt-2 [&>p]:my-0 [&>p+p]:mt-2 [&_a]:text-primary [&_a]:underline [&_img]:h-auto [&_img]:max-w-full [&>:first-child]:mt-0 [&>:last-child]:mb-0 [&_h1]:my-2 [&_h1]:text-3xl [&_h1]:font-bold [&_h2]:my-2 [&_h2]:text-2xl [&_h2]:font-bold [&_h3]:my-2 [&_h3]:text-xl [&_h3]:font-bold [&_h4]:my-2 [&_h4]:text-lg [&_h4]:font-bold [&_h5]:my-2 [&_h5]:text-base [&_h5]:font-bold [&_h6]:my-2 [&_h6]:text-sm [&_h6]:font-bold'
          contentEditable={!disabled}
          data-placeholder={placeholder}
          onInput={disabled ? undefined : emitValue}
          onKeyDown={
            disabled
              ? undefined
              : (event) => {
                  if (event.key !== 'Enter' || !event.shiftKey) return;
                  event.preventDefault();
                  insertSoftBreak();
                }
          }
          onPaste={(event) => {
            if (disabled) return;
            event.preventDefault();
            const html = sanitizeMailHtml(
              event.clipboardData.getData('text/html'),
            );
            if (html) document.execCommand?.('insertHTML', false, html);
            else
              document.execCommand?.(
                'insertText',
                false,
                event.clipboardData.getData('text/plain'),
              );
            emitValue();
          }}
          ref={editorRef}
          role='textbox'
          suppressContentEditableWarning
        />
        <MailImageResizer
          editorRef={editorRef}
          disabled={disabled}
          label={labels.resizeImage ?? 'Resize image'}
          deleteLabel={labels.deleteImage ?? 'Delete image'}
          onCommit={emitValue}
        />
      </div>
    </div>
  );
}

/** Whether two elements hold equal content, whatever order each element lists its attributes in. */
function sameChildren(first: Element, second: Element): boolean {
  const left = first.childNodes;
  const right = second.childNodes;
  if (left.length !== right.length) return false;
  for (let index = 0; index < left.length; index += 1)
    if (!left[index].isEqualNode(right[index])) return false;
  return true;
}

/**
 * A toolbar button opening a small form for an address, such as a link's or an image's: it opens with `initialValue`,
 * accepts what `isValid` admits, and inserts on Enter or with its button. The editor's selection is remembered as it
 * opens and put back before inserting.
 */
function MailEditorAddressPopover({
  active = false,
  addressLabel,
  cancelRemoveLabel,
  disabled,
  icon,
  initialValue,
  insertLabel,
  invalidLabel,
  isValid,
  label,
  onOpen,
  onRemove,
  onSubmit,
}: {
  readonly active?: boolean;
  readonly addressLabel: string;
  readonly cancelRemoveLabel?: string;
  readonly disabled: boolean;
  readonly icon: ReactNode;
  readonly initialValue: string;
  readonly insertLabel: string;
  readonly invalidLabel: string;
  readonly isValid: (value: string) => boolean;
  readonly label: string;
  readonly onOpen: () => void;
  readonly onRemove?: () => void;
  readonly onSubmit: (value: string) => void;
}): ReactElement {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(initialValue);
  const [invalid, setInvalid] = useState(false);
  const inputId = useId();
  const errorId = useId();
  return (
    <Popover
      onOpenChange={(next) => {
        if (next) {
          onOpen();
          setValue(initialValue);
          setInvalid(false);
        }
        setOpen(next);
      }}
      open={open}
    >
      <PopoverTrigger
        aria-label={label}
        aria-pressed={active || undefined}
        className={cn(active && 'bg-accent text-accent-foreground')}
        disabled={disabled}
        onMouseDown={(event) => event.preventDefault()}
        render={<Button size='icon' type='button' variant='ghost' />}
        title={label}
      >
        {icon}
      </PopoverTrigger>
      <PopoverContent align='start' className='w-80'>
        <form
          className='grid gap-2'
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            const url = value.trim();
            if (!isValid(url)) {
              setInvalid(true);
              return;
            }
            setOpen(false);
            onSubmit(url);
          }}
        >
          <label className='text-sm font-medium' htmlFor={inputId}>
            {addressLabel}
          </label>
          <Input
            aria-describedby={invalid ? errorId : undefined}
            aria-invalid={invalid || undefined}
            autoFocus
            id={inputId}
            inputMode='url'
            onChange={(event) => {
              setValue(event.target.value);
              setInvalid(false);
            }}
            value={value}
          />
          {invalid ? (
            <p className='text-xs text-destructive' id={errorId} role='alert'>
              {invalidLabel}
            </p>
          ) : null}
          <div className='flex items-center justify-end gap-2'>
            {onRemove ? (
              <Button
                className='mr-auto'
                onClick={() => {
                  setOpen(false);
                  onRemove();
                }}
                size='sm'
                type='button'
                variant='ghost'
              >
                <Unlink aria-hidden='true' />
                {cancelRemoveLabel}
              </Button>
            ) : null}
            <Button size='sm' type='submit'>
              {insertLabel}
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}

function MailRichTextInsertMenu({
  disabled = false,
  icon,
  menu,
}: {
  readonly disabled?: boolean;
  readonly icon: ReactElement;
  readonly menu: MailRichTextEditorInsertMenu;
}): ReactElement {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        onMouseDown={(event) => event.preventDefault()}
        disabled={disabled}
        render={
          <Button
            aria-label={menu.label}
            disabled={disabled}
            size='icon'
            title={menu.label}
            type='button'
            variant='ghost'
          />
        }
      >
        {icon}
      </DropdownMenuTrigger>
      <DropdownMenuContent align='start' className='w-auto min-w-40 max-w-72'>
        {menu.options.length === 0 ? (
          <DropdownMenuItem disabled>
            {menu.emptyLabel ?? menu.label}
          </DropdownMenuItem>
        ) : (
          menu.options.map((option) => (
            <DropdownMenuItem
              key={option.id}
              onClick={() => menu.onSelect(option.id)}
            >
              <span className='min-w-0 flex-1 truncate'>{option.label}</span>
              {menu.selectedId === option.id ? (
                <Check aria-hidden='true' className='text-primary' />
              ) : null}
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
