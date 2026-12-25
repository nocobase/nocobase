import {
  ListEmpty,
  ListError,
  type ListPlaceholderDensity,
} from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  CircleAlert,
  Clock,
  Database,
  DatabaseZap,
  FileWarning,
  LockKeyhole,
  LogIn,
  RefreshCw,
  SearchX,
  ShieldAlert,
  Table2,
  TableProperties,
  Unplug,
  type LucideIcon,
} from 'lucide-react';
import type { ReactElement } from 'react';
import { Link } from 'react-router';
import { Loading } from '#components/loading';
import { Button, buttonVariants } from '#components/ui/button';
import { canRetry, type Failure } from './read.js';

const failureIcons: Record<Failure, LucideIcon> = {
  unauthenticated: LogIn,
  forbidden: LockKeyhole,
  connectionNotFound: Unplug,
  tableNotFound: SearchX,
  unresolvable: FileWarning,
  nameConflict: FileWarning,
  tableNameConflict: FileWarning,
  readDenied: ShieldAlert,
  invalidRequest: CircleAlert,
  timeout: Clock,
  unavailable: DatabaseZap,
  failed: CircleAlert,
};

/** A read that failed with nothing to show: why, and the recovery that can help. */
export function FailureNotice({
  failure,
  density = 'inline',
  retrying,
  onRetry,
}: {
  failure: Failure;
  density?: ListPlaceholderDensity;
  retrying?: boolean;
  /** Leave it out when there is nothing to read again. */
  onRetry?: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const Icon = failureIcons[failure];
  return (
    <div className='flex flex-col items-center'>
      <ListError
        // The full height would push the sign-in link below the message far down the page.
        density={failure === 'unauthenticated' ? 'inline' : density}
        icon={<Icon />}
        title={t('databaseExplorer.notice.failed')}
        description={
          failure === 'failed'
            ? undefined
            : t(`databaseExplorer.notice.${failure}`)
        }
        onRetry={canRetry(failure) ? onRetry : undefined}
        retrying={retrying}
      />
      {failure === 'unauthenticated' ? <SignIn /> : null}
    </div>
  );
}

const emptyIcons = {
  noConnections: Database,
  noTables: Table2,
  noFields: TableProperties,
} as const;

/** What a list says while the database has none of what it lists. */
export function EmptyNotice({
  notice,
  density = 'inline',
}: {
  notice: keyof typeof emptyIcons;
  density?: ListPlaceholderDensity;
}): ReactElement {
  const { t } = useTranslation();
  const Icon = emptyIcons[notice];
  return (
    <ListEmpty
      density={density}
      icon={<Icon />}
      title={t(`databaseExplorer.notice.${notice}`)}
      description={t(`databaseExplorer.hint.${notice}`)}
    />
  );
}

export function LoadingLine({
  label,
  identity,
}: {
  label?: string;
  identity?: unknown;
}): ReactElement {
  const { t } = useTranslation();
  return (
    <Loading
      identity={identity}
      label={label ?? t('databaseExplorer.loading')}
      className='min-h-24 px-4 py-4'
    />
  );
}

function SignIn(): ReactElement {
  const { t } = useTranslation();
  return (
    <Link to='/login' className={buttonVariants({ variant: 'outline' })}>
      <LogIn aria-hidden='true' />
      {t('databaseExplorer.signIn')}
    </Link>
  );
}

/** The recovery a failure beside loaded data offers: sign in again, or retry when retrying can help. */
export function Recovery({
  failure,
  onRetry,
}: {
  failure: Failure;
  onRetry: () => void;
}): ReactElement | null {
  const { t } = useTranslation();
  if (failure === 'unauthenticated') return <SignIn />;
  if (!canRetry(failure)) return null;
  return (
    <Button variant='outline' onClick={onRetry}>
      <RefreshCw aria-hidden='true' />
      {t('databaseExplorer.retry')}
    </Button>
  );
}
