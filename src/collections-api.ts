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
  updateCollectionsFile,
} from "./collections.ts";
import { SteamCollectionEditor } from "./collection-session.ts";
import { resolveSteamUserId } from "./paths.ts";
import type {
  CollectionEditDiff,
  CollectionEditPreview,
  CollectionRef,
  CreateCollectionInput,
  ExportedSteamCollections,
  SteamAppId,
  SteamCloudStorageNamespace,
  SteamCollection,
  SteamCollectionImportOptions,
  SteamUserId,
  SteamUserOptions,
  SteamWriteOptions,
  WriteResult,
} from "./types.ts";

/** Callback used by collection batch edits. */
export type BatchEdit = (
  collections: SteamCollectionEditor,
) => void | Promise<void>;

/** High-level collection API. Methods write immediately unless used inside batch/edit. */
export class SteamCollectionsApi {
  constructor(
    private readonly rootPath: string,
    private readonly userId: SteamUserId | undefined,
    private readonly backupOnWrite: boolean,
  ) {}

  /** Read clean collection objects. */
  async list(options: SteamUserOptions = {}): Promise<SteamCollection[]> {
    return await readCollections(
      this.rootPath,
      await this.resolveUserId(options.userId ?? this.userId),
    );
  }

  /** Read the raw collection namespace. */
  async raw(
    options: SteamUserOptions = {},
  ): Promise<SteamCloudStorageNamespace> {
    return await readRawCollectionsNamespace(
      this.rootPath,
      await this.resolveUserId(options.userId ?? this.userId),
    );
  }

  /** Export active collections to portable JSON data. */
  async export(
    options: SteamUserOptions = {},
  ): Promise<ExportedSteamCollections> {
    return exportCollections(await this.list(options));
  }

  /** Import portable collection data and write immediately. */
  async import(
    data: ExportedSteamCollections,
    options: SteamCollectionImportOptions = {},
  ): Promise<WriteResult> {
    return await this.mutate(
      (namespace) => importCollectionsIntoNamespace(namespace, data, options),
      options,
    );
  }

  /** Create a collection and write immediately. */
  async create(
    input: CreateCollectionInput,
    options: SteamWriteOptions = {},
  ): Promise<WriteResult> {
    return await this.mutate(
      (namespace) => createCollectionInNamespace(namespace, input),
      options,
    );
  }

  /** Rename a collection and write immediately. */
  async rename(
    collectionRef: CollectionRef,
    name: string,
    options: SteamWriteOptions = {},
  ): Promise<WriteResult> {
    return await this.mutate(
      (namespace) =>
        renameCollectionInNamespace(namespace, collectionRef, name),
      options,
    );
  }

  /** Soft-delete a collection and write immediately. */
  async delete(
    collectionRef: CollectionRef,
    options: SteamWriteOptions = {},
  ): Promise<WriteResult> {
    return await this.mutate(
      (namespace) => deleteCollectionInNamespace(namespace, collectionRef),
      options,
    );
  }

  /** Add apps to a collection and write immediately. */
  async addApps(
    collectionRef: CollectionRef,
    appIds: SteamAppId[],
    options: SteamWriteOptions = {},
  ): Promise<WriteResult> {
    return await this.mutate(
      (namespace) =>
        addAppsToCollectionInNamespace(namespace, collectionRef, appIds),
      options,
    );
  }

  /** Remove apps from a collection and write immediately. */
  async removeApps(
    collectionRef: CollectionRef,
    appIds: SteamAppId[],
    options: SteamWriteOptions = {},
  ): Promise<WriteResult> {
    return await this.mutate(
      (namespace) =>
        removeAppsFromCollectionInNamespace(namespace, collectionRef, appIds),
      options,
    );
  }

  /** Run multiple edits in memory and write once at the end. */
  async batch(
    edit: BatchEdit,
    options: SteamWriteOptions = {},
  ): Promise<WriteResult> {
    const editor = await this.edit(options);
    await edit(editor);
    return await editor.commit();
  }

  /** Preview multiple edits without writing them. */
  async preview(
    edit: BatchEdit,
    options: SteamWriteOptions = {},
  ): Promise<CollectionEditPreview> {
    const editor = await this.edit(options);
    await edit(editor);
    return editor.preview();
  }

  /** Return a detailed dry-run diff without writing. */
  async diff(
    edit: BatchEdit,
    options: SteamWriteOptions = {},
  ): Promise<CollectionEditDiff> {
    const editor = await this.edit(options);
    await edit(editor);
    return editor.diff();
  }

  /** Start an explicit in-memory edit session. Only `commit()` writes it. */
  async edit(options: SteamWriteOptions = {}): Promise<SteamCollectionEditor> {
    const resolvedUserId = await this.resolveUserId(
      options.userId ?? this.userId,
    );
    return new SteamCollectionEditor(
      this.rootPath,
      resolvedUserId,
      await this.raw({ userId: resolvedUserId }),
      {
        backup: options.backup ?? this.backupOnWrite,
        guardSteamProcess: options.guardSteamProcess,
      },
    );
  }

  private async mutate(
    update: (
      namespace: SteamCloudStorageNamespace,
    ) => SteamCloudStorageNamespace,
    options: SteamWriteOptions,
  ): Promise<WriteResult> {
    return await updateCollectionsFile(
      this.rootPath,
      await this.resolveUserId(options.userId ?? this.userId),
      update,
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
