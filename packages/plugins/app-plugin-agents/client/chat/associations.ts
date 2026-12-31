import {
  createContext,
  createElement,
  useContext,
  type Context,
  type ReactElement,
  type ReactNode,
} from 'react';
import type { ConversationLink } from '../../shared/conversations.js';
import type { Translate } from './message-model.js';

export interface AssociationSectionProps {
  readonly conversationId: string;
  readonly links: readonly ConversationLink[];
  readonly onOpen?: ((link: ConversationLink) => boolean | void) | undefined;
}
export interface ConversationAssociationSlot {
  readonly label?:
    | string
    | ((t: Translate) => string)
    | { readonly key: string; readonly ns?: string };
  readonly onOpen?: AssociationSectionProps['onOpen'];
  /** Shown before the label in the details' section heading. */
  readonly icon?: ReactNode;
  readonly hidden?: boolean;
  /** Omitted: the kind keeps the default rows under its own label. */
  readonly render?: (props: AssociationSectionProps) => ReactNode;
}
export interface ConversationAssociationOptions {
  readonly slots?: Readonly<Record<string, ConversationAssociationSlot>>;
  readonly renderSummary?:
    | ((
        props: AssociationSectionProps & { readonly onOpenDetails: () => void },
      ) => ReactNode)
    | undefined;
  readonly onOpen?: ((link: ConversationLink) => boolean | void) | undefined;
}
const AssociationContext: Context<ConversationAssociationOptions> =
  createContext<ConversationAssociationOptions>({});
export function useAssociationOptions(): ConversationAssociationOptions {
  return useContext(AssociationContext);
}

export function ConversationAssociationsProvider({
  children,
  ...options
}: ConversationAssociationOptions & {
  readonly children: ReactNode;
}): ReactElement {
  const inherited = useContext(AssociationContext);
  return createElement(
    AssociationContext.Provider,
    {
      value: {
        ...inherited,
        ...options,
        slots: { ...inherited.slots, ...options.slots },
      },
    },
    children,
  );
}
