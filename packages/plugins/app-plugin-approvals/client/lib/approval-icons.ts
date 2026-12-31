/**
 * The icons an approval can pick (ui.md 5.9): a fixed set of lucide icons bundled with the plugin, by their lucide
 * names, since a page cannot load an arbitrary icon by name. An approval whose `icon` names another icon shows its
 * first letter instead.
 */
import {
  Briefcase,
  Building2,
  CalendarDays,
  Car,
  CreditCard,
  FilePenLine,
  FileText,
  GraduationCap,
  Handshake,
  HeartPulse,
  Landmark,
  Laptop,
  Megaphone,
  Package,
  Plane,
  Receipt,
  ShoppingCart,
  Stamp,
  Tag,
  TreePalm,
  Truck,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

export const APPROVAL_ICONS: Readonly<Record<string, LucideIcon>> = {
  receipt: Receipt,
  'shopping-cart': ShoppingCart,
  'file-text': FileText,
  'credit-card': CreditCard,
  wallet: Wallet,
  plane: Plane,
  'tree-palm': TreePalm,
  stamp: Stamp,
  package: Package,
  truck: Truck,
  briefcase: Briefcase,
  handshake: Handshake,
  landmark: Landmark,
  'building-2': Building2,
  car: Car,
  laptop: Laptop,
  users: Users,
  'graduation-cap': GraduationCap,
  'heart-pulse': HeartPulse,
  'calendar-days': CalendarDays,
  megaphone: Megaphone,
  tag: Tag,
  'file-pen-line': FilePenLine,
};

export const approvalIcon = (
  name: string | undefined,
): LucideIcon | undefined => (name ? APPROVAL_ICONS[name] : undefined);
