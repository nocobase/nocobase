/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React from 'react';
import { Navigate, useLocation, useParams } from 'react-router-dom';
import { ROUTE_NAME } from '../../common/constants';

// Links already shared before the package was renamed only redirect to the canonical visitor route.
export const previousFormPath = '/secure-forms/:name';

export function PreviousFormLink() {
  const { name = '' } = useParams<{ name: string }>();
  const { search, hash } = useLocation();
  return <Navigate replace to={{ pathname: `/${ROUTE_NAME}/${encodeURIComponent(name)}`, search, hash }} />;
}
