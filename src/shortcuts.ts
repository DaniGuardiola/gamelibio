import { SteamDataParseError } from "./errors.ts";
import { readFileIfExists } from "./fs.ts";
import {
  parseBinaryVdf,
  parseBinaryVdfToEdit,
  stringifyBinaryVdf,
  toInt32,
} from "./binary-vdf.ts";
import { getShortcutsPath } from "./paths.ts";
import { replaceUserFile } from "./replace-file.ts";
import { reportUnreadable } from "./skipped.ts";
import type {
  BinaryVdfObject,
  BinaryVdfValue,
  CreateShortcutInput,
  SteamReadOptions,
  SteamShortcut,
  SteamUserId,
  UpdateShortcutInput,
  WriteOptions,
  WriteResult,
} from "./types.ts";

/**
 * Read non-Steam shortcuts for a user. Missing shortcuts files return an empty list.
 * Shortcuts that can't be read are skipped and reported.
 */
export async function readShortcuts(
  rootPath: string,
  userId: SteamUserId,
  options: SteamReadOptions = {},
): Promise<SteamShortcut[]> {
  const contents = await readFileIfExists(getShortcutsPath(rootPath, userId));
  return contents ? parseShortcutsBuffer(contents, options) : [];
}

/** Read the raw parsed shortcuts.vdf object for advanced callers. */
export async function readRawShortcuts(
  rootPath: string,
  userId: SteamUserId,
): Promise<BinaryVdfObject> {
  const contents = await readFileIfExists(getShortcutsPath(rootPath, userId));
  return contents ? parseBinaryVdf(contents) : { shortcuts: {} };
}

/** Parse a shortcuts.vdf buffer into clean shortcut objects. */
export function parseShortcutsBuffer(
  input: Uint8Array,
  options: SteamReadOptions = {},
): SteamShortcut[] {
  return parseShortcuts(parseBinaryVdf(input), options);
}

/**
 * Parse the raw binary VDF object from shortcuts.vdf into clean shortcut objects.
 * Shortcuts that can't be read are skipped and reported.
 */
export function parseShortcuts(
  root: BinaryVdfObject,
  options: SteamReadOptions = {},
): SteamShortcut[] {
  const { shortcuts, unreadable } = readShortcutEntries(root);
  for (const { index, error } of unreadable) {
    reportUnreadable(`Skipped shortcut ${index}`, error, options);
  }
  return shortcuts;
}

interface UnreadableEntry {
  index: string;
  value: BinaryVdfValue;
  error: unknown;
}

/** Split a parsed shortcuts.vdf into shortcuts and the entries that can't be read. */
export function readShortcutEntries(root: BinaryVdfObject): {
  shortcuts: SteamShortcut[];
  unreadable: UnreadableEntry[];
} {
  const shortcuts: SteamShortcut[] = [];
  const unreadable: UnreadableEntry[] = [];
  const entries = asObject(getField(root, "shortcuts"), "shortcuts");

  for (const [index, value] of Object.entries(entries)) {
    try {
      shortcuts.push(parseShortcut(Number(index), asObject(value, index)));
    } catch (error) {
      unreadable.push({ index, value, error });
    }
  }

  shortcuts.sort((left, right) => left.index - right.index);
  return { shortcuts, unreadable };
}

function parseShortcut(index: number, raw: BinaryVdfObject): SteamShortcut {
  const lastPlayTime = getNumber(raw, "LastPlayTime", 0);

  return {
    index,
    appId: getNumber(raw, "appid"),
    appName: getString(raw, "AppName"),
    exe: getString(raw, "Exe"),
    startDir: getString(raw, "StartDir", ""),
    icon: getString(raw, "icon", ""),
    shortcutPath: getString(raw, "ShortcutPath", ""),
    launchOptions: getString(raw, "LaunchOptions", ""),
    hidden: getBoolean(raw, "IsHidden", false),
    allowDesktopConfig: getBoolean(raw, "AllowDesktopConfig", true),
    allowOverlay: getBoolean(raw, "AllowOverlay", true),
    openVr: getBoolean(raw, "openvr", false),
    devkit: getBoolean(raw, "Devkit", false),
    devkitGameId: getString(raw, "DevkitGameID", "") || undefined,
    devkitOverrideAppId: getNumber(raw, "DevkitOverrideAppID", 0) || undefined,
    lastPlayTime:
      lastPlayTime === 0 ? undefined : new Date(lastPlayTime * 1000),
    tags: readTags(getField(raw, "tags")),
    raw,
  };
}

