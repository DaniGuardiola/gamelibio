import { readdir } from "node:fs/promises";
import path from "node:path";
import { listFiles, pathExists } from "./fs";
import { getRemoteMediaPath, getScreenshotsPath, getScreenshotThumbnailsPath } from "./paths";
import type { SteamAppId, SteamScreenshot, SteamUserId } from "./types";

/** Read Steam screenshots for all apps found under userdata/<userId>/760/remote. */
export async function readScreenshots(rootPath: string, userId: SteamUserId): Promise<SteamScreenshot[]> {
  const remotePath = getRemoteMediaPath(rootPath, userId);
  if (!(await pathExists(remotePath))) return [];

  const entries = await readdir(remotePath, { withFileTypes: true });
  const appIds = entries
    .filter((entry) => entry.isDirectory() && /^\d+$/.test(entry.name))
    .map((entry) => Number(entry.name))
    .sort((left, right) => left - right);

  const screenshots = await Promise.all(appIds.map((appId) => readScreenshotsForApp(rootPath, userId, appId)));
  return screenshots.flat().sort(compareScreenshots);
}

/** Read Steam screenshots for one app. */
export async function readScreenshotsForApp(
  rootPath: string,
  userId: SteamUserId,
  appId: SteamAppId,
): Promise<SteamScreenshot[]> {
  const screenshotsPath = getScreenshotsPath(rootPath, userId, appId);
  const thumbnailPath = getScreenshotThumbnailsPath(rootPath, userId, appId);
  const files = (await listFiles(screenshotsPath)).filter((filePath) => path.extname(filePath).toLowerCase() === ".jpg");
  const thumbnails = new Set((await listFiles(thumbnailPath)).map((filePath) => path.basename(filePath)));

  return files
    .map((filePath) => {
      const fileName = path.basename(filePath);
      return {
        appId,
        path: filePath,
        thumbnailPath: thumbnails.has(fileName) ? path.join(thumbnailPath, fileName) : undefined,
        fileName,
        createdAt: parseSteamScreenshotDate(fileName),
      };
    })
    .sort(compareScreenshots);
}

/** Parse Steam screenshot filenames like 20260503150717_1.jpg. */
export function parseSteamScreenshotDate(fileName: string): Date | undefined {
  const match = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})_\d+\.jpg$/i.exec(fileName);
  if (!match) return undefined;
  const [, year, month, day, hour, minute, second] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second)));
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function compareScreenshots(left: SteamScreenshot, right: SteamScreenshot): number {
  return (right.createdAt?.getTime() ?? 0) - (left.createdAt?.getTime() ?? 0) || left.path.localeCompare(right.path);
}
