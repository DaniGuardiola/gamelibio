import { readAchievementProgress, readLibraryCache, readLibraryCacheApp } from "./library-cache";
import { resolveSteamUserId } from "./paths";
import type {
  SteamAchievementProgress,
  SteamAppId,
  SteamLibraryCacheEntry,
  SteamUserId,
} from "./types";

/** High-level read API for Steam's per-user library cache. */
export class SteamLibraryCacheApi {
  constructor(
    private readonly rootPath: string,
    private readonly userId?: SteamUserId,
  ) {}

  /** Read all per-app library cache entries for a user. */
  async list(userId = this.userId): Promise<SteamLibraryCacheEntry[]> {
    return await readLibraryCache(this.rootPath, await resolveSteamUserId(this.rootPath, userId));
  }

  /** Read one per-app library cache entry for a user. */
  async app(appId: SteamAppId, userId = this.userId): Promise<SteamLibraryCacheEntry | undefined> {
    return await readLibraryCacheApp(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, userId),
      appId,
    );
  }

  /** Read global achievement progress cache for a user. */
  async achievementProgress(userId = this.userId): Promise<SteamAchievementProgress[]> {
    return await readAchievementProgress(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, userId),
    );
  }
}
