import {
  createShortcut,
  deleteShortcut,
  updateShortcut,
  writeShortcuts,
} from "./shortcuts";
import type {
  CreateShortcutInput,
  SteamShortcut,
  SteamUserId,
  UpdateShortcutInput,
  WriteOptions,
  WriteResult,
} from "./types";

/** In-memory shortcut editor. Changes are written only when commit is called. */
export class SteamShortcutEditor {
  private shortcutsValue: SteamShortcut[];
  private committed = false;

  constructor(
    private readonly rootPath: string,
    private readonly userId: SteamUserId,
    shortcuts: SteamShortcut[],
    private readonly writeOptions: WriteOptions = {},
  ) {
    this.shortcutsValue = structuredClone(shortcuts);
  }

  /** Return current in-memory shortcuts. */
  shortcuts(): SteamShortcut[] {
    return this.shortcutsValue;
  }

  /** Create a shortcut in memory. */
  create(input: CreateShortcutInput): this {
    this.shortcutsValue = createShortcut(this.shortcutsValue, input);
    return this;
  }

  /** Update a shortcut in memory by app id. */
  update(appId: number, patch: UpdateShortcutInput): this {
    this.shortcutsValue = updateShortcut(this.shortcutsValue, appId, patch);
    return this;
  }

  /** Delete a shortcut in memory by app id. */
  delete(appId: number): this {
    this.shortcutsValue = deleteShortcut(this.shortcutsValue, appId);
    return this;
  }

  /** Write current in-memory shortcuts to disk. */
  async commit(options: WriteOptions = {}): Promise<WriteResult> {
    const result = await writeShortcuts(this.rootPath, this.userId, this.shortcutsValue, {
      ...this.writeOptions,
      ...options,
    });
    this.committed = true;
    return result;
  }

  /** Commit automatically when used with `await using`. */
  async [Symbol.asyncDispose](): Promise<void> {
    if (!this.committed) {
      await this.commit();
    }
  }
}