/** Serialize shortcut objects into a shortcuts.vdf buffer. */
export function stringifyShortcuts(shortcuts: SteamShortcut[]): Uint8Array {
  return stringifyBinaryVdf({ shortcuts: shortcutsToRaw(shortcuts) });
}

/**
 * Write non-Steam shortcuts to disk, creating a backup unless disabled.
 * Shortcuts in the current file that can't be read are kept.
 */
export async function writeShortcuts(
  rootPath: string,
  userId: SteamUserId,
  shortcuts: SteamShortcut[],
  options: WriteOptions = {},
): Promise<WriteResult> {
  return await updateShortcutsFile(rootPath, userId, () => shortcuts, options);
}

/** Change a user's shortcuts file based on what it contains when it's written. */
export async function updateShortcutsFile(
  rootPath: string,
  userId: SteamUserId,
  update: (shortcuts: SteamShortcut[]) => SteamShortcut[],
  options: WriteOptions,
): Promise<WriteResult> {
  const filePath = getShortcutsPath(rootPath, userId);
  return await replaceUserFile(
    rootPath,
    userId,
    filePath,
    options,
    (current) => {
      const root = current ? parseBinaryVdfToEdit(current) : { shortcuts: {} };
      const { shortcuts, unreadable } = readShortcutEntries(root);
      return stringifyBinaryVdf({
        ...root,
        [findKey(root, "shortcuts")!]: shortcutsToRaw(
          update(shortcuts),
          unreadable,
        ),
      });
    },
  );
}

/** Create a shortcut in memory. */
export function createShortcut(
  shortcuts: SteamShortcut[],
  input: CreateShortcutInput,
): SteamShortcut[] {
  const appId = toInt32(
    input.appId ?? createShortcutAppId(input.exe, input.appName),
  );
  if (shortcuts.some((shortcut) => shortcut.appId === appId)) {
    throw new SteamDataParseError(`Shortcut already exists: ${appId}`);
  }
  return normalizeShortcutIndexes([
    ...shortcuts,
    shortcutFromInput(input, appId),
  ]);
}

/** Update a shortcut in memory by app id. */
export function updateShortcut(
  shortcuts: SteamShortcut[],
  appId: number,
  patch: UpdateShortcutInput,
): SteamShortcut[] {
  const found = findShortcut(shortcuts, appId);
  return normalizeShortcutIndexes(
    shortcuts.map((shortcut) =>
      shortcut === found
        ? shortcutFromInput({ ...found, ...patch }, found.appId, found.raw)
        : shortcut,
    ),
  );
}

/** Delete a shortcut in memory by app id. */
export function deleteShortcut(
  shortcuts: SteamShortcut[],
  appId: number,
): SteamShortcut[] {
  const found = findShortcut(shortcuts, appId);
  return normalizeShortcutIndexes(
    shortcuts.filter((shortcut) => shortcut !== found),
  );
}

function findShortcut(
  shortcuts: SteamShortcut[],
  appId: number,
): SteamShortcut {
  const signedAppId = toInt32(appId);
  const [found, other] = shortcuts.filter(
    (shortcut) => shortcut.appId === signedAppId,
  );
  if (!found) throw new SteamDataParseError(`Shortcut not found: ${appId}`);
  if (other) {
    throw new SteamDataParseError(`Several shortcuts have the id ${appId}`);
  }
  return found;
}

/** Generate Steam's signed 32-bit shortcut app id from executable and name. */
export function createShortcutAppId(exe: string, appName: string): number {
  return crc32(`${exe}${appName}`) | 0x80000000;
}

