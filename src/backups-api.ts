import {
  listCollectionBackups,
  previewCollectionBackupPrune,
  pruneCollectionBackups,
  restoreCollectionBackup,
  restoreLatestCollectionBackup,
} from "./backups";
import { resolveSteamUserId } from "./paths";
import type {
  SteamBackup,
  SteamBackupPruneOptions,
  SteamUserId,
  SteamUserOptions,
  WriteResult,
} from "./types";

/** High-level API for collection backups. */
export class SteamBackupsApi {
  constructor(
    private readonly rootPath: string,
    private readonly userId: SteamUserId | undefined,
  ) {}

  /** List collection backups for a user, newest first. */
  async list(options: SteamUserOptions = {}): Promise<SteamBackup[]> {
    return await listCollectionBackups(
      this.rootPath,
      await this.resolveUserId(options.userId ?? this.userId),
    );
  }

  /** Preview collection backups that would be deleted by retention options. */
  async previewPrune(options: SteamBackupPruneOptions = {}): Promise<SteamBackup[]> {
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

  /** Restore one collection backup. */
  async restore(backupPath: string, options: SteamUserOptions = {}): Promise<WriteResult> {
    return await restoreCollectionBackup(
      this.rootPath,
      await this.resolveUserId(options.userId ?? this.userId),
      backupPath,
    );
  }

  /** Restore the newest collection backup. */
  async restoreLatest(options: SteamUserOptions = {}): Promise<WriteResult> {
    return await restoreLatestCollectionBackup(
      this.rootPath,
      await this.resolveUserId(options.userId ?? this.userId),
    );
  }

  private async resolveUserId(userId?: SteamUserId): Promise<SteamUserId> {
    return await resolveSteamUserId(this.rootPath, userId);
  }
}
