import {
  createShortcut,
  deleteShortcut,
  readRawShortcuts,
  readShortcuts,
  updateShortcut,
  writeShortcuts,
} from "./shortcuts";
import {
  listShortcutBackups,
  previewShortcutBackupPrune,
  pruneShortcutBackups,
  restoreLatestShortcutBackup,
  restoreShortcutBackup,
} from "./backups";
import { SteamShortcutEditor } from "./shortcut-session";
import { resolveSteamUserId } from "./paths";
import type {
  BackupPruneOptions,
  BinaryVdfObject,
  CreateShortcutInput,
  SteamBackup,
  SteamShortcut,
  SteamUserId,
  UpdateShortcutInput,
  WriteOptions,
  WriteResult,
} from "./types";

export type ShortcutBatchEdit = (shortcuts: SteamShortcutEditor) => void | Promise<void>;

/** High-level read API for non-Steam shortcuts. */
export class SteamShortcutsApi {
  constructor(
    private readonly rootPath: string,
    private readonly userId?: SteamUserId,
    private readonly backupOnWrite = true,
  ) {}

  /** List non-Steam shortcuts for a user. */
  async list(userId = this.userId): Promise<SteamShortcut[]> {
    return await readShortcuts(this.rootPath, await resolveSteamUserId(this.rootPath, userId));
  }

  /** Read the raw parsed shortcuts.vdf object. */
  async raw(userId = this.userId): Promise<BinaryVdfObject> {
    return await readRawShortcuts(this.rootPath, await resolveSteamUserId(this.rootPath, userId));
  }

  /** List shortcut backups for a user, newest first. */
  async listBackups(userId = this.userId): Promise<SteamBackup[]> {
    return await listShortcutBackups(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, userId),
    );
  }

  /** Preview shortcut backups that would be deleted by retention options. */
  async previewBackupPrune(
    options: BackupPruneOptions = {},
    userId = this.userId,
  ): Promise<SteamBackup[]> {
    return await previewShortcutBackupPrune(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, userId),
      options,
    );
  }

  /** Delete shortcut backups that match retention options. */
  async pruneBackups(
    options: BackupPruneOptions = {},
    userId = this.userId,
  ): Promise<SteamBackup[]> {
    return await pruneShortcutBackups(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, userId),
      options,
    );
  }

  /** Restore one shortcut backup. */
  async restoreBackup(backupPath: string, userId = this.userId): Promise<WriteResult> {
    return await restoreShortcutBackup(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, userId),
      backupPath,
    );
  }

  /** Restore the newest shortcut backup. */
  async restoreLatestBackup(userId = this.userId): Promise<WriteResult> {
    return await restoreLatestShortcutBackup(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, userId),
    );
  }

  /** Create a shortcut and write immediately. */
  async create(
    input: CreateShortcutInput,
    options: WriteOptions = {},
    userId = this.userId,
  ): Promise<WriteResult> {
    return await this.mutate((shortcuts) => createShortcut(shortcuts, input), options, userId);
  }

  /** Update a shortcut and write immediately. */
  async update(
    appId: number,
    patch: UpdateShortcutInput,
    options: WriteOptions = {},
    userId = this.userId,
  ): Promise<WriteResult> {
    return await this.mutate(
      (shortcuts) => updateShortcut(shortcuts, appId, patch),
      options,
      userId,
    );
  }

  /** Delete a shortcut and write immediately. */
  async delete(
    appId: number,
    options: WriteOptions = {},
    userId = this.userId,
  ): Promise<WriteResult> {
    return await this.mutate((shortcuts) => deleteShortcut(shortcuts, appId), options, userId);
  }

  /** Run multiple edits in memory and write once at the end. */
  async batch(
    edit: ShortcutBatchEdit,
    options: WriteOptions = {},
    userId = this.userId,
  ): Promise<WriteResult> {
    const editor = await this.edit(options, userId);
    await edit(editor);
    return await editor.commit();
  }

  /** Start an explicit in-memory edit session. Compatible with `await using`. */
  async edit(options: WriteOptions = {}, userId = this.userId): Promise<SteamShortcutEditor> {
    const resolvedUserId = await resolveSteamUserId(this.rootPath, userId);
    return new SteamShortcutEditor(this.rootPath, resolvedUserId, await this.list(resolvedUserId), {
      backup: options.backup ?? this.backupOnWrite,
      guardSteamProcess: options.guardSteamProcess,
    });
  }

  private async mutate(
    update: (shortcuts: SteamShortcut[]) => SteamShortcut[],
    options: WriteOptions,
    userId: SteamUserId | undefined,
  ): Promise<WriteResult> {
    const resolvedUserId = await resolveSteamUserId(this.rootPath, userId);
    return await writeShortcuts(
      this.rootPath,
      resolvedUserId,
      update(await this.list(resolvedUserId)),
      {
        backup: options.backup ?? this.backupOnWrite,
        guardSteamProcess: options.guardSteamProcess,
      },
    );
  }
}
