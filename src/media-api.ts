import {
  readRecordings,
  readRecordingsForApp,
  readScreenshots,
  readScreenshotsForApp,
} from "./media.ts";
import { resolveSteamUserId } from "./paths.ts";
import type {
  SteamAppId,
  SteamRecording,
  SteamScreenshot,
  SteamUserId,
  SteamUserOptions,
} from "./types.ts";

/** High-level read API for local Steam media. */
export class SteamMediaApi {
  constructor(
    private readonly rootPath: string,
    private readonly userId?: SteamUserId,
  ) {}

  /** List screenshots across all apps for a user. */
  async screenshots(
    options: SteamUserOptions = {},
  ): Promise<SteamScreenshot[]> {
    return await readScreenshots(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, options.userId ?? this.userId),
    );
  }

  /** List screenshots for one app and user. */
  async screenshotsForApp(
    appId: SteamAppId,
    options: SteamUserOptions = {},
  ): Promise<SteamScreenshot[]> {
    return await readScreenshotsForApp(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, options.userId ?? this.userId),
      appId,
    );
  }

  /** List game recordings across all apps for a user. */
  async recordings(options: SteamUserOptions = {}): Promise<SteamRecording[]> {
    return await readRecordings(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, options.userId ?? this.userId),
    );
  }

  /** List game recordings for one app and user. */
  async recordingsForApp(
    appId: SteamAppId,
    options: SteamUserOptions = {},
  ): Promise<SteamRecording[]> {
    return await readRecordingsForApp(
      this.rootPath,
      await resolveSteamUserId(this.rootPath, options.userId ?? this.userId),
      appId,
    );
  }
}
