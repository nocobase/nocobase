import type { ReactElement } from 'react';

/** Renders `code` spans written in backticks inside a translated sentence; `plain` leaves out their ground. */
export function CodeText({
  text,
  plain = false,
}: {
  readonly text: string;
  readonly plain?: boolean;
}): ReactElement {
  // Keyed by where each part starts in the sentence, which stays the same while the sentence does.
  const parts = text
    .split('`')
    .reduce<{ part: string; code: boolean; start: number }[]>(
      (list, part, position) => {
        const previous = list.at(-1);
        const start = previous ? previous.start + previous.part.length + 1 : 0;
        return [...list, { part, code: position % 2 === 1, start }];
      },
      [],
    );
  return (
    <>
      {parts.map(({ part, code, start }) =>
        code ? (
          <code
            key={start}
            className={`${plain ? 'font-mono' : codeClass} wrap-anywhere`}
          >
            {part}
          </code>
        ) : (
          <span key={start}>{part}</span>
        ),
      )}
    </>
  );
}

const codeClass = 'rounded bg-muted px-1 py-px font-mono text-xs';
