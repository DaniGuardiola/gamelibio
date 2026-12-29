import { getShortcutsPath } from "./paths.ts";
import {
  createShortcut,
  deleteShortcut,
  updateShortcut,
  updateShortcutsFile,
} from "./shortcuts.ts";
import { StagedEdits } from "./staged-edits.ts";
import type {
  CreateShortcutInput,
  DeepReadonly,
  SteamShortcut,
  SteamUserId,
  UpdateShortcutInput,
  WriteOptions,
  WriteResult,
} from "./types.ts";

/** In-memory shortcut editor. Changes are written only when commit is called. */
export class SteamShortcutEditor {
  private readonly staged: StagedEdits<SteamShortcut[]>;

  constructor(
    private readonly rootPath: string,
    private readonly userId: SteamUserId,
    shortcuts: SteamShortcut[],
    private readonly writeOptions: WriteOptions = {},
  ) {
    this.staged = new StagedEdits(shortcuts);
  }

  /** Return current in-memory shortcuts, frozen. */
  shortcuts(): DeepReadonly<SteamShortcut[]> {
    return this.staged.current;
  }

  /** Create a shortcut in memory. */
  create(input: CreateShortcutInput): this {
    const shortcut = structuredClone(input);
    this.staged.add((shortcuts) => createShortcut(shortcuts, shortcut));
    return this;
  }

  /** Update a shortcut in memory by app id. */
  update(appId: number, patch: UpdateShortcutInput): this {
    const changes = structuredClone(patch);
    this.staged.add((shortcuts) => updateShortcut(shortcuts, appId, changes));
    return this;
  }

  /** Delete a shortcut in memory by app id. */
  delete(appId: number): this {
    this.staged.add((shortcuts) => deleteShortcut(shortcuts, appId));
    return this;
  }

  /** Write the staged changes to disk. Without changes, nothing is written. */
  async commit(options: WriteOptions = {}): Promise<WriteResult> {
    return await this.staged.commit(
      getShortcutsPath(this.rootPath, this.userId),
      (update) =>
        updateShortcutsFile(this.rootPath, this.userId, update, {
          ...this.writeOptions,
          ...options,
        }),
    );
  }
}
