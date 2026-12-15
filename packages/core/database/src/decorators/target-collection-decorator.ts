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

export function resolveTargetCollection(
  collection: Collection,
  targetCollection: unknown,
  recordCollection?: unknown,
): Collection {
  if (targetCollection !== undefined && recordCollection !== undefined && targetCollection !== recordCollection) {
    throw new InvalidTargetCollectionError('Conflicting target collections');
  }

  const name = targetCollection === undefined ? recordCollection : targetCollection;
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
    const recordCollection = lodash.isPlainObject(options.values) ? options.values.__collection : undefined;

    if (recordCollection !== undefined) {
      const target = resolveTargetCollection(this.collection, options.targetCollection, recordCollection);
      options.targetCollection = target.name;
    }

    return oldValue.apply(this, args);
  };

  return descriptor;
};

export default injectTargetCollection;
