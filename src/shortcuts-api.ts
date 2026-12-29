import {
  createShortcut,
  deleteShortcut,
  readRawShortcuts,
  readShortcuts,
  updateShortcut,
  updateShortcutsFile,
} from "./shortcuts.ts";
import {
  listShortcutBackups,
  previewShortcutBackupPrune,
  pruneShortcutBackups,
  restoreLatestShortcutBackup,
  restoreShortcutBackup,
} from "./backups.ts";
import { SteamShortcutEditor } from "./shortcut-session.ts";
import { resolveSteamUserId } from "./paths.ts";
import type {
  BinaryVdfObject,
  CreateShortcutInput,
  SteamBackup,
  SteamBackupPruneOptions,
  SteamReadOptions,
  SteamShortcut,
  SteamUserId,
  SteamUserOptions,
  SteamWriteOptions,
  UpdateShortcutInput,
  WriteResult,
} from "./types.ts";

export type ShortcutBatchEdit = (
  shortcuts: SteamShortcutEditor,
) => void | Promise<void>;

/** High-level read API for non-Steam shortcuts. */
export class SteamShortcutsApi {
  constructor(
    private readonly rootPath: string,
    private readonly userId?: SteamUserId,
    private readonly backupOnWrite = true,
    private readonly readOptions: SteamReadOptions = {},
  ) {}

  /** List non-Steam shortcuts for a user. */
  async list(options: SteamUserOptions = {}): Promise<SteamShortcut[]> {
    return await readShortcuts(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, options.userId ?? this.userId),
      this.readOptions,
    );
  }

  /** Read the raw parsed shortcuts.vdf object. */
  async raw(options: SteamUserOptions = {}): Promise<BinaryVdfObject> {
    return await readRawShortcuts(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, options.userId ?? this.userId),
    );
  }

  /** List shortcut backups for a user, newest first. */
  async listBackups(options: SteamUserOptions = {}): Promise<SteamBackup[]> {
    return await listShortcutBackups(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, options.userId ?? this.userId),
    );
  }

  /** Preview shortcut backups that would be deleted by retention options. */
  async previewBackupPrune(
    options: SteamBackupPruneOptions = {},
  ): Promise<SteamBackup[]> {
    return await previewShortcutBackupPrune(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, options.userId ?? this.userId),
      options,
    );
  }

  /** Delete shortcut backups that match retention options. */
  async pruneBackups(
    options: SteamBackupPruneOptions = {},
  ): Promise<SteamBackup[]> {
    return await pruneShortcutBackups(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, options.userId ?? this.userId),
      options,
    );
  }

  /** Restore one shortcut backup. The file it replaces is backed up first. */
  async restoreBackup(
    backupPath: string,
    options: SteamWriteOptions = {},
  ): Promise<WriteResult> {
    return await restoreShortcutBackup(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, options.userId ?? this.userId),
      backupPath,
      {
        ...this.readOptions,
        ...options,
        backup: options.backup ?? this.backupOnWrite,
      },
    );
  }

  /** Restore the newest shortcut backup. The file it replaces is backed up first. */
  async restoreLatestBackup(
    options: SteamWriteOptions = {},
  ): Promise<WriteResult> {
    return await restoreLatestShortcutBackup(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, options.userId ?? this.userId),
      {
        ...this.readOptions,
        ...options,
        backup: options.backup ?? this.backupOnWrite,
      },
    );
  }

  /** Create a shortcut and write immediately. */
  async create(
    input: CreateShortcutInput,
    options: SteamWriteOptions = {},
  ): Promise<WriteResult> {
    return await this.mutate(
      (shortcuts) => createShortcut(shortcuts, input),
      options,
    );
  }

  /** Update a shortcut and write immediately. */
  async update(
    appId: number,
    patch: UpdateShortcutInput,
    options: SteamWriteOptions = {},
  ): Promise<WriteResult> {
    return await this.mutate(
      (shortcuts) => updateShortcut(shortcuts, appId, patch),
      options,
    );
  }

  /** Delete a shortcut and write immediately. */
  async delete(
    appId: number,
    options: SteamWriteOptions = {},
  ): Promise<WriteResult> {
    return await this.mutate(
      (shortcuts) => deleteShortcut(shortcuts, appId),
      options,
    );
  }

  /** Run multiple edits in memory and write once at the end. */
  async batch(
    edit: ShortcutBatchEdit,
    options: SteamWriteOptions = {},
  ): Promise<WriteResult> {
    const editor = await this.edit(options);
    await edit(editor);
    return await editor.commit();
  }

  /** Start an explicit in-memory edit session. Only `commit()` writes it. */
  async edit(options: SteamWriteOptions = {}): Promise<SteamShortcutEditor> {
    const resolvedUserId = await resolveSteamUserId(
      this.rootPath,
      options.userId ?? this.userId,
    );
    return new SteamShortcutEditor(
      this.rootPath,
      resolvedUserId,
      await this.list({ userId: resolvedUserId }),
      {
        backup: options.backup ?? this.backupOnWrite,
        guardSteamProcess: options.guardSteamProcess,
      },
    );
  }

  private async mutate(
    update: (shortcuts: SteamShortcut[]) => SteamShortcut[],
    options: SteamWriteOptions,
  ): Promise<WriteResult> {
    return await updateShortcutsFile(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, options.userId ?? this.userId),
      update,
      {
        backup: options.backup ?? this.backupOnWrite,
        guardSteamProcess: options.guardSteamProcess,
      },
    );
  }
}
