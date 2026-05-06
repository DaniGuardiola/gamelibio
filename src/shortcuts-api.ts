import { readRawShortcuts, readShortcuts } from "./shortcuts";
import { resolveSteamUserId } from "./paths";
import type { BinaryVdfObject, SteamShortcut, SteamUserId } from "./types";

/** High-level read API for non-Steam shortcuts. */
export class SteamShortcutsApi {
  constructor(
    private readonly rootPath: string,
    private readonly userId?: SteamUserId,
  ) {}

  /** List non-Steam shortcuts for a user. */
  async list(userId = this.userId): Promise<SteamShortcut[]> {
    return await readShortcuts(this.rootPath, await resolveSteamUserId(this.rootPath, userId));
  }

  /** Read the raw parsed shortcuts.vdf object. */
  async raw(userId = this.userId): Promise<BinaryVdfObject> {
    return await readRawShortcuts(this.rootPath, await resolveSteamUserId(this.rootPath, userId));
  }
}
