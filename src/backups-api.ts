import {
  listCollectionBackups,
  previewCollectionBackupPrune,
  pruneCollectionBackups,
  restoreCollectionBackup,
  restoreLatestCollectionBackup,
} from "./backups.ts";
import { resolveSteamUserId } from "./paths.ts";
import type {
  SteamBackup,
  SteamBackupPruneOptions,
  SteamReadOptions,
  SteamUserId,
  SteamUserOptions,
  SteamWriteOptions,
  WriteResult,
} from "./types.ts";

/** High-level API for collection backups. */
export class SteamBackupsApi {
  constructor(
    private readonly rootPath: string,
    private readonly userId: SteamUserId | undefined,
    private readonly backupOnWrite = true,
    private readonly readOptions: SteamReadOptions = {},
  ) {}

  /** List collection backups for a user, newest first. */
  async list(options: SteamUserOptions = {}): Promise<SteamBackup[]> {
    return await listCollectionBackups(
      this.rootPath,
      await this.resolveUserId(options.userId ?? this.userId),
    );
  }

  /** Preview collection backups that would be deleted by retention options. */
  async previewPrune(
    options: SteamBackupPruneOptions = {},
  ): Promise<SteamBackup[]> {
    return await previewCollectionBackupPrune(
      this.rootPath,
      await this.resolveUserId(options.userId ?? this.userId),
      options,
    );
  }

  /** Delete collection backups that match retention options. */
  async prune(options: SteamBackupPruneOptions = {}): Promise<SteamBackup[]> {
    return await pruneCollectionBackups(
      this.rootPath,
      await this.resolveUserId(options.userId ?? this.userId),
      options,
    );
  }

  /** Restore one collection backup. The file it replaces is backed up first. */
  async restore(
    backupPath: string,
    options: SteamWriteOptions = {},
  ): Promise<WriteResult> {
    return await restoreCollectionBackup(
      this.rootPath,
      await this.resolveUserId(options.userId ?? this.userId),
      backupPath,
      {
        ...this.readOptions,
        ...options,
        backup: options.backup ?? this.backupOnWrite,
      },
    );
  }

  /** Restore the newest collection backup. The file it replaces is backed up first. */
  async restoreLatest(options: SteamWriteOptions = {}): Promise<WriteResult> {
    return await restoreLatestCollectionBackup(
      this.rootPath,
      await this.resolveUserId(options.userId ?? this.userId),
      {
        ...this.readOptions,
        ...options,
        backup: options.backup ?? this.backupOnWrite,
      },
    );
  }

  private async resolveUserId(userId?: SteamUserId): Promise<SteamUserId> {
    return await resolveSteamUserId(this.rootPath, userId);
  }
}
