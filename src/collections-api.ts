import {
  addAppsToCollectionInNamespace,
  createCollectionInNamespace,
  deleteCollectionInNamespace,
  exportCollections,
  importCollectionsIntoNamespace,
  readCollections,
  readRawCollectionsNamespace,
  removeAppsFromCollectionInNamespace,
  renameCollectionInNamespace,
  writeRawCollectionsNamespace,
} from "./collections";
import { SteamCollectionEditor } from "./collection-session";
import { resolveSteamUserId } from "./paths";
import type {
  CollectionEditDiff,
  CollectionEditPreview,
  CollectionImportOptions,
  CollectionRef,
  CreateCollectionInput,
  ExportedSteamCollections,
  SteamAppId,
  SteamCloudStorageNamespace,
  SteamCollection,
  SteamUserId,
  WriteOptions,
  WriteResult,
} from "./types";

/** Callback used by collection batch edits. */
export type BatchEdit = (collections: SteamCollectionEditor) => void | Promise<void>;

/** High-level collection API. Methods write immediately unless used inside batch/edit. */
export class SteamCollectionsApi {
  constructor(
    private readonly rootPath: string,
    private readonly userId: SteamUserId | undefined,
    private readonly backupOnWrite: boolean,
  ) {}

  /** Read clean collection objects. */
  async list(userId = this.userId): Promise<SteamCollection[]> {
    return await readCollections(this.rootPath, await this.resolveUserId(userId));
  }

  /** Read the raw collection namespace. */
  async raw(userId = this.userId): Promise<SteamCloudStorageNamespace> {
    return await readRawCollectionsNamespace(this.rootPath, await this.resolveUserId(userId));
  }

  /** Export active collections to portable JSON data. */
  async export(userId = this.userId): Promise<ExportedSteamCollections> {
    return exportCollections(await this.list(userId));
  }

  /** Import portable collection data and write immediately. */
  async import(
    data: ExportedSteamCollections,
    options: CollectionImportOptions & WriteOptions = {},
    userId = this.userId,
  ): Promise<WriteResult> {
    return await this.mutate(
      (namespace) => importCollectionsIntoNamespace(namespace, data, options),
      options,
      userId,
    );
  }

  /** Create a collection and write immediately. */
  async create(
    input: CreateCollectionInput,
    options: WriteOptions = {},
    userId = this.userId,
  ): Promise<WriteResult> {
    return await this.mutate(
      (namespace) => createCollectionInNamespace(namespace, input),
      options,
      userId,
    );
  }

  /** Rename a collection and write immediately. */
  async rename(
    collectionRef: CollectionRef,
    name: string,
    options: WriteOptions = {},
    userId = this.userId,
  ): Promise<WriteResult> {
    return await this.mutate(
      (namespace) => renameCollectionInNamespace(namespace, collectionRef, name),
      options,
      userId,
    );
  }

  /** Soft-delete a collection and write immediately. */
  async delete(
    collectionRef: CollectionRef,
    options: WriteOptions = {},
    userId = this.userId,
  ): Promise<WriteResult> {
    return await this.mutate(
      (namespace) => deleteCollectionInNamespace(namespace, collectionRef),
      options,
      userId,
    );
  }

  /** Add apps to a collection and write immediately. */
  async addApps(
    collectionRef: CollectionRef,
    appIds: SteamAppId[],
    options: WriteOptions = {},
    userId = this.userId,
  ): Promise<WriteResult> {
    return await this.mutate(
      (namespace) => addAppsToCollectionInNamespace(namespace, collectionRef, appIds),
      options,
      userId,
    );
  }

  /** Remove apps from a collection and write immediately. */
  async removeApps(
    collectionRef: CollectionRef,
    appIds: SteamAppId[],
    options: WriteOptions = {},
    userId = this.userId,
  ): Promise<WriteResult> {
    return await this.mutate(
      (namespace) => removeAppsFromCollectionInNamespace(namespace, collectionRef, appIds),
      options,
      userId,
    );
  }

  /** Run multiple edits in memory and write once at the end. */
  async batch(
    edit: BatchEdit,
    options: WriteOptions = {},
    userId = this.userId,
  ): Promise<WriteResult> {
    const editor = await this.edit(options, userId);
    await edit(editor);
    return await editor.commit();
  }

  /** Preview multiple edits without writing them. */
  async preview(
    edit: BatchEdit,
    options: WriteOptions = {},
    userId = this.userId,
  ): Promise<CollectionEditPreview> {
    const editor = await this.edit(options, userId);
    await edit(editor);
    return editor.preview();
  }

  /** Return a detailed dry-run diff without writing. */
  async diff(
    edit: BatchEdit,
    options: WriteOptions = {},
    userId = this.userId,
  ): Promise<CollectionEditDiff> {
    const editor = await this.edit(options, userId);
    await edit(editor);
    return editor.diff();
  }

  /** Start an explicit in-memory edit session. Compatible with `await using`. */
  async edit(options: WriteOptions = {}, userId = this.userId): Promise<SteamCollectionEditor> {
    const resolvedUserId = await this.resolveUserId(userId);
    return new SteamCollectionEditor(
      this.rootPath,
      resolvedUserId,
      await this.raw(resolvedUserId),
      {
        backup: options.backup ?? this.backupOnWrite,
        guardSteamProcess: options.guardSteamProcess,
      },
    );
  }

  private async mutate(
    update: (namespace: SteamCloudStorageNamespace) => SteamCloudStorageNamespace,
    options: WriteOptions,
    userId: SteamUserId | undefined,
  ): Promise<WriteResult> {
    const resolvedUserId = await this.resolveUserId(userId);
    return await writeRawCollectionsNamespace(
      this.rootPath,
      resolvedUserId,
      update(await this.raw(resolvedUserId)),
      {
        backup: options.backup ?? this.backupOnWrite,
        guardSteamProcess: options.guardSteamProcess,
      },
    );
  }

  private async resolveUserId(userId?: SteamUserId): Promise<SteamUserId> {
    return await resolveSteamUserId(this.rootPath, userId);
  }
}
