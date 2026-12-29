import {
  addAppsToCollectionInNamespace,
  createCollectionId,
  createCollectionInNamespace,
  deleteCollectionInNamespace,
  parseCollections,
  removeAppsFromCollectionInNamespace,
  renameCollectionInNamespace,
  updateCollectionsFile,
} from "./collections.ts";
import { getCollectionsPath } from "./paths.ts";
import { StagedEdits } from "./staged-edits.ts";
import type {
  CollectionEditDiff,
  CollectionEditPreview,
  CollectionRef,
  CreateCollectionInput,
  DeepReadonly,
  SteamAppId,
  SteamCloudStorageNamespace,
  SteamCollection,
  SteamUserId,
  WriteOptions,
  WriteResult,
} from "./types.ts";

/** In-memory collection editor. Changes are written only when commit is called. */
export class SteamCollectionEditor {
  private readonly staged: StagedEdits<SteamCloudStorageNamespace>;

  constructor(
    private readonly rootPath: string,
    private readonly userId: SteamUserId,
    namespace: SteamCloudStorageNamespace,
    private readonly writeOptions: WriteOptions = {},
  ) {
    this.staged = new StagedEdits(namespace);
  }

  /** Return the current in-memory raw namespace, frozen. */
  rawCollections(): DeepReadonly<SteamCloudStorageNamespace> {
    return this.staged.current;
  }

  /** Return a copy of the current in-memory clean collections. */
  collections(): SteamCollection[] {
    return parseCollections(this.staged.current);
  }

  /** Return a summary of changes currently staged in memory. */
  preview(): CollectionEditPreview {
    return previewCollectionChanges(
      parseCollections(this.staged.original),
      this.collections(),
    );
  }

  /** Return a detailed dry-run diff of current staged changes. */
  diff(): CollectionEditDiff {
    return diffCollectionChanges(this.staged.original, this.staged.current);
  }

  /** Create a collection in memory. */
  create(input: CreateCollectionInput): this {
    // The id can't change on commit, because later edits refer to it.
    const id = input.id ?? createCollectionId(input.name, this.staged.current);
    const collection = structuredClone({ ...input, id });
    this.staged.add((namespace) =>
      createCollectionInNamespace(namespace, collection),
    );
    return this;
  }

  /** Rename a collection in memory. */
  rename(collectionRef: CollectionRef, name: string): this {
    this.staged.add((namespace) =>
      renameCollectionInNamespace(namespace, collectionRef, name),
    );
    return this;
  }

  /** Soft-delete a collection in memory. */
  delete(collectionRef: CollectionRef): this {
    this.staged.add((namespace) =>
      deleteCollectionInNamespace(namespace, collectionRef),
    );
    return this;
  }

  /** Add apps to a collection in memory. */
  addApps(collectionRef: CollectionRef, appIds: SteamAppId[]): this {
    const added = [...appIds];
    this.staged.add((namespace) =>
      addAppsToCollectionInNamespace(namespace, collectionRef, added),
    );
    return this;
  }

  /** Remove apps from a collection in memory. */
  removeApps(collectionRef: CollectionRef, appIds: SteamAppId[]): this {
    const removed = [...appIds];
    this.staged.add((namespace) =>
      removeAppsFromCollectionInNamespace(namespace, collectionRef, removed),
    );
    return this;
  }

  /** Write the staged changes to disk. Without changes, nothing is written. */
  async commit(options: WriteOptions = {}): Promise<WriteResult> {
    return await this.staged.commit(
      getCollectionsPath(this.rootPath, this.userId),
      (update) =>
        updateCollectionsFile(this.rootPath, this.userId, update, {
          ...this.writeOptions,
          ...options,
        }),
    );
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

function previewCollectionChanges(
  before: SteamCollection[],
  after: SteamCollection[],
): CollectionEditPreview {
  const liveKeys = new Set(
    after.filter((item) => !item.isDeleted).map((item) => item.key),
  );
  // Without the ones that were deleted and created again.
  const beforeByKey = new Map(
    before
      .filter((item) => !item.isDeleted || !liveKeys.has(item.key))
      .map((collection) => [collection.key, collection]),
  );
  const created = after.filter(
    (collection) => !beforeByKey.has(collection.key),
  );
  const deleted = after.filter(
    (collection) =>
      collection.isDeleted && !beforeByKey.get(collection.key)?.isDeleted,
  );
  const renamed = after
    .map((collection) => ({
      before: beforeByKey.get(collection.key),
      after: collection,
    }))
    .filter(
      (
        change,
      ): change is { before: SteamCollection; after: SteamCollection } => {
        return Boolean(
          change.before && change.before.name !== change.after.name,
        );
      },
    );
  const appChanges = after
    .map((collection) => {
      const previous = beforeByKey.get(collection.key);
      if (!previous) return undefined;
      const addedAppIds = collection.appIds.filter(
        (appId) => !previous.appIds.includes(appId),
      );
      const removedAppIds = previous.appIds.filter(
        (appId) => !collection.appIds.includes(appId),
      );
      return addedAppIds.length > 0 || removedAppIds.length > 0
        ? { before: previous, after: collection, addedAppIds, removedAppIds }
        : undefined;
    })
    .filter((change): change is NonNullable<typeof change> => Boolean(change));

  return { created, deleted, renamed, appChanges };
}
