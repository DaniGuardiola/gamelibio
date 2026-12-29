import path from "node:path";
import { readFile, unlink } from "node:fs/promises";
import { parseBinaryVdf } from "./binary-vdf.ts";
import {
  parseRawCollectionsNamespace,
  readCollectionEntries,
} from "./collections.ts";
import { SteamDataParseError } from "./errors.ts";
import { listFiles } from "./fs.ts";
import { getCollectionsPath, getShortcutsPath } from "./paths.ts";
import {
  changeUserFile,
  getBackupPath,
  replaceUserFile,
} from "./replace-file.ts";
import { readShortcutEntries } from "./shortcuts.ts";
import { reportUnreadable } from "./skipped.ts";
import type {
  BackupPruneOptions,
  SteamBackup,
  SteamReadOptions,
  SteamUserId,
  WriteOptions,
  WriteResult,
} from "./types.ts";

/** List collection backups created for a user. */
export async function listCollectionBackups(
  rootPath: string,
  userId: SteamUserId,
): Promise<SteamBackup[]> {
  return await listBackupsForPath(getCollectionsPath(rootPath, userId));
}

/** List non-Steam shortcut backups created for a user. */
export async function listShortcutBackups(
  rootPath: string,
  userId: SteamUserId,
): Promise<SteamBackup[]> {
  return await listBackupsForPath(getShortcutsPath(rootPath, userId));
}

/** Return collection backups that match retention options, without deleting them. */
export async function previewCollectionBackupPrune(
  rootPath: string,
  userId: SteamUserId,
  options: BackupPruneOptions = {},
): Promise<SteamBackup[]> {
  return selectBackupsToPrune(
    await listCollectionBackups(rootPath, userId),
    options,
  );
}

/** Delete collection backups that match retention options. */
export async function pruneCollectionBackups(
  rootPath: string,
  userId: SteamUserId,
  options: BackupPruneOptions = {},
): Promise<SteamBackup[]> {
  const filePath = getCollectionsPath(rootPath, userId);
  return await changeUserFile(rootPath, userId, filePath, async () =>
    pruneBackups(await previewCollectionBackupPrune(rootPath, userId, options)),
  );
}

/** Return shortcut backups that match retention options, without deleting them. */
export async function previewShortcutBackupPrune(
  rootPath: string,
  userId: SteamUserId,
  options: BackupPruneOptions = {},
): Promise<SteamBackup[]> {
  return selectBackupsToPrune(
    await listShortcutBackups(rootPath, userId),
    options,
  );
}

/** Delete shortcut backups that match retention options. */
export async function pruneShortcutBackups(
  rootPath: string,
  userId: SteamUserId,
  options: BackupPruneOptions = {},
): Promise<SteamBackup[]> {
  const filePath = getShortcutsPath(rootPath, userId);
  return await changeUserFile(rootPath, userId, filePath, async () =>
    pruneBackups(await previewShortcutBackupPrune(rootPath, userId, options)),
  );
}

/** Only finds the files that gamelibio named, not copies made by hand. */
async function listBackupsForPath(
  originalPath: string,
): Promise<SteamBackup[]> {
  return (await listFiles(path.dirname(originalPath)))
    .map((filePath) => ({
      path: filePath,
      originalPath,
      createdAt: parseBackupDate(filePath, originalPath),
    }))
    .filter((backup) => backup.createdAt !== undefined)
    .sort((a, b) => b.createdAt!.getTime() - a.createdAt!.getTime());
}

/**
 * Restore a collection backup over the active collection file.
 * Like other writes, it backs up the file it replaces.
 */
export async function restoreCollectionBackup(
  rootPath: string,
  userId: SteamUserId,
  backupPath: string,
  options: WriteOptions & SteamReadOptions = {},
): Promise<WriteResult> {
  const filePath = getCollectionsPath(rootPath, userId);
  return await replaceUserFile(rootPath, userId, filePath, options, () =>
    readCollectionBackup(backupPath, options),
  );
}

/** Restore the newest collection backup for a user. */
export async function restoreLatestCollectionBackup(
  rootPath: string,
  userId: SteamUserId,
  options: WriteOptions & SteamReadOptions = {},
): Promise<WriteResult> {
  const filePath = getCollectionsPath(rootPath, userId);
  return await replaceUserFile(rootPath, userId, filePath, options, async () =>
    readCollectionBackup(await getLatestBackupPath(filePath), options),
  );
}

