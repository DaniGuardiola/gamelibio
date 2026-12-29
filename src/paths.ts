import { readdir } from "node:fs/promises";
import path from "node:path";
import { SteamDataNotFoundError } from "./errors.ts";
import { isDirectory, pathExists } from "./fs.ts";
import type { SteamUserId } from "./types.ts";

/** Return the libraryfolders.vdf path for a Steam root. */
export function getLibraryFoldersPath(rootPath: string): string {
  return path.join(rootPath, "steamapps", "libraryfolders.vdf");
}

/** Return the userdata directory path for a Steam root. */
export function getUserDataPath(rootPath: string): string {
  return path.join(rootPath, "userdata");
}

/** Accounts have a folder in userdata named after their number. "0" is not an account. */
export function isSteamUserId(userId: string): boolean {
  return /^[1-9]\d*$/.test(userId);
}

function assertSteamUserId(userId: string): void {
  if (!isSteamUserId(userId)) {
    throw new SteamDataNotFoundError(`Not a Steam user id: "${userId}"`);
  }
}

/** Every path of a user is made here, so an id can't lead anywhere else. */
function getUserPath(
  rootPath: string,
  userId: SteamUserId,
  ...segments: string[]
): string {
  assertSteamUserId(userId);
  return path.join(getUserDataPath(rootPath), userId, ...segments);
}

/** Return the Steam Cloud remote media directory for a user. */
export function getRemoteMediaPath(
  rootPath: string,
  userId: SteamUserId,
): string {
  return getUserPath(rootPath, userId, "760", "remote");
}

/** Return the screenshots directory for one app and user. */
export function getScreenshotsPath(
  rootPath: string,
  userId: SteamUserId,
  appId: number,
): string {
  return path.join(
    getRemoteMediaPath(rootPath, userId),
    String(appId),
    "screenshots",
  );
}

/** Return the screenshot thumbnails directory for one app and user. */
export function getScreenshotThumbnailsPath(
  rootPath: string,
  userId: SteamUserId,
  appId: number,
): string {
  return path.join(getScreenshotsPath(rootPath, userId, appId), "thumbnails");
}

/** Return the Steam game recordings directory for a user. */
export function getGameRecordingsPath(
  rootPath: string,
  userId: SteamUserId,
): string {
  return getUserPath(rootPath, userId, "gamerecordings");
}

/** Return the Steam game recording timelines directory for a user. */
export function getGameRecordingTimelinesPath(
  rootPath: string,
  userId: SteamUserId,
): string {
  return path.join(getGameRecordingsPath(rootPath, userId), "timelines");
}

/** Return the Steam game recording video directory for a user. */
export function getGameRecordingVideosPath(
  rootPath: string,
  userId: SteamUserId,
): string {
  return path.join(getGameRecordingsPath(rootPath, userId), "video");
}

/** Return the modern collection cloudstorage file path for a user. */
export function getCollectionsPath(
  rootPath: string,
  userId: SteamUserId,
): string {
  return getUserPath(
    rootPath,
    userId,
    "config",
    "cloudstorage",
    "cloud-storage-namespace-1.json",
  );
}

/** Return the non-Steam shortcuts.vdf path for a user. */
export function getShortcutsPath(
  rootPath: string,
  userId: SteamUserId,
): string {
  return getUserPath(rootPath, userId, "config", "shortcuts.vdf");
}

/** Return the per-user Steam library cache directory path. */
export function getLibraryCachePath(
  rootPath: string,
  userId: SteamUserId,
): string {
  return getUserPath(rootPath, userId, "config", "librarycache");
}

/** Return the per-app Steam library cache JSON path for a user. */
export function getLibraryCacheAppPath(
  rootPath: string,
  userId: SteamUserId,
  appId: number,
): string {
  return path.join(getLibraryCachePath(rootPath, userId), `${appId}.json`);
}

/** Return the global achievement progress cache JSON path for a user. */
export function getAchievementProgressPath(
  rootPath: string,
  userId: SteamUserId,
): string {
  return path.join(
    getLibraryCachePath(rootPath, userId),
    "achievement_progress.json",
  );
}

/** Return the root app artwork cache directory path. */
export function getArtworkCachePath(rootPath: string): string {
  return path.join(rootPath, "appcache", "librarycache");
}

/** Return the artwork cache directory path for one app. */
export function getArtworkCacheAppPath(
  rootPath: string,
  appId: number,
): string {
  return path.join(getArtworkCachePath(rootPath), String(appId));
}

/** List numeric Steam user ids found under userdata. */
export async function listSteamUserIds(
  rootPath: string,
): Promise<SteamUserId[]> {
  const userDataPath = getUserDataPath(rootPath);
  const entries = await readdir(userDataPath, { withFileTypes: true });

  return entries
    .filter((entry) => entry.isDirectory() && isSteamUserId(entry.name))
    .map((entry) => entry.name)
    .sort((a, b) => Number(a) - Number(b));
}

/** Throw when a user has no folder under userdata, which usually means a wrong id. */
export async function assertSteamUserExists(
  rootPath: string,
  userId: SteamUserId,
): Promise<void> {
  if (!(await isDirectory(getUserPath(rootPath, userId)))) {
    throw new SteamDataNotFoundError(
      `Steam user ${userId} not found under ${getUserDataPath(rootPath)}`,
    );
  }
}

/**
 * Resolve a user id, or throw when no single safe default exists.
 * With several users, the default is the only one with collections.
 */
export async function resolveSteamUserId(
  rootPath: string,
  userId?: SteamUserId,
): Promise<SteamUserId> {
  if (userId !== undefined) {
    assertSteamUserId(userId);
    return userId;
  }

  const userIds = await listSteamUserIds(rootPath);
  if (userIds.length === 0) {
    throw new SteamDataNotFoundError(
      `No Steam users found under ${getUserDataPath(rootPath)}`,
    );
  }
  if (userIds.length === 1) return userIds[0]!;

  const withCollections: SteamUserId[] = [];
  for (const candidate of userIds) {
    if (await pathExists(getCollectionsPath(rootPath, candidate))) {
      withCollections.push(candidate);
    }
  }
  if (withCollections.length === 1) return withCollections[0]!;

  throw new SteamDataNotFoundError(
    `Multiple Steam users found: ${userIds.join(", ")}. Pass userId explicitly.`,
  );
}
