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
  BinaryVdfObject,
  CreateShortcutInput,
  SteamBackup,
  SteamBackupPruneOptions,
  SteamShortcut,
  SteamUserId,
  SteamUserOptions,
  SteamWriteOptions,
  UpdateShortcutInput,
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
  async list(options: SteamUserOptions = {}): Promise<SteamShortcut[]> {
    return await readShortcuts(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, options.userId ?? this.userId),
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
  async previewBackupPrune(options: SteamBackupPruneOptions = {}): Promise<SteamBackup[]> {
    return await previewShortcutBackupPrune(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, options.userId ?? this.userId),
      options,
    );
  }

  /** Delete shortcut backups that match retention options. */
  async pruneBackups(options: SteamBackupPruneOptions = {}): Promise<SteamBackup[]> {
    return await pruneShortcutBackups(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, options.userId ?? this.userId),
      options,
    );
  }

  /** Restore one shortcut backup. */
  async restoreBackup(backupPath: string, options: SteamUserOptions = {}): Promise<WriteResult> {
    return await restoreShortcutBackup(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, options.userId ?? this.userId),
      backupPath,
    );
  }

  /** Restore the newest shortcut backup. */
  async restoreLatestBackup(options: SteamUserOptions = {}): Promise<WriteResult> {
    return await restoreLatestShortcutBackup(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, options.userId ?? this.userId),
    );
  }

  /** Create a shortcut and write immediately. */
  async create(input: CreateShortcutInput, options: SteamWriteOptions = {}): Promise<WriteResult> {
    return await this.mutate((shortcuts) => createShortcut(shortcuts, input), options);
  }

  /** Update a shortcut and write immediately. */
  async update(
    appId: number,
    patch: UpdateShortcutInput,
    options: SteamWriteOptions = {},
  ): Promise<WriteResult> {
    return await this.mutate((shortcuts) => updateShortcut(shortcuts, appId, patch), options);
  }

  /** Delete a shortcut and write immediately. */
  async delete(appId: number, options: SteamWriteOptions = {}): Promise<WriteResult> {
    return await this.mutate((shortcuts) => deleteShortcut(shortcuts, appId), options);
  }

  /** Run multiple edits in memory and write once at the end. */
  async batch(edit: ShortcutBatchEdit, options: SteamWriteOptions = {}): Promise<WriteResult> {
    const editor = await this.edit(options);
    await edit(editor);
    return await editor.commit();
  }

  /** Start an explicit in-memory edit session. Compatible with `await using`. */
  async edit(options: SteamWriteOptions = {}): Promise<SteamShortcutEditor> {
    const resolvedUserId = await resolveSteamUserId(this.rootPath, options.userId ?? this.userId);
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
    const resolvedUserId = await resolveSteamUserId(this.rootPath, options.userId ?? this.userId);
    return await writeShortcuts(
      this.rootPath,
      resolvedUserId,
      update(await this.list({ userId: resolvedUserId })),
      {
        backup: options.backup ?? this.backupOnWrite,
        guardSteamProcess: options.guardSteamProcess,
      },
    );
  }
}
