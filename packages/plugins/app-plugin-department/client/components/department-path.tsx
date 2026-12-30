import { Fragment, type ReactElement } from 'react';

/** A department path that can wrap after each "/", so a deep one stays readable in a narrow place. */
export function DepartmentPath({
  path,
}: {
  readonly path: string;
}): ReactElement {
  return (
    <span className='wrap-anywhere'>
      {path.split('/').map((name, position, names) => (
        <Fragment key={names.slice(0, position + 1).join('/')}>
          {position > 0 ? (
            <>
              /<wbr />
            </>
          ) : null}
          {name}
        </Fragment>
      ))}
    </span>
  );
}
