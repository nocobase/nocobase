import {
  addMinutes,
  endOfDay,
  format,
  isSameDay,
  startOfMinute,
} from 'date-fns';

/** A send time as its two fields hold it, in the browser's time zone; either part may still be missing. */
export interface MailScheduleParts {
  /** `yyyy-MM-dd`, or empty. */
  readonly date: string;
  /** `HH:mm`, or empty. */
  readonly time: string;
}

const DEFAULT_TIME = '09:00';

/** Splits a composer's `scheduledAt`, a local `yyyy-MM-ddTHH:mm` or any other date-time string, into local parts. */
export function splitSchedule(value: string): MailScheduleParts {
  const date = value ? new Date(value) : undefined;
  return date && !Number.isNaN(date.getTime())
    ? { date: format(date, 'yyyy-MM-dd'), time: format(date, 'HH:mm') }
    : { date: '', time: '' };
}

/** The local `yyyy-MM-ddTHH:mm` of a complete date and time, or an empty string while either is missing. */
export function joinSchedule({ date, time }: MailScheduleParts): string {
  return date && time ? `${date}T${time.slice(0, 5)}` : '';
}

/** Whether a send time is no longer ahead, or is no time at all, either of which the server refuses. */
export function isPastSchedule(value: string, now: Date = new Date()): boolean {
  if (!value) return false;
  const time = new Date(value).getTime();
  return Number.isNaN(time) || time <= now.getTime();
}

/** Whether a day has no minute left to schedule on, its last one, 23:59, included. */
export function isPastDay(day: Date, now: Date = new Date()): boolean {
  return startOfMinute(endOfDay(day)).getTime() <= now.getTime();
}

/** The time offered with a newly chosen day: 09:00, or on the current day the next half hour. */
export function defaultScheduleTime(day: Date, now: Date = new Date()): string {
  if (!isSameDay(day, now)) return DEFAULT_TIME;
  const next = addMinutes(startOfMinute(now), 30 - (now.getMinutes() % 30));
  return isSameDay(next, now) ? format(next, 'HH:mm') : '23:59';
}
