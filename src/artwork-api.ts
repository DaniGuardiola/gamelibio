import { readArtwork, readArtworkForApp } from "./artwork.ts";
import type { SteamAppId, SteamArtworkPaths } from "./types.ts";

/** High-level read API for Steam's cached app artwork paths. */
export class SteamArtworkApi {
  constructor(private readonly rootPath: string) {}

  /** Read cached artwork paths for all apps. */
  async list(): Promise<SteamArtworkPaths[]> {
    return await readArtwork(this.rootPath);
  }

  /** Read cached artwork paths for one app. */
  async app(appId: SteamAppId): Promise<SteamArtworkPaths> {
    return await readArtworkForApp(this.rootPath, appId);
  }
}
