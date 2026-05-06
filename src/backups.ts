import path from "node:path";
import { copyFileToPath, listFiles } from "./fs";
import { getCollectionsPath, getShortcutsPath } from "./paths";
import type { SteamBackup, SteamUserId, WriteResult } from "./types";

/** List collection backups created for a user. */
export async function listCollectionBackups(rootPath: string, userId: SteamUserId): Promise<SteamBackup[]> {
  return await listBackupsForPath(getCollectionsPath(rootPath, userId));
}

/** List non-Steam shortcut backups created for a user. */
export async function listShortcutBackups(rootPath: string, userId: SteamUserId): Promise<SteamBackup[]> {
  return await listBackupsForPath(getShortcutsPath(rootPath, userId));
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
export async function restoreCollectionBackup(rootPath: string, userId: SteamUserId, backupPath: string): Promise<WriteResult> {
  const originalPath = getCollectionsPath(rootPath, userId);
  await copyFileToPath(backupPath, originalPath);
  return { path: originalPath, backupPath };
}

/** Restore the newest collection backup for a user. */
export async function restoreLatestCollectionBackup(rootPath: string, userId: SteamUserId): Promise<WriteResult> {
  const [latest] = await listCollectionBackups(rootPath, userId);
  if (!latest) {
    throw new Error(`No collection backups found for user ${userId}`);
  }
  return await restoreCollectionBackup(rootPath, userId, latest.path);
}

/** Restore a shortcut backup over the active shortcuts file. */
export async function restoreShortcutBackup(rootPath: string, userId: SteamUserId, backupPath: string): Promise<WriteResult> {
  const originalPath = getShortcutsPath(rootPath, userId);
  await copyFileToPath(backupPath, originalPath);
  return { path: originalPath, backupPath };
}

/** Restore the newest shortcut backup for a user. */
export async function restoreLatestShortcutBackup(rootPath: string, userId: SteamUserId): Promise<WriteResult> {
  const [latest] = await listShortcutBackups(rootPath, userId);
  if (!latest) {
    throw new Error(`No shortcut backups found for user ${userId}`);
  }
  return await restoreShortcutBackup(rootPath, userId, latest.path);
}

function parseBackupDate(filePath: string, originalPath: string): Date | undefined {
  const backupName = path.basename(filePath);
  const prefix = `${path.basename(originalPath)}.`;
  const stamp = backupName.slice(prefix.length, -".bak".length);
  const iso = stamp.replace(
    /^(\d{4}-\d{2}-\d{2}T\d{2})-(\d{2})-(\d{2})-(\d{3}Z)$/,
    "$1:$2:$3.$4",
  );
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? undefined : date;
}
