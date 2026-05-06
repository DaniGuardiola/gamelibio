import { readFile } from "node:fs/promises";
import { SteamDataParseError } from "./errors";
import { createTimestampedBackup, pathExists, writeBinaryFileAtomic } from "./fs";
import { parseBinaryVdf, stringifyBinaryVdf } from "./binary-vdf";
import { getShortcutsPath } from "./paths";
import { assertSteamClosed } from "./process";
import type {
  BinaryVdfObject,
  BinaryVdfValue,
  CreateShortcutInput,
  SteamShortcut,
  SteamUserId,
  UpdateShortcutInput,
  WriteOptions,
  WriteResult,
} from "./types";

/** Read non-Steam shortcuts for a user. Missing shortcuts files return an empty list. */
export async function readShortcuts(
  rootPath: string,
  userId: SteamUserId,
): Promise<SteamShortcut[]> {
  const shortcutsPath = getShortcutsPath(rootPath, userId);
  if (!(await pathExists(shortcutsPath))) return [];
  return parseShortcutsBuffer(await readFile(shortcutsPath));
}

/** Read the raw parsed shortcuts.vdf object for advanced callers. */
export async function readRawShortcuts(
  rootPath: string,
  userId: SteamUserId,
): Promise<BinaryVdfObject> {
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

/** Serialize shortcut objects into a shortcuts.vdf buffer. */
export function stringifyShortcuts(shortcuts: SteamShortcut[]): Uint8Array {
  return stringifyBinaryVdf(shortcutsToRaw(shortcuts));
}

/** Write non-Steam shortcuts to disk, creating a backup unless disabled. */
export async function writeShortcuts(
  rootPath: string,
  userId: SteamUserId,
  shortcuts: SteamShortcut[],
  options: WriteOptions = {},
): Promise<WriteResult> {
  const shortcutsPath = getShortcutsPath(rootPath, userId);
  if (options.guardSteamProcess !== false) await assertSteamClosed();
  const backupPath =
    options.backup === false || !(await pathExists(shortcutsPath))
      ? undefined
      : await createTimestampedBackup(shortcutsPath);
  await writeBinaryFileAtomic(shortcutsPath, stringifyShortcuts(shortcuts));
  return { path: shortcutsPath, backupPath };
}

/** Create a shortcut in memory. */
export function createShortcut(
  shortcuts: SteamShortcut[],
  input: CreateShortcutInput,
): SteamShortcut[] {
  const appId = input.appId ?? createShortcutAppId(input.exe, input.appName);
  if (shortcuts.some((shortcut) => shortcut.appId === appId)) {
    throw new SteamDataParseError(`Shortcut already exists: ${appId}`);
  }
  return normalizeShortcutIndexes([...shortcuts, shortcutFromInput(input, appId)]);
}

/** Update a shortcut in memory by app id. */
export function updateShortcut(
  shortcuts: SteamShortcut[],
  appId: number,
  patch: UpdateShortcutInput,
): SteamShortcut[] {
  let found = false;
  const next = shortcuts.map((shortcut) => {
    if (shortcut.appId !== appId) return shortcut;
    found = true;
    return shortcutFromInput({ ...shortcutToInput(shortcut), ...patch }, appId);
  });
  if (!found) throw new SteamDataParseError(`Shortcut not found: ${appId}`);
  return normalizeShortcutIndexes(next);
}

/** Delete a shortcut in memory by app id. */
export function deleteShortcut(shortcuts: SteamShortcut[], appId: number): SteamShortcut[] {
  const next = shortcuts.filter((shortcut) => shortcut.appId !== appId);
  if (next.length === shortcuts.length)
    throw new SteamDataParseError(`Shortcut not found: ${appId}`);
  return normalizeShortcutIndexes(next);
}

/** Generate Steam's signed 32-bit shortcut app id from executable and name. */
export function createShortcutAppId(exe: string, appName: string): number {
  return toSignedInt32((crc32(`${exe}${appName}`) | 0x80000000) >>> 0);
}

function shortcutsToRaw(shortcuts: SteamShortcut[]): BinaryVdfObject {
  const root: BinaryVdfObject = {};
  normalizeShortcutIndexes(shortcuts).forEach((shortcut, index) => {
    root[String(index)] = shortcutToRaw({ ...shortcut, index });
  });
  return { shortcuts: root };
}

function shortcutToRaw(shortcut: Omit<SteamShortcut, "raw"> | SteamShortcut): BinaryVdfObject {
  const previousRaw = hasRawShortcutData(shortcut) ? shortcut.raw : {};
  const tags: BinaryVdfObject = {};
  shortcut.tags.forEach((tag, index) => {
    tags[String(index)] = tag;
  });
  return {
    ...previousRaw,
    appid: shortcut.appId,
    AppName: shortcut.appName,
    Exe: shortcut.exe,
    StartDir: shortcut.startDir,
    icon: shortcut.icon,
    ShortcutPath: shortcut.shortcutPath,
    LaunchOptions: shortcut.launchOptions,
    IsHidden: rawBooleanValue(previousRaw, "IsHidden", shortcut.hidden),
    AllowDesktopConfig: rawBooleanValue(
      previousRaw,
      "AllowDesktopConfig",
      shortcut.allowDesktopConfig,
    ),
    AllowOverlay: rawBooleanValue(previousRaw, "AllowOverlay", shortcut.allowOverlay),
    openvr: rawBooleanValue(previousRaw, "openvr", shortcut.openVr),
    Devkit: rawBooleanValue(previousRaw, "Devkit", shortcut.devkit),
    DevkitGameID: shortcut.devkitGameId ?? "",
    DevkitOverrideAppID: shortcut.devkitOverrideAppId ?? 0,
    LastPlayTime: shortcut.lastPlayTime ? Math.floor(shortcut.lastPlayTime.getTime() / 1000) : 0,
    tags,
  };
}

function shortcutFromInput(input: CreateShortcutInput, appId: number): SteamShortcut {
  const shortcut = {
    index: 0,
    appId,
    appName: input.appName,
    exe: input.exe,
    startDir: input.startDir ?? "",
    icon: input.icon ?? "",
    shortcutPath: input.shortcutPath ?? "",
    launchOptions: input.launchOptions ?? "",
    hidden: input.hidden ?? false,
    allowDesktopConfig: input.allowDesktopConfig ?? true,
    allowOverlay: input.allowOverlay ?? true,
    openVr: input.openVr ?? false,
    devkit: input.devkit ?? false,
    devkitGameId: input.devkitGameId,
    devkitOverrideAppId: input.devkitOverrideAppId,
    lastPlayTime: input.lastPlayTime,
    tags: input.tags ?? [],
  };
  return { ...shortcut, raw: shortcutToRaw(shortcut) };
}

function shortcutToInput(shortcut: SteamShortcut): CreateShortcutInput {
  return {
    appId: shortcut.appId,
    appName: shortcut.appName,
    exe: shortcut.exe,
    startDir: shortcut.startDir,
    icon: shortcut.icon,
    shortcutPath: shortcut.shortcutPath,
    launchOptions: shortcut.launchOptions,
    hidden: shortcut.hidden,
    allowDesktopConfig: shortcut.allowDesktopConfig,
    allowOverlay: shortcut.allowOverlay,
    openVr: shortcut.openVr,
    devkit: shortcut.devkit,
    devkitGameId: shortcut.devkitGameId,
    devkitOverrideAppId: shortcut.devkitOverrideAppId,
    lastPlayTime: shortcut.lastPlayTime,
    tags: shortcut.tags,
  };
}

function normalizeShortcutIndexes(shortcuts: SteamShortcut[]): SteamShortcut[] {
  return shortcuts.map((shortcut, index) => ({
    ...shortcut,
    index,
    raw: shortcutToRaw({ ...shortcut, index }),
  }));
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
  return getNumber(object, key) !== 0;
}

function asObject(value: BinaryVdfValue | undefined, key: string): BinaryVdfObject {
  if (isObject(value)) return value;
  throw new SteamDataParseError(`Expected ${key} to be an object`);
}

function isObject(value: BinaryVdfValue | undefined): value is BinaryVdfObject {
  return typeof value === "object" && value !== null;
}

function hasRawShortcutData(
  shortcut: Omit<SteamShortcut, "raw"> | SteamShortcut,
): shortcut is SteamShortcut {
  return "raw" in shortcut && isObject(shortcut.raw);
}

function rawBooleanValue(raw: BinaryVdfObject, key: string, value: boolean): number {
  const rawValue = raw[key];
  if (typeof rawValue === "number" && (rawValue !== 0) === value) return rawValue;
  return value ? 1 : 0;
}

function crc32(input: string): number {
  let crc = 0xffffffff;
  for (const byte of new TextEncoder().encode(input)) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function toSignedInt32(value: number): number {
  return value > 0x7fffffff ? value - 0x100000000 : value;
}
