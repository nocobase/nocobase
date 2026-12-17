import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from 'lucide-react';
import {
  useEffect,
  useRef,
  type ComponentProps,
  type ComponentType,
  type ReactElement,
  type Ref,
} from 'react';
import type { CustomComponents } from 'react-day-picker';

import { cn } from '../lib/utils.js';
import { Calendar, CalendarDayButton } from './ui/calendar.js';

const CHEVRONS = {
  left: ChevronLeftIcon,
  right: ChevronRightIcon,
  up: ChevronDownIcon,
  down: ChevronDownIcon,
} as const;

const Root: CustomComponents['Root'] = ({ rootRef, ...props }) => (
  <div data-slot='calendar' ref={rootRef} {...props} />
);

const Chevron: CustomComponents['Chevron'] = ({
  className,
  orientation = 'down',
}) => {
  const Icon = CHEVRONS[orientation];
  return <Icon className={cn('size-4', className)} />;
};

type DayButtonProps = ComponentProps<typeof CalendarDayButton>;
// Its remaining props, `ref` included (a plain prop in React 19), reach the underlying Button.
const CalendarDayButtonWithRef = CalendarDayButton as ComponentType<
  DayButtonProps & { readonly ref: Ref<HTMLButtonElement> }
>;

/** The calendar's own day button attaches no ref, so arrow keys would leave the browser's focus behind. */
function FocusedDayButton(props: DayButtonProps): ReactElement {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (props.modifiers.focused) ref.current?.focus();
  }, [props.modifiers.focused]);
  return <CalendarDayButtonWithRef {...props} ref={ref} />;
}

const COMPONENTS: Partial<CustomComponents> = {
  Root,
  Chevron,
  DayButton: FocusedDayButton,
};

/**
 * The `Calendar` of every Mail date field. Left to itself, `Calendar` makes new component functions each time it
 * renders, so whenever the form around it renders again, such as for an autosave, React replaces the whole open
 * calendar: a click in progress is lost, the shown month goes back and focus leaves it. These keep one identity.
 */
export function MailCalendar(
  props: ComponentProps<typeof Calendar>,
): ReactElement {
  return <Calendar {...props} components={COMPONENTS} />;
}
