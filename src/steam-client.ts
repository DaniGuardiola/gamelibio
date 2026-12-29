import { readSteamAccounts } from "./accounts.ts";
import { SteamBackupsApi } from "./backups-api.ts";
import { SteamArtworkApi } from "./artwork-api.ts";
import {
  readCollections,
  readRawCollectionsNamespace,
  writeCollections,
  writeRawCollectionsNamespace,
} from "./collections.ts";
import { SteamCollectionsApi } from "./collections-api.ts";
import { findSteamRoot } from "./discovery.ts";
import { readInstalledApps, readLibraryFolders } from "./library-folders.ts";
import { SteamLibraryCacheApi } from "./library-cache-api.ts";
import { SteamMediaApi } from "./media-api.ts";
import { SteamShortcutsApi } from "./shortcuts-api.ts";
import { listSteamUserIds, resolveSteamUserId } from "./paths.ts";
import type {
  InstalledSteamApp,
  SteamClientOptions,
  SteamDiscoveryOptions,
  SteamCloudStorageNamespace,
  SteamCollection,
  SteamLibraryFolder,
  SteamReadOptions,
  SteamAccount,
  SteamWriteOptions,
  SteamUserId,
  SteamUserOptions,
  WriteResult,
} from "./types.ts";

/** High-level API bound to one Steam installation and optional user id. */
export class SteamClient {
  readonly rootPath: string;
  readonly userId?: SteamUserId | undefined;
  readonly backupOnWrite: boolean;
  private readonly readOptions: SteamReadOptions;
  readonly collections: SteamCollectionsApi;
  readonly backups: SteamBackupsApi;
  readonly artwork: SteamArtworkApi;
  readonly shortcuts: SteamShortcutsApi;
  readonly libraryCache: SteamLibraryCacheApi;
  readonly media: SteamMediaApi;

  constructor(options: SteamClientOptions) {
    this.rootPath = options.rootPath;
    this.userId = options.userId;
    this.backupOnWrite = options.backupOnWrite ?? true;
    this.readOptions = { onSkipped: options.onSkipped };
    this.collections = new SteamCollectionsApi(
      this.rootPath,
      this.userId,
      this.backupOnWrite,
    );
    this.backups = new SteamBackupsApi(
      this.rootPath,
      this.userId,
      this.backupOnWrite,
      this.readOptions,
    );
    this.artwork = new SteamArtworkApi(this.rootPath);
    this.shortcuts = new SteamShortcutsApi(
      this.rootPath,
      this.userId,
      this.backupOnWrite,
      this.readOptions,
    );
    this.libraryCache = new SteamLibraryCacheApi(
      this.rootPath,
      this.userId,
      this.readOptions,
    );
    this.media = new SteamMediaApi(this.rootPath, this.userId);
  }

  /** Discover one Steam root and create a client for it. */
  static async discover(
    options: SteamDiscoveryOptions = {},
  ): Promise<SteamClient> {
    return new SteamClient({
      ...options,
      rootPath: await findSteamRoot(options),
    });
  }

  /** Return a new client scoped to the same root and another user id. */
  forUser(userId: SteamUserId): SteamClient {
    return new SteamClient({
      rootPath: this.rootPath,
      userId,
      backupOnWrite: this.backupOnWrite,
      ...this.readOptions,
    });
  }

  /** List numeric Steam user ids found under the installation's userdata directory. */
  async users(): Promise<SteamUserId[]> {
    return await listSteamUserIds(this.rootPath);
  }

  /** Read known Steam accounts with metadata when available. */
  async accounts(): Promise<SteamAccount[]> {
    return await readSteamAccounts(this.rootPath);
  }

  /** Resolve the user id to use, or throw when there are several users to choose from. */
  async resolveUserId(options: SteamUserOptions = {}): Promise<SteamUserId> {
    return await resolveSteamUserId(
      this.rootPath,
      options.userId ?? this.userId,
    );
  }

  /** Read Steam library folders from steamapps/libraryfolders.vdf. */
  async libraryFolders(): Promise<SteamLibraryFolder[]> {
    return await readLibraryFolders(this.rootPath);
  }

  /** Read installed app manifests across all known library folders. */
  async installedApps(): Promise<InstalledSteamApp[]> {
    return await readInstalledApps(this.rootPath, this.readOptions);
  }

  /** Read clean collection objects for a user. */
  async readCollections(
    options: SteamUserOptions = {},
  ): Promise<SteamCollection[]> {
    return await readCollections(
      this.rootPath,
      await this.resolveUserId(options),
    );
  }

  /** Read the raw collection cloudstorage namespace for advanced callers. */
  async rawCollections(
    options: SteamUserOptions = {},
  ): Promise<SteamCloudStorageNamespace> {
    return await readRawCollectionsNamespace(
      this.rootPath,
      await this.resolveUserId(options),
    );
  }

  /** Write clean collection objects back into the user's collection namespace. */
  async writeCollections(
    collections: SteamCollection[],
    options: SteamWriteOptions = {},
  ): Promise<WriteResult> {
    return await writeCollections(
      this.rootPath,
      await this.resolveUserId(options),
      collections,
      {
        backup: options.backup ?? this.backupOnWrite,
        guardSteamProcess: options.guardSteamProcess,
      },
    );
  }

  /** Write a raw collection namespace, with backup enabled by default. */
  async writeRawCollections(
    namespace: SteamCloudStorageNamespace,
    options: SteamWriteOptions = {},
  ): Promise<WriteResult> {
    return await writeRawCollectionsNamespace(
      this.rootPath,
      await this.resolveUserId(options),
      namespace,
      {
        backup: options.backup ?? this.backupOnWrite,
        guardSteamProcess: options.guardSteamProcess,
      },
    );
  }
}
