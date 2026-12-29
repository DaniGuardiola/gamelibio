import { readdir } from "node:fs/promises";
import path from "node:path";
import { listFiles, pathExists } from "./fs.ts";
import { getArtworkCacheAppPath, getArtworkCachePath } from "./paths.ts";
import type { SteamAppId, SteamArtworkPaths } from "./types.ts";

/** Read cached artwork paths for all apps with appcache/librarycache entries. */
export async function readArtwork(
  rootPath: string,
): Promise<SteamArtworkPaths[]> {
  const cachePath = getArtworkCachePath(rootPath);
  if (!(await pathExists(cachePath))) return [];

  const entries = await readdir(cachePath, { withFileTypes: true });
  const appIds = entries
    .filter((entry) => entry.isDirectory() && /^\d+$/.test(entry.name))
    .map((entry) => Number(entry.name))
    .sort((left, right) => left - right);

  return await Promise.all(
    appIds.map((appId) => readArtworkForApp(rootPath, appId)),
  );
}

/** Read cached artwork paths for one app. Missing directories return an empty shape. */
export async function readArtworkForApp(
  rootPath: string,
  appId: SteamAppId,
): Promise<SteamArtworkPaths> {
  const directoryPath = getArtworkCacheAppPath(rootPath, appId);
  const files = (await listFiles(directoryPath)).sort();
  return parseArtworkPaths(appId, directoryPath, files);
}

/** Convert a list of artwork file paths into named artwork slots. */
export function parseArtworkPaths(
  appId: SteamAppId,
  directoryPath: string,
  files: string[],
): SteamArtworkPaths {
  const byName = new Map(
    files.map((filePath) => [path.basename(filePath), filePath]),
  );
  const known = new Set([
    "header.jpg",
    "library_header.jpg",
    "library_600x900.jpg",
    "library_hero.jpg",
    "library_hero_blur.jpg",
    "logo.png",
  ]);

  return {
    appId,
    directoryPath,
    header: byName.get("header.jpg"),
    libraryHeader: byName.get("library_header.jpg"),
    capsule: byName.get("library_600x900.jpg"),
    hero: byName.get("library_hero.jpg"),
    heroBlur: byName.get("library_hero_blur.jpg"),
    logo: byName.get("logo.png"),
    customImages: files.filter(
      (filePath) => !known.has(path.basename(filePath)),
    ),
    files,
  };
}
