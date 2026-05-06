import { readFile } from "node:fs/promises";
import { SteamDataParseError } from "./errors";
import { pathExists } from "./fs";
import { parseBinaryVdf } from "./binary-vdf";
import { getShortcutsPath } from "./paths";
import type { BinaryVdfObject, BinaryVdfValue, SteamShortcut, SteamUserId } from "./types";

/** Read non-Steam shortcuts for a user. Missing shortcuts files return an empty list. */
export async function readShortcuts(rootPath: string, userId: SteamUserId): Promise<SteamShortcut[]> {
  const shortcutsPath = getShortcutsPath(rootPath, userId);
  if (!(await pathExists(shortcutsPath))) return [];
  return parseShortcutsBuffer(await readFile(shortcutsPath));
}

/** Read the raw parsed shortcuts.vdf object for advanced callers. */
export async function readRawShortcuts(rootPath: string, userId: SteamUserId): Promise<BinaryVdfObject> {
  const shortcutsPath = getShortcutsPath(rootPath, userId);
  if (!(await pathExists(shortcutsPath))) return { shortcuts: {} };
  return parseBinaryVdf(await readFile(shortcutsPath));
}

/** Parse a shortcuts.vdf buffer into clean shortcut objects. */
export function parseShortcutsBuffer(input: Uint8Array): SteamShortcut[] {
  return parseShortcuts(parseBinaryVdf(input));
}

/** Parse the raw binary VDF object from shortcuts.vdf into clean shortcut objects. */
export function parseShortcuts(root: BinaryVdfObject): SteamShortcut[] {
  const shortcuts = asObject(root.shortcuts, "shortcuts");

  return Object.entries(shortcuts)
    .filter(([, value]) => isObject(value))
    .sort(([left], [right]) => Number(left) - Number(right))
    .map(([index, value]) => {
      const raw = asObject(value, index);
      const lastPlayTime = getNumber(raw, "LastPlayTime");
      const devkitOverrideAppId = getNumber(raw, "DevkitOverrideAppID");

      return {
        index: Number(index),
        appId: getNumber(raw, "appid"),
        appName: getString(raw, "AppName"),
        exe: getString(raw, "Exe"),
        startDir: getString(raw, "StartDir"),
        icon: getString(raw, "icon"),
        shortcutPath: getString(raw, "ShortcutPath"),
        launchOptions: getString(raw, "LaunchOptions"),
        hidden: getBoolean(raw, "IsHidden"),
        allowDesktopConfig: getBoolean(raw, "AllowDesktopConfig"),
        allowOverlay: getBoolean(raw, "AllowOverlay"),
        openVr: getBoolean(raw, "openvr"),
        devkit: getBoolean(raw, "Devkit"),
        devkitGameId: getOptionalString(raw, "DevkitGameID"),
        devkitOverrideAppId: devkitOverrideAppId === 0 ? undefined : devkitOverrideAppId,
        lastPlayTime: lastPlayTime === 0 ? undefined : new Date(lastPlayTime * 1000),
        tags: readTags(raw.tags),
        raw,
      };
    });
}

function readTags(value: BinaryVdfValue | undefined): string[] {
  if (!value || !isObject(value)) return [];

  return Object.entries(value)
    .filter(([, tag]) => typeof tag === "string")
    .sort(([left], [right]) => Number(left) - Number(right))
    .map(([, tag]) => tag as string);
}

function getString(object: BinaryVdfObject, key: string): string {
  const value = object[key];
  if (typeof value === "string") return value;
  throw new SteamDataParseError(`Expected shortcuts.${key} to be a string`);
}

function getOptionalString(object: BinaryVdfObject, key: string): string | undefined {
  const value = object[key];
  if (value === undefined || value === "") return undefined;
  if (typeof value === "string") return value;
  throw new SteamDataParseError(`Expected shortcuts.${key} to be a string`);
}

function getNumber(object: BinaryVdfObject, key: string): number {
  const value = object[key];
  if (typeof value === "number") return value;
  throw new SteamDataParseError(`Expected shortcuts.${key} to be a number`);
}

function getBoolean(object: BinaryVdfObject, key: string): boolean {
  return getNumber(object, key) === 1;
}

function asObject(value: BinaryVdfValue | undefined, key: string): BinaryVdfObject {
  if (isObject(value)) return value;
  throw new SteamDataParseError(`Expected ${key} to be an object`);
}

function isObject(value: BinaryVdfValue | undefined): value is BinaryVdfObject {
  return typeof value === "object" && value !== null;
}
