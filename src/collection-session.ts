import {
  addAppsToCollectionInNamespace,
  createCollectionInNamespace,
  deleteCollectionInNamespace,
  parseCollections,
  removeAppsFromCollectionInNamespace,
  renameCollectionInNamespace,
  writeRawCollectionsNamespace,
} from "./collections";
import type {
  CollectionEditDiff,
  CollectionEditPreview,
  CollectionRef,
  CreateCollectionInput,
  SteamAppId,
  SteamCloudStorageNamespace,
  SteamCollection,
  SteamUserId,
  WriteOptions,
  WriteResult,
} from "./types";

/** In-memory collection editor. Changes are written only when commit is called. */
export class SteamCollectionEditor {
  private readonly originalNamespace: SteamCloudStorageNamespace;
  private namespace: SteamCloudStorageNamespace;
  private committed = false;

  constructor(
    private readonly rootPath: string,
    private readonly userId: SteamUserId,
    namespace: SteamCloudStorageNamespace,
    private readonly writeOptions: WriteOptions = {},
  ) {
    this.originalNamespace = structuredClone(namespace);
    this.namespace = namespace;
  }

  /** Return the current in-memory raw namespace. */
  rawCollections(): SteamCloudStorageNamespace {
    return this.namespace;
  }

  /** Return current in-memory clean collections. */
  collections(): SteamCollection[] {
    return parseCollections(this.namespace);
  }

  /** Return a summary of changes currently staged in memory. */
  preview(): CollectionEditPreview {
    return previewCollectionChanges(parseCollections(this.originalNamespace), this.collections());
  }

  /** Return a detailed dry-run diff of current staged changes. */
  diff(): CollectionEditDiff {
    return diffCollectionChanges(this.originalNamespace, this.namespace);
  }

  /** Create a collection in memory. */
  create(input: CreateCollectionInput): this {
    this.namespace = createCollectionInNamespace(this.namespace, input);
    return this;
  }

  /** Rename a collection in memory. */
  rename(collectionRef: CollectionRef, name: string): this {
    this.namespace = renameCollectionInNamespace(this.namespace, collectionRef, name);
    return this;
  }

  /** Soft-delete a collection in memory. */
  delete(collectionRef: CollectionRef): this {
    this.namespace = deleteCollectionInNamespace(this.namespace, collectionRef);
    return this;
  }

  /** Add apps to a collection in memory. */
  addApps(collectionRef: CollectionRef, appIds: SteamAppId[]): this {
    this.namespace = addAppsToCollectionInNamespace(this.namespace, collectionRef, appIds);
    return this;
  }

  /** Remove apps from a collection in memory. */
  removeApps(collectionRef: CollectionRef, appIds: SteamAppId[]): this {
    this.namespace = removeAppsFromCollectionInNamespace(this.namespace, collectionRef, appIds);
    return this;
  }

  /** Write current in-memory namespace to disk. */
  async commit(options: WriteOptions = {}): Promise<WriteResult> {
    const result = await writeRawCollectionsNamespace(this.rootPath, this.userId, this.namespace, {
      ...this.writeOptions,
      ...options,
    });
    this.committed = true;
    return result;
  }

  /** Commit automatically when used with `await using`. */
  async [Symbol.asyncDispose](): Promise<void> {
    if (!this.committed) {
      await this.commit();
    }
  }
}

export function diffCollectionChanges(
  rawBefore: SteamCloudStorageNamespace,
  rawAfter: SteamCloudStorageNamespace,
): CollectionEditDiff {
  const before = parseCollections(rawBefore);
  const after = parseCollections(rawAfter);
  return {
    ...previewCollectionChanges(before, after),
    changed: JSON.stringify(rawBefore) !== JSON.stringify(rawAfter),
    before,
    after,
    rawBefore,
    rawAfter,
  };
}

function previewCollectionChanges(before: SteamCollection[], after: SteamCollection[]): CollectionEditPreview {
  const beforeByKey = new Map(before.map((collection) => [collection.key, collection]));
  const afterByKey = new Map(after.map((collection) => [collection.key, collection]));
  const created = after.filter((collection) => !beforeByKey.has(collection.key));
  const deleted = after.filter((collection) => collection.isDeleted && !beforeByKey.get(collection.key)?.isDeleted);
  const renamed = after
    .map((collection) => ({ before: beforeByKey.get(collection.key), after: collection }))
    .filter((change): change is { before: SteamCollection; after: SteamCollection } => {
      return Boolean(change.before && change.before.name !== change.after.name);
    });
  const appChanges = after
    .map((collection) => {
      const previous = beforeByKey.get(collection.key);
      if (!previous) return undefined;
      const addedAppIds = collection.appIds.filter((appId) => !previous.appIds.includes(appId));
      const removedAppIds = previous.appIds.filter((appId) => !collection.appIds.includes(appId));
      return addedAppIds.length > 0 || removedAppIds.length > 0
        ? { before: previous, after: collection, addedAppIds, removedAppIds }
        : undefined;
    })
    .filter((change): change is NonNullable<typeof change> => Boolean(change));

  return { created, deleted, renamed, appChanges };
}
