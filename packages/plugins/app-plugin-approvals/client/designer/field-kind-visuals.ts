import {
  AlignLeft,
  AtSign,
  Braces,
  Calendar,
  CalendarClock,
  CircleDot,
  Clock,
  Coins,
  Hash,
  Link,
  Link2,
  ListChecks,
  Paperclip,
  Percent,
  Phone,
  Pilcrow,
  Table2,
  ToggleLeft,
  Type,
  UserRound,
  type LucideIcon,
} from 'lucide-react';

import type { CSSProperties } from 'react';

import type { FieldInterface } from '../../shared/definition.js';

export const fieldIcons: Record<FieldInterface, LucideIcon> = {
  text: Type,
  textarea: AlignLeft,
  phone: Phone,
  email: AtSign,
  url: Link,
  integer: Hash,
  decimal: Pilcrow,
  money: Coins,
  percent: Percent,
  select: CircleDot,
  multiSelect: ListChecks,
  boolean: ToggleLeft,
  date: Calendar,
  datetime: CalendarClock,
  time: Clock,
  user: UserRound,
  record: Link2,
  subtable: Table2,
  file: Paperclip,
  json: Braces,
};

const tones: Partial<Record<FieldInterface, string>> = {
  user: '#0891b2',
  record: '#2563eb',
  subtable: '#7c3aed',
  file: '#ea580c',
};

export function fieldTone(kind: FieldInterface): CSSProperties | undefined {
  const color = tones[kind];
  return color
    ? {
        backgroundColor: `color-mix(in srgb, ${color} 17%, var(--card))`,
        color: `color-mix(in srgb, ${color} 68%, var(--foreground))`,
      }
    : undefined;
}
