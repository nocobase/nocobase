import { withNamespace } from '@nocobase/i18n/client';
import type { ComponentType } from 'react';

import { ACCESS_NAMESPACE } from '../shared/access.js';
import {
  KnowledgeView as View,
  type KnowledgeViewProps,
} from './components/knowledge-view.js';

/** A Knowledge space and its document, search and proposal actions in the plugin namespace. */
export const KnowledgeView: ComponentType<KnowledgeViewProps> = withNamespace(
  ACCESS_NAMESPACE,
  View,
);
export type {
  KnowledgeViewLabels,
  KnowledgeViewProps,
} from './components/knowledge-view.js';
