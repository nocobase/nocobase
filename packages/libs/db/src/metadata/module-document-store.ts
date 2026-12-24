import type {
  CollectionMetadataStore,
  CollectionMetadataPage,
  CollectionMetadataStoreCapabilities,
  DeleteCollectionMetadataOptions,
  ListCollectionMetadataOptions,
  PutCollectionMetadataOptions,
} from './document-store.js';
import {
  CollectionMetadataStoreOptionsError,
  CollectionMetadataStoreReadOnlyError,
} from './document-store-errors.js';
import { CollectionMetadataSnapshot } from './document-store-helpers.js';
import type {
  CollectionMetadataDocument,
  StoredCollectionMetadata,
} from './document.js';
import { validateCollectionMetadataDocument } from './validation.js';

export interface ModuleCollectionMetadataStoreOptions {
  readonly documents: readonly unknown[];
  readonly source?: string;
}

export class ModuleCollectionMetadataStore implements CollectionMetadataStore {
  readonly capabilities: CollectionMetadataStoreCapabilities = Object.freeze({
    writable: false,
    optimisticConcurrency: false,
  });

  private snapshot?: CollectionMetadataSnapshot;

  constructor(private readonly options: ModuleCollectionMetadataStoreOptions) {}

  async initialize(): Promise<void> {
    if (this.snapshot) return;
    const next = new CollectionMetadataSnapshot();
    for (const input of this.options.documents) {
      const document = validateCollectionMetadataDocument(input);
      if (!next.add(document)) {
        throw new CollectionMetadataStoreOptionsError(
          `Module Collection Metadata contains duplicate document "${document.name}".`,
        );
      }
    }
    this.snapshot = next;
  }

  async get(name: string): Promise<StoredCollectionMetadata | undefined> {
    await this.initialize();
    return this.snapshot!.get(name);
  }

  async list(
    options: ListCollectionMetadataOptions = {},
  ): Promise<CollectionMetadataPage> {
    await this.initialize();
    return this.snapshot!.list(options);
  }

  async put(
    _document: CollectionMetadataDocument,
    _options: PutCollectionMetadataOptions,
  ): Promise<StoredCollectionMetadata> {
    throw new CollectionMetadataStoreReadOnlyError('put', this.options.source);
  }

  async delete(
    _name: string,
    _options: DeleteCollectionMetadataOptions,
  ): Promise<void> {
    throw new CollectionMetadataStoreReadOnlyError(
      'delete',
      this.options.source,
    );
  }
}
