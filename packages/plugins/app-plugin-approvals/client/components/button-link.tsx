import { cn } from 'cn';
import type { ComponentProps, ReactElement } from 'react';
import { Link } from 'react-router';

import { buttonVariants } from '#components/ui/button';

type ButtonVariantProps = NonNullable<Parameters<typeof buttonVariants>[0]>;

/** A router link that looks like a button. */
export function ButtonLink({
  className,
  size,
  variant,
  ...props
}: ComponentProps<typeof Link> & ButtonVariantProps): ReactElement {
  return (
    <Link
      data-slot='button'
      className={cn(buttonVariants({ size, variant }), className)}
      {...props}
    />
  );
}
