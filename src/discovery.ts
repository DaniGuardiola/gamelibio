import { realpath } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { SteamDataNotFoundError } from "./errors.ts";
import { pathExists } from "./fs.ts";
import { getLibraryFoldersPath, getUserDataPath } from "./paths.ts";
import type { SteamDiscoveryOptions } from "./types.ts";

/** Return likely Steam root paths for the current machine. */
export function getDefaultSteamRootCandidates(
  homeDirectory: string = os.homedir(),
): string[] {
  const candidates = [
    path.join(homeDirectory, ".steam", "steam"),
    path.join(homeDirectory, ".local", "share", "Steam"),
    path.join(
      homeDirectory,
      ".var/app/com.valvesoftware.Steam/.local/share/Steam",
    ),
    path.join(homeDirectory, "snap/steam/common/.local/share/Steam"),
    path.join(homeDirectory, "Library", "Application Support", "Steam"),
    "/Applications/Steam.app/Contents/MacOS",
    "/mnt/c/Program Files (x86)/Steam",
    "/mnt/c/Program Files/Steam",
    "C:\\Program Files (x86)\\Steam",
    "C:\\Program Files\\Steam",
  ];

  return Array.from(new Set(candidates));
}

/**
 * Find Steam roots that look usable for library/userdata reads.
 * Candidates that lead to the same directory, such as symlinks, count once.
 */
export async function findSteamRoots(
  options: SteamDiscoveryOptions = {},
): Promise<string[]> {
  const candidates = options.candidates ?? getDefaultSteamRootCandidates();
  const rootsByRealPath = new Map<string, string>();

  for (const candidate of candidates) {
    if (!(await isSteamRoot(candidate))) continue;
    const realPath = await realpath(candidate);
    if (!rootsByRealPath.has(realPath)) {
      rootsByRealPath.set(realPath, candidate);
    }
  }

  return Array.from(rootsByRealPath.values());
}

/** Find one Steam root, or throw if none/multiple are found. */
export async function findSteamRoot(
  options: SteamDiscoveryOptions = {},
): Promise<string> {
  const roots = await findSteamRoots(options);

  if (roots.length === 1 && roots[0]) return roots[0];
  if (roots.length > 1) {
    throw new SteamDataNotFoundError(
      `Multiple Steam roots found: ${roots.join(", ")}. Pass rootPath explicitly.`,
    );
  }

  throw new SteamDataNotFoundError(
    "No Steam root found. Pass rootPath explicitly.",
  );
}

async function isSteamRoot(candidate: string): Promise<boolean> {
  return (
    (await pathExists(getLibraryFoldersPath(candidate))) &&
    (await pathExists(getUserDataPath(candidate)))
  );
}
