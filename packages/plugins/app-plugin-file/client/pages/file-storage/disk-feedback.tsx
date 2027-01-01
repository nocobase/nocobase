import { CircleCheck, TriangleAlert } from 'lucide-react';
import type { ReactElement } from 'react';

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '../../components/ui/alert.js';
import { CheckSteps } from './check-steps.js';
import type { CheckResult } from './data.js';
import type { Translate } from './disk-text.js';

/** Why a change was refused, or how a connection test went, with the steps of the check. */
export function DiskFeedback({
  title,
  check,
  t,
  locale,
}: {
  readonly title: string;
  readonly check?: CheckResult;
  readonly t: Translate;
  readonly locale: string;
}): ReactElement {
  const ok = check?.ok === true;
  const Icon = ok ? CircleCheck : TriangleAlert;
  return (
    <Alert
      variant={ok ? 'default' : 'destructive'}
      role={ok ? 'status' : 'alert'}
    >
      <Icon
        aria-hidden='true'
        className={ok ? 'text-(--status-success)!' : undefined}
      />
      <AlertTitle className='wrap-anywhere'>{title}</AlertTitle>
      {check ? (
        <AlertDescription className='pt-2'>
          <CheckSteps
            result={check}
            className='text-foreground'
            t={t}
            locale={locale}
          />
        </AlertDescription>
      ) : null}
    </Alert>
  );
}
