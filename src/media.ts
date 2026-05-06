import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { listFiles, pathExists } from "./fs";
import {
  getGameRecordingTimelinesPath,
  getGameRecordingVideosPath,
  getRemoteMediaPath,
  getScreenshotsPath,
  getScreenshotThumbnailsPath,
} from "./paths";
import type { SteamAppId, SteamRecording, SteamScreenshot, SteamUserId } from "./types";

/** Read Steam screenshots for all apps found under userdata/<userId>/760/remote. */
export async function readScreenshots(
  rootPath: string,
  userId: SteamUserId,
): Promise<SteamScreenshot[]> {
  const remotePath = getRemoteMediaPath(rootPath, userId);
  if (!(await pathExists(remotePath))) return [];

  const entries = await readdir(remotePath, { withFileTypes: true });
  const appIds = entries
    .filter((entry) => entry.isDirectory() && /^\d+$/.test(entry.name))
    .map((entry) => Number(entry.name))
    .sort((left, right) => left - right);

  const screenshots = await Promise.all(
    appIds.map((appId) => readScreenshotsForApp(rootPath, userId, appId)),
  );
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
  const files = (await listFiles(screenshotsPath)).filter(
    (filePath) => path.extname(filePath).toLowerCase() === ".jpg",
  );
  const thumbnails = new Set(
    (await listFiles(thumbnailPath)).map((filePath) => path.basename(filePath)),
  );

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
  const date = new Date(
    Date.UTC(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hour),
      Number(minute),
      Number(second),
    ),
  );
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** Read Steam game recordings for all apps found under userdata/<userId>/gamerecordings. */
export async function readRecordings(
  rootPath: string,
  userId: SteamUserId,
): Promise<SteamRecording[]> {
  const timelinePath = getGameRecordingTimelinesPath(rootPath, userId);
  if (!(await pathExists(timelinePath))) return [];

  const timelineFiles = (await listFiles(timelinePath)).filter(
    (filePath) => path.extname(filePath).toLowerCase() === ".json",
  );
  const videoDirectories = await readRecordingVideoDirectories(rootPath, userId);
  const recordings = await Promise.all(
    timelineFiles.map((filePath) => readRecordingTimeline(filePath, videoDirectories)),
  );
  return recordings
    .filter((recording): recording is SteamRecording => recording !== undefined)
    .sort(compareRecordings);
}

/** Read Steam game recordings for one app. */
export async function readRecordingsForApp(
  rootPath: string,
  userId: SteamUserId,
  appId: SteamAppId,
): Promise<SteamRecording[]> {
  return (await readRecordings(rootPath, userId)).filter((recording) => recording.appId === appId);
}

/** Parse Steam recording timeline names like timeline_11111120260503_150717.json. */
export function parseSteamRecordingTimelineName(
  fileName: string,
): { appId: SteamAppId; capturedAt?: Date } | undefined {
  const match = /^timeline_(\d+)(\d{8})_(\d{6})\.json$/i.exec(fileName);
  if (!match) return undefined;
  const [, appId, date, time] = match;
  return {
    appId: Number(appId),
    capturedAt: parseCompactDateTime(`${date}${time}`),
  };
}

/** Parse Steam recording video directory names like bg_111111_20260503_150717. */
export function parseSteamRecordingVideoName(
  fileName: string,
): { appId: SteamAppId; capturedAt?: Date } | undefined {
  const match = /^bg_(\d+)_(\d{8})_(\d{6})$/i.exec(fileName);
  if (!match) return undefined;
  const [, appId, date, time] = match;
  return {
    appId: Number(appId),
    capturedAt: parseCompactDateTime(`${date}${time}`),
  };
}

function compareScreenshots(left: SteamScreenshot, right: SteamScreenshot): number {
  return (
    (right.createdAt?.getTime() ?? 0) - (left.createdAt?.getTime() ?? 0) ||
    left.path.localeCompare(right.path)
  );
}

async function readRecordingVideoDirectories(
  rootPath: string,
  userId: SteamUserId,
): Promise<Array<{ appId: SteamAppId; capturedAt?: Date; path: string }>> {
  const videoPath = getGameRecordingVideosPath(rootPath, userId);
  if (!(await pathExists(videoPath))) return [];
  const entries = await readdir(videoPath, { withFileTypes: true });

  return entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const parsed = parseSteamRecordingVideoName(entry.name);
      return parsed ? { ...parsed, path: path.join(videoPath, entry.name) } : undefined;
    })
    .filter(
      (entry): entry is { appId: SteamAppId; capturedAt?: Date; path: string } =>
        entry !== undefined,
    );
}

async function readRecordingTimeline(
  timelinePath: string,
  videoDirectories: Array<{ appId: SteamAppId; capturedAt?: Date; path: string }>,
): Promise<SteamRecording | undefined> {
  const parsedName = parseSteamRecordingTimelineName(path.basename(timelinePath));
  if (!parsedName) return undefined;

  const rawTimeline = await readTimelineJson(timelinePath);
  const recordedAt = readTimelineDate(rawTimeline) ?? parsedName.capturedAt;
  const videoDirectory = findMatchingVideoDirectory(parsedName.appId, recordedAt, videoDirectories);
  const chunkPaths = videoDirectory
    ? (await listFiles(videoDirectory.path))
        .filter((filePath) => path.extname(filePath).toLowerCase() === ".m4s")
        .sort()
    : [];

  return {
    appId: parsedName.appId,
    timelinePath,
    videoDirectoryPath: videoDirectory?.path,
    chunkPaths,
    recordedAt,
    startTime: readNumberString(rawTimeline, "starttime"),
    endTime: readNumberString(rawTimeline, "endtime"),
    rawTimeline,
  };
}

async function readTimelineJson(timelinePath: string): Promise<Record<string, unknown>> {
  try {
    const parsed: unknown = JSON.parse(await readFile(timelinePath, "utf8"));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function readTimelineDate(rawTimeline: Record<string, unknown>): Date | undefined {
  const seconds = readNumberString(rawTimeline, "daterecorded");
  return seconds === undefined ? undefined : new Date(seconds * 1000);
}

function readNumberString(rawTimeline: Record<string, unknown>, key: string): number | undefined {
  const value = rawTimeline[key];
  const numberValue =
    typeof value === "string" ? Number(value) : typeof value === "number" ? value : NaN;
  return Number.isFinite(numberValue) ? numberValue : undefined;
}

function findMatchingVideoDirectory(
  appId: SteamAppId,
  recordedAt: Date | undefined,
  videoDirectories: Array<{ appId: SteamAppId; capturedAt?: Date; path: string }>,
): { appId: SteamAppId; capturedAt?: Date; path: string } | undefined {
  const candidates = videoDirectories.filter((directory) => directory.appId === appId);
  if (!recordedAt) return candidates[0];
  return candidates.sort((left, right) => {
    return (
      Math.abs((left.capturedAt?.getTime() ?? 0) - recordedAt.getTime()) -
      Math.abs((right.capturedAt?.getTime() ?? 0) - recordedAt.getTime())
    );
  })[0];
}

function parseCompactDateTime(value: string): Date | undefined {
  const match = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(value);
  if (!match) return undefined;
  const [, year, month, day, hour, minute, second] = match;
  const date = new Date(
    Date.UTC(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hour),
      Number(minute),
      Number(second),
    ),
  );
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function compareRecordings(left: SteamRecording, right: SteamRecording): number {
  return (
    (right.recordedAt?.getTime() ?? 0) - (left.recordedAt?.getTime() ?? 0) ||
    left.timelinePath.localeCompare(right.timelinePath)
  );
}
