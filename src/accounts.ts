import path from "node:path";
import { pathExists, readTextFile } from "./fs.ts";
import {
  getCollectionsPath,
  isSteamUserId,
  listSteamUserIds,
} from "./paths.ts";
import type { SteamAccount, SteamUserId, VdfObject } from "./types.ts";
import { asVdfObject, parseVdf } from "./vdf.ts";

const STEAM_ID64_BASE = 76561197960265728n;

/** Return the loginusers.vdf path for a Steam root. */
export function getLoginUsersPath(rootPath: string): string {
  return path.join(rootPath, "config", "loginusers.vdf");
}

/** Convert a SteamID64 to the local userdata account id. */
export function steamId64ToUserId(steamId64: string): SteamUserId {
  return String(BigInt(steamId64) - STEAM_ID64_BASE);
}

/** Convert a local userdata account id to SteamID64. */
export function userIdToSteamId64(userId: SteamUserId): string {
  return String(BigInt(userId) + STEAM_ID64_BASE);
}

/** Read known Steam accounts by combining userdata folders with loginusers.vdf metadata. */
export async function readSteamAccounts(
  rootPath: string,
): Promise<SteamAccount[]> {
  const userIds = await listSteamUserIds(rootPath);
  const loginUsers = await readLoginUsers(rootPath);

  const accountsByUserId = new Map<SteamUserId, SteamAccount>();

  for (const userId of userIds) {
    accountsByUserId.set(userId, {
      userId,
      steamId64: userIdToSteamId64(userId),
      mostRecent: false,
      hasCollections: await pathExists(getCollectionsPath(rootPath, userId)),
    });
  }

  for (const [steamId64, raw] of Object.entries(loginUsers)) {
    const userId = steamId64ToUserId(steamId64);
    if (!isSteamUserId(userId)) continue;
    const existing = accountsByUserId.get(userId);

    accountsByUserId.set(userId, {
      userId,
      steamId64,
      accountName: stringValue(raw.AccountName),
      personaName: stringValue(raw.PersonaName),
      mostRecent: raw.MostRecent === "1",
      hasCollections:
        existing?.hasCollections ??
        (await pathExists(getCollectionsPath(rootPath, userId))),
      raw,
    });
  }

  return Array.from(accountsByUserId.values()).sort((a, b) => {
    if (a.mostRecent !== b.mostRecent) return a.mostRecent ? -1 : 1;
    return Number(a.userId) - Number(b.userId);
  });
}

/** Parse loginusers.vdf into a SteamID64 keyed object. */
export function parseLoginUsers(root: VdfObject): Record<string, VdfObject> {
  const users = asVdfObject(root.users) ?? {};

  return Object.fromEntries(
    Object.entries(users).filter((entry): entry is [string, VdfObject] => {
      return /^\d+$/.test(entry[0]) && typeof entry[1] === "object";
    }),
  );
}

async function readLoginUsers(
  rootPath: string,
): Promise<Record<string, VdfObject>> {
  const loginUsersPath = getLoginUsersPath(rootPath);
  if (!(await pathExists(loginUsersPath))) return {};
  return parseLoginUsers(parseVdf(await readTextFile(loginUsersPath)));
}

function stringValue(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}
