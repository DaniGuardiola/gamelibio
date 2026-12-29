import { describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  getGameRecordingTimelinesPath,
  getGameRecordingVideosPath,
  getScreenshotsPath,
  getScreenshotThumbnailsPath,
} from "../src/paths.ts";
import {
  parseSteamRecordingTimelineName,
  parseSteamRecordingVideoName,
  parseSteamScreenshotDate,
  readRecordings,
  readRecordingsForApp,
  readScreenshots,
  readScreenshotsForApp,
} from "../src/media.ts";

describe("media", () => {
  test("parses Steam screenshot dates", () => {
    expect(parseSteamScreenshotDate("20260503150717_1.jpg")).toEqual(
      new Date("2026-05-03T15:07:17.000Z"),
    );
    expect(parseSteamScreenshotDate("not-a-screenshot.jpg")).toBeUndefined();
  });

  test("ignores impossible dates in file names", () => {
    expect(parseSteamScreenshotDate("20261399999999_1.jpg")).toBeUndefined();
    expect(parseSteamScreenshotDate("20260230150717_1.jpg")).toBeUndefined();
    expect(parseSteamRecordingVideoName("bg_111111_20261399_999999")).toEqual({
      appId: 111111,
      capturedAt: undefined,
    });
  });

  test("reads PNG screenshots", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const screenshotsPath = getScreenshotsPath(rootPath, "123", 111111);
    await mkdir(screenshotsPath, { recursive: true });
    await writeFile(path.join(screenshotsPath, "20260503150717_1.png"), "");
    await writeFile(path.join(screenshotsPath, "notes.txt"), "");

    expect(await readScreenshots(rootPath, "123")).toMatchObject([
      {
        fileName: "20260503150717_1.png",
        createdAt: new Date("2026-05-03T15:07:17.000Z"),
      },
    ]);
  });

  test("reads screenshots with thumbnails", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const userId = "123";
    const appId = 111111;
    const screenshotsPath = getScreenshotsPath(rootPath, userId, appId);
    const thumbnailsPath = getScreenshotThumbnailsPath(rootPath, userId, appId);
    await mkdir(thumbnailsPath, { recursive: true });
    await writeFile(path.join(screenshotsPath, "20260503150717_1.jpg"), "");
    await writeFile(path.join(thumbnailsPath, "20260503150717_1.jpg"), "");

    await expect(
      readScreenshotsForApp(rootPath, userId, appId),
    ).resolves.toEqual([
      {
        appId,
        path: path.join(screenshotsPath, "20260503150717_1.jpg"),
        thumbnailPath: path.join(thumbnailsPath, "20260503150717_1.jpg"),
        fileName: "20260503150717_1.jpg",
        createdAt: new Date("2026-05-03T15:07:17.000Z"),
      },
    ]);
    await expect(readScreenshots(rootPath, userId)).resolves.toMatchObject([
      { appId },
    ]);
  });

  test("returns empty screenshots when media folders are missing", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));

    await expect(readScreenshots(rootPath, "123")).resolves.toEqual([]);
    await expect(
      readScreenshotsForApp(rootPath, "123", 111111),
    ).resolves.toEqual([]);
  });

  test("parses Steam recording names", () => {
    expect(
      parseSteamRecordingTimelineName("timeline_11111120260503_150717.json"),
    ).toEqual({
      appId: 111111,
      capturedAt: new Date("2026-05-03T15:07:17.000Z"),
    });
    expect(parseSteamRecordingVideoName("bg_111111_20260503_150717")).toEqual({
      appId: 111111,
      capturedAt: new Date("2026-05-03T15:07:17.000Z"),
    });
  });

  test("reads recordings with matching video chunks", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const userId = "123";
    const timelinePath = getGameRecordingTimelinesPath(rootPath, userId);
    const videoPath = path.join(
      getGameRecordingVideosPath(rootPath, userId),
      "bg_111111_20260503_150717",
    );
    await mkdir(timelinePath, { recursive: true });
    await mkdir(videoPath, { recursive: true });
    await writeFile(
      path.join(timelinePath, "timeline_11111120260503_150717.json"),
      JSON.stringify({
        daterecorded: "1777811237",
        starttime: "0",
        endtime: "9000",
      }),
    );
    await writeFile(path.join(videoPath, "chunk-stream0-00001.m4s"), "");

    await expect(readRecordings(rootPath, userId)).resolves.toMatchObject([
      {
        appId: 111111,
        timelinePath: path.join(
          timelinePath,
          "timeline_11111120260503_150717.json",
        ),
        videoDirectoryPath: videoPath,
        chunkPaths: [path.join(videoPath, "chunk-stream0-00001.m4s")],
        startTime: 0,
        endTime: 9000,
      },
    ]);
    await expect(
      readRecordingsForApp(rootPath, userId, 111111),
    ).resolves.toHaveLength(1);
  });

  test("returns empty recordings when folders are missing", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));

    await expect(readRecordings(rootPath, "123")).resolves.toEqual([]);
    await expect(
      readRecordingsForApp(rootPath, "123", 111111),
    ).resolves.toEqual([]);
  });
});
