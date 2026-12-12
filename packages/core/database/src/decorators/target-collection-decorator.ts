/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import lodash from 'lodash';
import type { Collection } from '../collection';

class InvalidTargetCollectionError extends Error {
  readonly statusCode = 400;
  readonly code = 'INVALID_TARGET_COLLECTION';
}

export function resolveTargetCollection(collection: Collection, name: unknown): Collection {
  if (name === undefined || name === collection.name) {
    return collection;
  }

  // Select only registered collection names, never association paths.
  const target = typeof name === 'string' && collection.db.collections.get(name);
  if (!target || !collection.db.inheritanceMap.getParents(target.name).has(collection.name)) {
    throw new InvalidTargetCollectionError('Invalid target collection');
  }

  return target;
}

const injectTargetCollection = (target: any, propertyKey: string, descriptor: PropertyDescriptor) => {
  const oldValue = descriptor.value;

  descriptor.value = function (...args: any[]) {
    const options = args[0];
    const values = options.values;

    if (lodash.isPlainObject(values) && values.__collection !== undefined) {
      if (options.targetCollection !== undefined && options.targetCollection !== values.__collection) {
        throw new InvalidTargetCollectionError('Conflicting target collections');
      }
      args[0] = { ...options, targetCollection: values.__collection };
    }

    return oldValue.apply(this, args);
  };

  return descriptor;
};

export default injectTargetCollection;
