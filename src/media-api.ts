import {
  readRecordings,
  readRecordingsForApp,
  readScreenshots,
  readScreenshotsForApp,
} from "./media";
import { resolveSteamUserId } from "./paths";
import type { SteamAppId, SteamRecording, SteamScreenshot, SteamUserId } from "./types";

/** High-level read API for local Steam media. */
export class SteamMediaApi {
  constructor(
    private readonly rootPath: string,
    private readonly userId?: SteamUserId,
  ) {}

  /** List screenshots across all apps for a user. */
  async screenshots(userId = this.userId): Promise<SteamScreenshot[]> {
    return await readScreenshots(this.rootPath, await resolveSteamUserId(this.rootPath, userId));
  }

  /** List screenshots for one app and user. */
  async screenshotsForApp(appId: SteamAppId, userId = this.userId): Promise<SteamScreenshot[]> {
    return await readScreenshotsForApp(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, userId),
      appId,
    );
  }

  /** List game recordings across all apps for a user. */
  async recordings(userId = this.userId): Promise<SteamRecording[]> {
    return await readRecordings(this.rootPath, await resolveSteamUserId(this.rootPath, userId));
  }

  /** List game recordings for one app and user. */
  async recordingsForApp(appId: SteamAppId, userId = this.userId): Promise<SteamRecording[]> {
    return await readRecordingsForApp(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, userId),
      appId,
    );
  }
}