function shortcutsToRaw(
  shortcuts: SteamShortcut[],
  unreadable: UnreadableEntry[] = [],
): BinaryVdfObject {
  const root: BinaryVdfObject = {};
  for (const { index, raw } of normalizeShortcutIndexes(shortcuts)) {
    root[index] = raw;
  }
  for (const [offset, { value }] of unreadable.entries()) {
    root[shortcuts.length + offset] = value;
  }
  return root;
}

function shortcutToRaw(
  shortcut: Omit<SteamShortcut, "raw">,
  previousRaw: BinaryVdfObject,
): BinaryVdfObject {
  const fields: BinaryVdfObject = {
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
    AllowOverlay: rawBooleanValue(
      previousRaw,
      "AllowOverlay",
      shortcut.allowOverlay,
    ),
    openvr: rawBooleanValue(previousRaw, "openvr", shortcut.openVr),
    Devkit: rawBooleanValue(previousRaw, "Devkit", shortcut.devkit),
    DevkitGameID: shortcut.devkitGameId ?? "",
    DevkitOverrideAppID: shortcut.devkitOverrideAppId ?? 0,
    LastPlayTime: shortcut.lastPlayTime
      ? Math.floor(shortcut.lastPlayTime.getTime() / 1000)
      : 0,
    tags: Object.fromEntries(shortcut.tags.entries()),
  };

  const raw = { ...previousRaw };
  for (const [name, value] of Object.entries(fields)) {
    raw[findKey(raw, name) ?? name] = value;
  }
  return raw;
}

function shortcutFromInput(
  input: CreateShortcutInput,
  appId: number,
  previousRaw: BinaryVdfObject = {},
): SteamShortcut {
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
    tags: [...(input.tags ?? [])],
  };
  return { ...shortcut, raw: shortcutToRaw(shortcut, previousRaw) };
}

function normalizeShortcutIndexes(shortcuts: SteamShortcut[]): SteamShortcut[] {
  return shortcuts.map((shortcut, index) => ({
    ...shortcut,
    index,
    raw: shortcutToRaw(shortcut, shortcut.raw),
  }));
}

function readTags(value: BinaryVdfValue | undefined): string[] {
  if (!value || !isObject(value)) return [];

  return Object.entries(value)
    .filter(([, tag]) => typeof tag === "string")
    .sort(([left], [right]) => Number(left) - Number(right))
    .map(([, tag]) => tag as string);
}

/** Steam ignores the case of field names, and not every version writes the same one. */
function findKey(object: BinaryVdfObject, name: string): string | undefined {
  if (name in object) return name;
  const lowerCaseName = name.toLowerCase();
  return Object.keys(object).find((key) => key.toLowerCase() === lowerCaseName);
}

function getField(
  object: BinaryVdfObject,
  name: string,
): BinaryVdfValue | undefined {
  const key = findKey(object, name);
  return key === undefined ? undefined : object[key];
}

function getString(
  object: BinaryVdfObject,
  name: string,
  fallback?: string,
): string {
  const value = getField(object, name) ?? fallback;
  if (typeof value === "string") return value;
  throw new SteamDataParseError(`Expected ${name} to be a string`);
}

function getNumber(
  object: BinaryVdfObject,
  name: string,
  fallback?: number,
): number {
  const value = getField(object, name) ?? fallback;
  if (typeof value === "number") return value;
  throw new SteamDataParseError(`Expected ${name} to be a number`);
}

function getBoolean(
  object: BinaryVdfObject,
  name: string,
  fallback: boolean,
): boolean {
  return getNumber(object, name, Number(fallback)) !== 0;
}

function asObject(
  value: BinaryVdfValue | undefined,
  key: string,
): BinaryVdfObject {
  if (isObject(value)) return value;
  throw new SteamDataParseError(`Expected ${key} to be an object`);
}

function isObject(value: BinaryVdfValue | undefined): value is BinaryVdfObject {
  return typeof value === "object" && value !== null;
}

function rawBooleanValue(
  raw: BinaryVdfObject,
  key: string,
  value: boolean,
): number {
  const rawValue = getField(raw, key);
  if (typeof rawValue === "number" && (rawValue !== 0) === value)
    return rawValue;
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
