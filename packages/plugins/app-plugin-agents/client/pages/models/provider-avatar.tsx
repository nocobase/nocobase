import type { ReactElement } from 'react';

import { AgentAvatar } from '../../components/agent-avatar.js';

/** A provider's mark: its initial on a tint picked from its name, as an agent's avatar is. */
export function ProviderAvatar({
  provider,
  size = 'default',
  className,
}: {
  /** The provider's title, such as "OpenAI". */
  readonly provider: string;
  readonly size?: 'sm' | 'default' | 'lg';
  readonly className?: string;
}): ReactElement {
  return <AgentAvatar name={provider} size={size} className={className} />;
}
