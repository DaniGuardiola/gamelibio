import path from "node:path";
import { unlink } from "node:fs/promises";
import { copyFileToPath, listFiles } from "./fs";
import { getCollectionsPath, getShortcutsPath } from "./paths";
import type { BackupPruneOptions, SteamBackup, SteamUserId, WriteResult } from "./types";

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
  return selectBackupsToPrune(await listCollectionBackups(rootPath, userId), options);
}

/** Delete collection backups that match retention options. */
export async function pruneCollectionBackups(
  rootPath: string,
  userId: SteamUserId,
  options: BackupPruneOptions = {},
): Promise<SteamBackup[]> {
  return await pruneBackups(await previewCollectionBackupPrune(rootPath, userId, options));
}

/** Return shortcut backups that match retention options, without deleting them. */
export async function previewShortcutBackupPrune(
  rootPath: string,
  userId: SteamUserId,
  options: BackupPruneOptions = {},
): Promise<SteamBackup[]> {
  return selectBackupsToPrune(await listShortcutBackups(rootPath, userId), options);
}

/** Delete shortcut backups that match retention options. */
export async function pruneShortcutBackups(
  rootPath: string,
  userId: SteamUserId,
  options: BackupPruneOptions = {},
): Promise<SteamBackup[]> {
  return await pruneBackups(await previewShortcutBackupPrune(rootPath, userId, options));
}

async function listBackupsForPath(originalPath: string): Promise<SteamBackup[]> {
  const directory = path.dirname(originalPath);
  const prefix = `${path.basename(originalPath)}.`;

  return (await listFiles(directory))
    .filter((filePath) => path.basename(filePath).startsWith(prefix) && filePath.endsWith(".bak"))
    .map((filePath) => ({
      path: filePath,
      originalPath,
      createdAt: parseBackupDate(filePath, originalPath),
    }))
    .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
}

/** Restore a collection backup over the active collection file. */
export async function restoreCollectionBackup(
  rootPath: string,
  userId: SteamUserId,
  backupPath: string,
): Promise<WriteResult> {
  const originalPath = getCollectionsPath(rootPath, userId);
  await copyFileToPath(backupPath, originalPath);
  return { path: originalPath, backupPath };
}

/** Restore the newest collection backup for a user. */
export async function restoreLatestCollectionBackup(
  rootPath: string,
  userId: SteamUserId,
): Promise<WriteResult> {
  const [latest] = await listCollectionBackups(rootPath, userId);
  if (!latest) {
    throw new Error(`No collection backups found for user ${userId}`);
  }
  return await restoreCollectionBackup(rootPath, userId, latest.path);
}

/** Restore a shortcut backup over the active shortcuts file. */
export async function restoreShortcutBackup(
  rootPath: string,
  userId: SteamUserId,
  backupPath: string,
): Promise<WriteResult> {
  const originalPath = getShortcutsPath(rootPath, userId);
  await copyFileToPath(backupPath, originalPath);
  return { path: originalPath, backupPath };
}

/** Restore the newest shortcut backup for a user. */
export async function restoreLatestShortcutBackup(
  rootPath: string,
  userId: SteamUserId,
): Promise<WriteResult> {
  const [latest] = await listShortcutBackups(rootPath, userId);
  if (!latest) {
    throw new Error(`No shortcut backups found for user ${userId}`);
  }
  return await restoreShortcutBackup(rootPath, userId, latest.path);
}

/** Return backups that match retention options, without deleting them. */
export function selectBackupsToPrune(
  backups: SteamBackup[],
  options: BackupPruneOptions = {},
): SteamBackup[] {
  if (options.keepLatest === undefined && options.olderThan === undefined) {
    return [];
  }

  const keepLatest = options.keepLatest ?? 0;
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
export async function pruneBackups(backups: SteamBackup[]): Promise<SteamBackup[]> {
  for (const backup of backups) {
    await unlink(backup.path);
  }
  return backups;
}

function parseBackupDate(filePath: string, originalPath: string): Date | undefined {
  const backupName = path.basename(filePath);
  const prefix = `${path.basename(originalPath)}.`;
  const stamp = backupName.slice(prefix.length, -".bak".length);
  const iso = stamp.replace(/^(\d{4}-\d{2}-\d{2}T\d{2})-(\d{2})-(\d{2})-(\d{3}Z)$/, "$1:$2:$3.$4");
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? undefined : date;
}
