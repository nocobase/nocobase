import type { ReactElement, ReactNode } from 'react';
import { Link } from 'react-router';

export type IntegrationActionLinkProps =
  | {
      /** A path within the application, such as `/me/mail`, opened by the router without reloading the page. */
      readonly to: string;
      readonly href?: never;
      readonly children: ReactNode;
    }
  | {
      /** An address outside the application, opened in a new window without access back to this one. */
      readonly href: string;
      readonly to?: never;
      readonly children: ReactNode;
    };

/**
 * A text link for an action at the foot of an integration's card, styled as the page's own: a route within the
 * application (`to`), which leaving with unsaved input asks about first, or an address outside it (`href`).
 */
export function IntegrationActionLink(
  props: IntegrationActionLinkProps,
): ReactElement {
  // A link, not a button: it goes somewhere. Sized as the buttons beside it.
  const className =
    'inline-flex h-8 items-center rounded-lg px-2.5 text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50';
  return props.to !== undefined ? (
    <Link to={props.to} className={className}>
      {props.children}
    </Link>
  ) : (
    <a
      href={props.href}
      target='_blank'
      rel='noopener noreferrer'
      className={className}
    >
      {props.children}
    </a>
  );
}