/**
 * Restore a shortcut backup over the active shortcuts file.
 * Like other writes, it backs up the file it replaces.
 */
export async function restoreShortcutBackup(
  rootPath: string,
  userId: SteamUserId,
  backupPath: string,
  options: WriteOptions & SteamReadOptions = {},
): Promise<WriteResult> {
  const filePath = getShortcutsPath(rootPath, userId);
  return await replaceUserFile(rootPath, userId, filePath, options, () =>
    readShortcutBackup(backupPath, options),
  );
}

/** Restore the newest shortcut backup for a user. */
export async function restoreLatestShortcutBackup(
  rootPath: string,
  userId: SteamUserId,
  options: WriteOptions & SteamReadOptions = {},
): Promise<WriteResult> {
  const filePath = getShortcutsPath(rootPath, userId);
  return await replaceUserFile(rootPath, userId, filePath, options, async () =>
    readShortcutBackup(await getLatestBackupPath(filePath), options),
  );
}

async function getLatestBackupPath(originalPath: string): Promise<string> {
  const [latest] = await listBackupsForPath(originalPath);
  if (!latest) throw new Error(`No backups found for ${originalPath}`);
  return latest.path;
}

async function readCollectionBackup(
  backupPath: string,
  options: SteamReadOptions,
): Promise<Buffer> {
  const contents = await readFile(backupPath);
  const { readable, unreadable } = readCollectionEntries(
    parseRawCollectionsNamespace(contents.toString("utf8"), backupPath),
  );
  checkBackupEntries(backupPath, readable, unreadable, options);
  return contents;
}

async function readShortcutBackup(
  backupPath: string,
  options: SteamReadOptions,
): Promise<Buffer> {
  const contents = await readFile(backupPath);
  const { shortcuts, unreadable } = readShortcutEntries(
    parseBinaryVdf(contents),
  );
  checkBackupEntries(backupPath, shortcuts, unreadable, options);
  return contents;
}

/** Some damage is fine, because a backup has to bring back what the file had, but not all of it. */
function checkBackupEntries(
  backupPath: string,
  readable: unknown[],
  unreadable: Array<{ index: string; error: unknown }>,
  options: SteamReadOptions,
): void {
  if (readable.length === 0 && unreadable.length > 0) {
    throw new SteamDataParseError(`Nothing in ${backupPath} can be read`, {
      cause: unreadable[0]!.error,
    });
  }
  for (const { index, error } of unreadable) {
    reportUnreadable(`Restoring damaged entry ${index}`, error, options);
  }
}

/** Return backups that match retention options, without deleting them. */
export function selectBackupsToPrune(
  backups: SteamBackup[],
  options: BackupPruneOptions = {},
): SteamBackup[] {
  if (options.keepLatest === undefined && !options.olderThan) {
    return [];
  }

  // Not "??", because null is what JSON makes of NaN, and would delete everything.
  const { keepLatest = 0 } = options;
  if (!Number.isInteger(keepLatest) || keepLatest < 0) {
    throw new RangeError(`Invalid keepLatest: ${keepLatest}`);
  }
  if (options.olderThan && Number.isNaN(options.olderThan.getTime())) {
    throw new RangeError("Invalid olderThan date");
  }
  const olderThanMs = options.olderThan?.getTime();

  return backups.filter((backup, index) => {
    if (index < keepLatest) {
      return false;
    }

    if (olderThanMs === undefined) {
      return true;
    }

    const createdAtMs = backup.createdAt?.getTime();
    return createdAtMs !== undefined && createdAtMs < olderThanMs;
  });
}

/** Delete selected backup files and return the deleted backups. */
export async function pruneBackups(
  backups: SteamBackup[],
): Promise<SteamBackup[]> {
  for (const backup of backups) {
    await unlink(backup.path);
  }
  return backups;
}

function parseBackupDate(
  filePath: string,
  originalPath: string,
): Date | undefined {
  const stamp = filePath.slice(`${originalPath}.`.length, -".bak".length);
  const iso = stamp.replace(
    /^(\d{4}-\d{2}-\d{2}T\d{2})-(\d{2})-(\d{2})-(\d{3}Z)$/,
    "$1:$2:$3.$4",
  );
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return undefined;
  return getBackupPath(originalPath, date) === filePath ? date : undefined;
}
