import {
  listCollectionBackups,
  previewCollectionBackupPrune,
  pruneCollectionBackups,
  restoreCollectionBackup,
  restoreLatestCollectionBackup,
} from "./backups";
import { resolveSteamUserId } from "./paths";
import type { BackupPruneOptions, SteamBackup, SteamUserId, WriteResult } from "./types";

/** High-level API for collection backups. */
export class SteamBackupsApi {
  constructor(
    private readonly rootPath: string,
    private readonly userId: SteamUserId | undefined,
  ) {}

  /** List collection backups for a user, newest first. */
  async list(userId = this.userId): Promise<SteamBackup[]> {
    return await listCollectionBackups(this.rootPath, await this.resolveUserId(userId));
  }

  /** Preview collection backups that would be deleted by retention options. */
  async previewPrune(
    options: BackupPruneOptions = {},
    userId = this.userId,
  ): Promise<SteamBackup[]> {
    return await previewCollectionBackupPrune(
      this.rootPath,
      await this.resolveUserId(userId),
      options,
    );
  }

  /** Delete collection backups that match retention options. */
  async prune(options: BackupPruneOptions = {}, userId = this.userId): Promise<SteamBackup[]> {
    return await pruneCollectionBackups(this.rootPath, await this.resolveUserId(userId), options);
  }

  /** Restore one collection backup. */
  async restore(backupPath: string, userId = this.userId): Promise<WriteResult> {
    return await restoreCollectionBackup(
      this.rootPath,
      await this.resolveUserId(userId),
      backupPath,
    );
  }

  /** Restore the newest collection backup. */
  async restoreLatest(userId = this.userId): Promise<WriteResult> {
    return await restoreLatestCollectionBackup(this.rootPath, await this.resolveUserId(userId));
  }

  private async resolveUserId(userId?: SteamUserId): Promise<SteamUserId> {
    return await resolveSteamUserId(this.rootPath, userId);
  }
}
