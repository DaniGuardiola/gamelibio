import os from "node:os";
import path from "node:path";
import { SteamDataNotFoundError } from "./errors";
import { pathExists } from "./fs";
import { getLibraryFoldersPath, getUserDataPath } from "./paths";
import type { SteamDiscoveryOptions } from "./types";

/** Return likely Steam root paths for the current machine. */
export function getDefaultSteamRootCandidates(homeDirectory = os.homedir()): string[] {
  const candidates = [
    path.join(homeDirectory, ".steam", "steam"),
    path.join(homeDirectory, ".local", "share", "Steam"),
    path.join(homeDirectory, "Library", "Application Support", "Steam"),
    "/Applications/Steam.app/Contents/MacOS",
    "/mnt/c/Program Files (x86)/Steam",
    "/mnt/c/Program Files/Steam",
    "C:\\Program Files (x86)\\Steam",
    "C:\\Program Files\\Steam",
  ];

  return Array.from(new Set(candidates));
}

/** Find Steam roots that look usable for library/userdata reads. */
export async function findSteamRoots(options: SteamDiscoveryOptions = {}): Promise<string[]> {
  const candidates = options.candidates ?? getDefaultSteamRootCandidates();
  const roots: string[] = [];

  for (const candidate of candidates) {
    if (await isSteamRoot(candidate)) {
      roots.push(candidate);
    }
  }

  return Array.from(new Set(roots));
}

/** Find one Steam root, or throw if none/multiple are found. */
export async function findSteamRoot(options: SteamDiscoveryOptions = {}): Promise<string> {
  const roots = await findSteamRoots(options);

  if (roots.length === 1 && roots[0]) return roots[0];
  if (roots.length > 1) {
    throw new SteamDataNotFoundError(
      `Multiple Steam roots found: ${roots.join(", ")}. Pass rootPath explicitly.`,
    );
  }

  throw new SteamDataNotFoundError("No Steam root found. Pass rootPath explicitly.");
}

async function isSteamRoot(candidate: string): Promise<boolean> {
  return (
    (await pathExists(getLibraryFoldersPath(candidate))) &&
    (await pathExists(getUserDataPath(candidate)))
  );
}
