/**
 * Two contents of a skill compared file by file (SKILL.md first), line by line: an older version with the current one,
 * or the current one with what its application ships now.
 */
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement, ReactNode } from 'react';

import {
  formatBytes,
  parseSkillMarkdown,
  type SkillFileEntry,
} from '../../../../shared/skills.js';
import { AgLoadError } from '../../../components/ag-states.js';
import { DiffBlock } from '../../../components/diff-block.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../components/ui/dialog.js';
import { Skeleton } from '../../../components/ui/skeleton.js';

export interface ComparedSkill {
  readonly name: string;
  readonly content: string;
  readonly files: readonly SkillFileEntry[];
}

/** How the comparison marks a file it cannot show as text, and one that is executable. */
interface FileMarks {
  readonly binary: (size: string, hash: string) => string;
  readonly executable: string;
}

/**
 * One file per entry: SKILL.md first, then the files by path. An older version is read under the skill's current name;
 * the name it had is written above it, so that a rename shows.
 */
function documents(
  { name, content, files }: ComparedSkill,
  marks: FileMarks,
): Map<string, string> {
  const result = new Map<string, string>([
    [
      'SKILL.md',
      parseSkillMarkdown(content).frontMatter.name === name
        ? content
        : `name: ${name}\n\n${content}`,
    ],
  ]);
  for (const file of [...files].sort((a, b) => a.path.localeCompare(b.path)))
    result.set(
      file.path,
      `${file.content ?? marks.binary(formatBytes(file.size), file.hash.slice(0, 12))}${file.executable ? `\n${marks.executable}` : ''}`,
    );
  return result;
}

export function SkillCompareDialog({
  open,
  onClose,
  title,
  description,
  before,
  after,
  error,
  onRetry,
  notice,
  footer,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly title: string;
  readonly description: string;
  /** Undefined until read, either of them. */
  readonly before: ComparedSkill | undefined;
  readonly after: ComparedSkill | undefined;
  readonly error: unknown;
  readonly onRetry: () => void;
  /** Above the buttons, in view however long the comparison is. */
  readonly notice?: ReactNode;
  readonly footer?: ReactNode;
}): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const marks: FileMarks = {
    binary: (size, hash) => t('skills.versions.binaryFile', { size, hash }),
    executable: t('skills.versions.executableFile'),
  };
  const old = before ? documents(before, marks) : null;
  const now = after ? documents(after, marks) : null;
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent className='flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-4xl'>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {error ? (
          <AgLoadError
            title={t('skills.versions.compareFailed')}
            error={error}
            onRetry={onRetry}
          />
        ) : !old || !now ? (
          <Skeleton className='h-32 w-full' />
        ) : (
          <div className='-mx-4 min-h-0 flex-1 space-y-4 overflow-y-auto px-4'>
            {[...new Set([...old.keys(), ...now.keys()])].map((path) => {
              const was = old.get(path) ?? '';
              const is = now.get(path) ?? '';
              const changed = was !== is;
              return (
                <section key={path} className='space-y-1'>
                  <h3 className='font-mono text-xs font-semibold'>
                    {path}
                    {changed ? null : (
                      <span className='ml-2 font-sans font-normal text-muted-foreground'>
                        {t('skills.versions.unchanged')}
                      </span>
                    )}
                  </h3>
                  {changed ? (
                    // The dialog scrolls; a second scroll area would hide changes below its fold.
                    <DiffBlock before={was} after={is} className='max-h-none' />
                  ) : null}
                </section>
              );
            })}
          </div>
        )}
        {notice}
        {footer ? <DialogFooter>{footer}</DialogFooter> : null}
      </DialogContent>
    </Dialog>
  );
}
