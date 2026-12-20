import type { ReactElement } from 'react';
import { Navigate, useLocation, useParams } from 'react-router';

/**
 * An address saved before Job titles moved from `…/positions` to `…/job-titles`, such as a bookmark or a shared link to
 * a dialog: the same page or dialog at its current address, with the query and hash kept.
 */
export default function LegacyJobTitlesRedirect(): ReactElement {
  const { pathname, search, hash } = useLocation();
  const { legacyJobTitleId } = useParams();
  const segments = pathname.replace(/\/+$/, '').split('/');
  segments[segments.length - (legacyJobTitleId === undefined ? 1 : 2)] =
    'job-titles';
  return (
    <Navigate replace to={{ pathname: segments.join('/'), search, hash }} />
  );
}
