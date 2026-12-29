import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { SteamDataParseError } from "./errors.ts";
import { pathExists } from "./fs.ts";
import {
  getAchievementProgressPath,
  getLibraryCacheAppPath,
  getLibraryCachePath,
} from "./paths.ts";
import { reportUnreadable } from "./skipped.ts";
import type {
  SteamAchievementProgress,
  SteamAppId,
  SteamCachedAchievement,
  SteamLibraryCacheEntry,
  SteamLibraryCacheNamespace,
  SteamReadOptions,
  SteamUserId,
} from "./types.ts";

/**
 * Read all per-app library cache entries for a user.
 * Entries that can't be read are skipped and reported.
 */
export async function readLibraryCache(
  rootPath: string,
  userId: SteamUserId,
  options: SteamReadOptions = {},
): Promise<SteamLibraryCacheEntry[]> {
  const cachePath = getLibraryCachePath(rootPath, userId);
  if (!(await pathExists(cachePath))) return [];

  const entries = await readdir(cachePath, { withFileTypes: true });
  const appIds = entries
    .filter((entry) => entry.isFile() && /^\d+\.json$/.test(entry.name))
    .map((entry) => Number(path.basename(entry.name, ".json")))
    .sort((left, right) => left - right);

  const cache = await Promise.all(
    appIds.map(async (appId) => {
      try {
        return await readLibraryCacheApp(rootPath, userId, appId);
      } catch (error) {
        const filePath = getLibraryCacheAppPath(rootPath, userId, appId);
        reportUnreadable(`Skipped ${filePath}`, error, options);
        return undefined;
      }
    }),
  );
  return cache.filter((entry) => entry !== undefined);
}

/** Read one per-app library cache entry for a user. Missing files return undefined. */
export async function readLibraryCacheApp(
  rootPath: string,
  userId: SteamUserId,
  appId: SteamAppId,
): Promise<SteamLibraryCacheEntry | undefined> {
  const cachePath = getLibraryCacheAppPath(rootPath, userId, appId);
  if (!(await pathExists(cachePath))) return undefined;
  return parseLibraryCacheApp(
    appId,
    cachePath,
    await readFile(cachePath, "utf8"),
  );
}

/** Read global achievement progress cache for a user. */
export async function readAchievementProgress(
  rootPath: string,
  userId: SteamUserId,
): Promise<SteamAchievementProgress[]> {
  const progressPath = getAchievementProgressPath(rootPath, userId);
  if (!(await pathExists(progressPath))) return [];
  return parseAchievementProgress(await readFile(progressPath, "utf8"));
}

/** Parse one per-app library cache JSON file. */
export function parseLibraryCacheApp(
  appId: SteamAppId,
  filePath: string,
  contents: string,
): SteamLibraryCacheEntry {
  const raw = parseCacheNamespace(contents);
  const achievements = readAchievementsSection(raw);

  return {
    appId,
    path: filePath,
    achievements,
    raw,
  };
}

/** Parse global achievement progress JSON. */
export function parseAchievementProgress(
  contents: string,
): SteamAchievementProgress[] {
  const raw = parseJsonObject(contents, "achievement progress cache");
  const mapCache = raw.mapCache;
  if (!Array.isArray(mapCache)) return [];

  const progress = mapCache
    .map((entry) => {
      if (
        !Array.isArray(entry) ||
        entry.length < 2 ||
        typeof entry[0] !== "number" ||
        !isRecord(entry[1])
      ) {
        return undefined;
      }
      const value = entry[1];
      const appId = getNumber(value, "appid", entry[0]);
      const cacheTime = getOptionalNumber(value, "cache_time");
      const result: SteamAchievementProgress = {
        appId,
        unlocked: getNumber(value, "unlocked", 0),
        total: getNumber(value, "total", 0),
        percentage: getNumber(value, "percentage", 0),
        allUnlocked: getBoolean(value, "all_unlocked", false),
        raw: value,
      };
      const vetted = getOptionalBoolean(value, "vetted");
      if (cacheTime) result.cacheTime = new Date(cacheTime * 1000);
      if (vetted !== undefined) result.vetted = vetted;
      return result;
    })
    .filter((entry): entry is SteamAchievementProgress => entry !== undefined);

  return progress.sort((left, right) => left.appId - right.appId);
}

function parseCacheNamespace(contents: string): SteamLibraryCacheNamespace {
  const value = parseJson(contents, "library cache");
  if (!Array.isArray(value))
    throw new SteamDataParseError("Expected library cache to be an array");
  return value as SteamLibraryCacheNamespace;
}

function readAchievementsSection(
  raw: SteamLibraryCacheNamespace,
): SteamLibraryCacheEntry["achievements"] {
  const section = raw.find(([key]) => key === "achievements")?.[1];
  const data = isRecord(section) && isRecord(section.data) ? section.data : {};

  return {
    total: getNumber(data, "nTotal", 0),
    achieved: getNumber(data, "nAchieved", 0),
    highlighted: readAchievementList(data.vecHighlight),
    unachieved: readAchievementList(data.vecUnachieved),
    achievedHidden: readAchievementList(data.vecAchievedHidden),
  };
}

function readAchievementList(value: unknown): SteamCachedAchievement[] {
  if (!Array.isArray(value)) return [];

  return value.filter(isRecord).map((achievement) => {
    const unlockedAt = getOptionalNumber(achievement, "rtUnlocked");
    const parsed: SteamCachedAchievement = {
      id: getString(achievement, "strID", ""),
      name: getOptionalString(achievement, "strName"),
      description: getOptionalString(achievement, "strDescription"),
      image: getOptionalString(achievement, "strImage"),
      achieved: getBoolean(achievement, "bAchieved", false),
      hidden: getBoolean(achievement, "bHidden", false),
      globalPercent: getOptionalNumber(achievement, "flAchieved"),
      minProgress: getOptionalNumber(achievement, "flMinProgress"),
      currentProgress: getOptionalNumber(achievement, "flCurrentProgress"),
      maxProgress: getOptionalNumber(achievement, "flMaxProgress"),
      raw: achievement,
    };
    if (unlockedAt) parsed.unlockedAt = new Date(unlockedAt * 1000);
    return parsed;
  });
}

function parseJsonObject(
  contents: string,
  label: string,
): Record<string, unknown> {
  const value = parseJson(contents, label);
  if (!isRecord(value))
    throw new SteamDataParseError(`Expected ${label} to be an object`);
  return value;
}

function parseJson(contents: string, label: string): unknown {
  try {
    return JSON.parse(contents);
  } catch (error) {
    throw new SteamDataParseError(
      `Failed to parse ${label}: ${(error as Error).message}`,
    );
  }
}

function getString(
  object: Record<string, unknown>,
  key: string,
  fallback: string,
): string {
  const value = object[key];
  return typeof value === "string" ? value : fallback;
}

function getOptionalString(
  object: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = object[key];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function getNumber(
  object: Record<string, unknown>,
  key: string,
  fallback: number,
): number {
  const value = object[key];
  return typeof value === "number" ? value : fallback;
}

function getOptionalNumber(
  object: Record<string, unknown>,
  key: string,
): number | undefined {
  const value = object[key];
  return typeof value === "number" ? value : undefined;
}

function getBoolean(
  object: Record<string, unknown>,
  key: string,
  fallback: boolean,
): boolean {
  const value = object[key];
  return typeof value === "boolean" ? value : fallback;
}

function getOptionalBoolean(
  object: Record<string, unknown>,
  key: string,
): boolean | undefined {
  const value = object[key];
  return typeof value === "boolean" ? value : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
