import { describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import path from "node:path";
import { getScreenshotsPath, getScreenshotThumbnailsPath } from "./paths";
import { parseSteamScreenshotDate, readScreenshots, readScreenshotsForApp } from "./media";

describe("media", () => {
  test("parses Steam screenshot dates", () => {
    expect(parseSteamScreenshotDate("20260503150717_1.jpg")).toEqual(new Date("2026-05-03T15:07:17.000Z"));
    expect(parseSteamScreenshotDate("not-a-screenshot.jpg")).toBeUndefined();
  });

  test("reads screenshots with thumbnails", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
    const appId = 111111;
    const screenshotsPath = getScreenshotsPath(rootPath, userId, appId);
    const thumbnailsPath = getScreenshotThumbnailsPath(rootPath, userId, appId);
    await mkdir(thumbnailsPath, { recursive: true });
    await writeFile(path.join(screenshotsPath, "20260503150717_1.jpg"), "");
    await writeFile(path.join(thumbnailsPath, "20260503150717_1.jpg"), "");

    await expect(readScreenshotsForApp(rootPath, userId, appId)).resolves.toEqual([
      {
        appId,
        path: path.join(screenshotsPath, "20260503150717_1.jpg"),
        thumbnailPath: path.join(thumbnailsPath, "20260503150717_1.jpg"),
        fileName: "20260503150717_1.jpg",
        createdAt: new Date("2026-05-03T15:07:17.000Z"),
      },
    ]);
    await expect(readScreenshots(rootPath, userId)).resolves.toMatchObject([{ appId }]);
  });

  test("returns empty screenshots when media folders are missing", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));

    await expect(readScreenshots(rootPath, "123")).resolves.toEqual([]);
    await expect(readScreenshotsForApp(rootPath, "123", 111111)).resolves.toEqual([]);
  });
});
