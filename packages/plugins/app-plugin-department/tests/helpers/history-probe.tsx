import { useLayoutEffect } from 'react';
import { useLocation, useNavigate, type NavigateFunction } from 'react-router';

/** Reports the navigation and the address of the page it is rendered beside. */
export function HistoryProbe({
  onChange,
}: {
  readonly onChange: (navigate: NavigateFunction, path: string) => void;
}): null {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  useLayoutEffect(() => onChange(navigate, pathname + search));
  return null;
}
