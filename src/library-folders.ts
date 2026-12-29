import { readdir } from "node:fs/promises";
import path from "node:path";
import { SteamDataParseError } from "./errors.ts";
import { pathExists, readTextFile } from "./fs.ts";
import { normalizeSteamPath } from "./path-normalize.ts";
import { getLibraryFoldersPath } from "./paths.ts";
import { reportUnreadable } from "./skipped.ts";
import type {
  InstalledSteamApp,
  SteamLibraryFolder,
  SteamReadOptions,
  VdfObject,
} from "./types.ts";
import { asVdfObject, parseVdf } from "./vdf.ts";

/** Read Steam library folders from steamapps/libraryfolders.vdf. */
export async function readLibraryFolders(
  rootPath: string,
): Promise<SteamLibraryFolder[]> {
  const filePath = getLibraryFoldersPath(rootPath);
  const root = parseVdf(await readTextFile(filePath));
  return parseLibraryFolders(root, rootPath);
}

/** Convert parsed libraryfolders.vdf data into typed library folder objects. */
export function parseLibraryFolders(
  root: VdfObject,
  rootPath = "",
): SteamLibraryFolder[] {
  const foldersRoot = asVdfObject(root.libraryfolders);
  if (!foldersRoot) {
    throw new SteamDataParseError('Missing "libraryfolders" VDF root');
  }

  return Object.entries(foldersRoot)
    .filter(([key, value]) => /^\d+$/.test(key) && typeof value === "object")
    .map(([key, value]) => {
      const raw = value as VdfObject;
      const apps = asVdfObject(raw.apps) ?? {};
      const steamPath = stringValue(raw.path);

      return {
        index: Number(key),
        path: normalizeSteamPath(steamPath, rootPath),
        steamPath,
        label: stringValue(raw.label),
        contentId: optionalString(raw.contentid),
        totalSize: optionalBigInt(raw.totalsize),
        apps: Object.fromEntries(
          Object.entries(apps)
            .filter(([, size]) => typeof size === "string")
            .map(([appId, size]) => [appId, BigInt(size as string)]),
        ),
        raw,
      };
    })
    .sort((a, b) => a.index - b.index);
}

/**
 * Read installed app manifests from every known Steam library folder.
 * Manifests that can't be read are skipped and reported.
 */
export async function readInstalledApps(
  rootPath: string,
  options: SteamReadOptions = {},
): Promise<InstalledSteamApp[]> {
  const libraries = await readLibraryFolders(rootPath);
  const apps = await Promise.all(
    libraries.map((library) => readInstalledAppsInLibrary(library, options)),
  );
  return apps.flat().sort((a, b) => a.appId - b.appId);
}

async function readInstalledAppsInLibrary(
  library: SteamLibraryFolder,
  options: SteamReadOptions,
): Promise<InstalledSteamApp[]> {
  const steamAppsPath = path.join(library.path, "steamapps");
  if (!(await pathExists(steamAppsPath))) return [];

  const entries = await readdir(steamAppsPath, { withFileTypes: true });
  const apps = await Promise.all(
    entries
      .filter(
        (entry) => entry.isFile() && /^appmanifest_\d+\.acf$/.test(entry.name),
      )
      .map(async (entry) => {
        const manifestPath = path.join(steamAppsPath, entry.name);
        try {
          const app = await readAppManifest(manifestPath, library.path);
          if (!app) throw new SteamDataParseError('Missing "AppState"');
          return app;
        } catch (error) {
          reportUnreadable(`Skipped ${manifestPath}`, error, options);
          return undefined;
        }
      }),
  );
  return apps.filter((app) => app !== undefined);
}

/** Read one appmanifest_<appid>.acf file. */
export async function readAppManifest(
  manifestPath: string,
  libraryPath: string = path.dirname(path.dirname(manifestPath)),
): Promise<InstalledSteamApp | undefined> {
  const root = parseVdf(await readTextFile(manifestPath));
  const appState = asVdfObject(root.AppState);
  if (!appState) return undefined;

  const appId = Number(appState.appid);
  if (!Number.isInteger(appId)) {
    throw new SteamDataParseError(`Invalid appid in ${manifestPath}`);
  }

  return {
    appId,
    name: stringValue(appState.name),
    installDir: optionalString(appState.installdir),
    libraryPath,
    manifestPath,
    sizeOnDisk: optionalBigInt(appState.SizeOnDisk),
    lastUpdated: optionalDate(appState.LastUpdated),
    lastPlayed: optionalDate(appState.LastPlayed),
    raw: appState,
  };
}

function stringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function optionalBigInt(value: unknown): bigint | undefined {
  return typeof value === "string" && /^\d+$/.test(value)
    ? BigInt(value)
    : undefined;
}

function optionalDate(value: unknown): Date | undefined {
  if (typeof value !== "string" || !/^\d+$/.test(value) || value === "0")
    return undefined;
  return new Date(Number(value) * 1000);
}
