import { useLayoutEffect } from 'react';
import {
  useLocation,
  useNavigate,
  useNavigationType,
  type NavigateFunction,
  type NavigationType,
} from 'react-router';

/** Reports the navigation, the address and how it was reached, for the page it is rendered beside. */
export function HistoryProbe({
  onChange,
}: {
  readonly onChange: (
    navigate: NavigateFunction,
    path: string,
    type: NavigationType,
  ) => void;
}): null {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const type = useNavigationType();
  useLayoutEffect(() => onChange(navigate, pathname + search, type));
  return null;
}
