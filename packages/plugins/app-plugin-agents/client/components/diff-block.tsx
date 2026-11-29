import type { ReactElement } from 'react';

import { diffLines } from '../lib/diff.js';
import { cn } from 'cn';

/** A line diff of two texts, added lines green and removed ones red; for skill versions and an agent's history. */
export function DiffBlock({
  before,
  after,
  className,
}: {
  readonly before: string;
  readonly after: string;
  readonly className?: string;
}): ReactElement {
  const lines = diffLines(before, after).map((line, at) => ({
    ...line,
    id: `${line.kind}:${at}`,
  }));
  return (
    <pre
      className={cn(
        'max-h-96 overflow-auto rounded-md border font-mono text-xs leading-5',
        className,
      )}
    >
      {lines.map((line) => (
        <div
          key={line.id}
          className={cn(
            'px-2 whitespace-pre-wrap',
            line.kind === 'added' &&
              'bg-[var(--status-success-background,var(--muted))] text-[var(--status-success,var(--foreground))]',
            line.kind === 'removed' &&
              'bg-destructive/10 text-destructive dark:bg-destructive/20',
          )}
        >
          {line.kind === 'added' ? '+ ' : line.kind === 'removed' ? '- ' : '  '}
          {line.text}
        </div>
      ))}
    </pre>
  );
}
