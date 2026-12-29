import { describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  getAchievementProgressPath,
  getLibraryCacheAppPath,
} from "../src/paths.ts";
import {
  parseAchievementProgress,
  parseLibraryCacheApp,
  readAchievementProgress,
  readLibraryCache,
  readLibraryCacheApp,
} from "../src/library-cache.ts";

describe("library cache", () => {
  test("parses per-app achievement cache", () => {
    const entry = parseLibraryCacheApp(
      444444,
      "/cache/444444.json",
      appCacheFixture(),
    );

    expect(entry).toMatchObject({
      appId: 444444,
      path: "/cache/444444.json",
      achievements: {
        total: 2,
        achieved: 1,
        highlighted: [
          {
            id: "EXAMPLE_ACHIEVEMENT_1",
            name: "First step",
            achieved: true,
            hidden: false,
            globalPercent: 50,
          },
        ],
        unachieved: [{ id: "EXAMPLE_ACHIEVEMENT_2" }],
        achievedHidden: [],
      },
    });
    expect(entry.raw[0]?.[0]).toBe("achievements");
  });

  test("parses global achievement progress cache", () => {
    expect(parseAchievementProgress(progressFixture())).toMatchObject([
      {
        appId: 111111,
        unlocked: 15,
        total: 15,
        percentage: 100,
        allUnlocked: true,
        vetted: true,
      },
      {
        appId: 444444,
        unlocked: 1,
        total: 2,
        percentage: 50,
        allUnlocked: false,
      },
    ]);
  });

  test("reads cache files from the user config path", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const userId = "123";
    const appPath = getLibraryCacheAppPath(rootPath, userId, 444444);
    await mkdir(path.dirname(appPath), { recursive: true });
    await writeFile(appPath, appCacheFixture());
    await writeFile(
      getAchievementProgressPath(rootPath, userId),
      progressFixture(),
    );

    await expect(
      readLibraryCacheApp(rootPath, userId, 444444),
    ).resolves.toMatchObject({
      appId: 444444,
    });
    await expect(readLibraryCache(rootPath, userId)).resolves.toMatchObject([
      { appId: 444444 },
    ]);
    await expect(
      readAchievementProgress(rootPath, userId),
    ).resolves.toHaveLength(2);
  });

  test("skips and reports cache files it can't read", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const goodPath = getLibraryCacheAppPath(rootPath, "123", 444444);
    const badPath = getLibraryCacheAppPath(rootPath, "123", 555555);
    await mkdir(path.dirname(goodPath), { recursive: true });
    await writeFile(goodPath, appCacheFixture());
    await writeFile(badPath, "[[");
    const skipped: string[] = [];

    const cache = await readLibraryCache(rootPath, "123", {
      onSkipped: (error) => skipped.push(error.message),
    });

    expect(cache).toMatchObject([{ appId: 444444 }]);
    expect(skipped).toHaveLength(1);
    expect(skipped[0]).toContain(badPath);
  });

  test("returns empty data when cache files are missing", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));

    await expect(readLibraryCache(rootPath, "123")).resolves.toEqual([]);
    await expect(
      readLibraryCacheApp(rootPath, "123", 444444),
    ).resolves.toBeUndefined();
    await expect(readAchievementProgress(rootPath, "123")).resolves.toEqual([]);
  });
});

function appCacheFixture(): string {
  return JSON.stringify([
    [
      "achievements",
      {
        version: 2,
        data: {
          vecHighlight: [
            {
              strID: "EXAMPLE_ACHIEVEMENT_1",
              strName: "First step",
              strDescription: "Finish the tutorial.",
              strImage:
                "https://shared.steamstatic.com/community_assets/images/apps/444444/image.jpg",
              bAchieved: true,
              rtUnlocked: 1722222222,
              bHidden: false,
              flAchieved: 50,
              flMinProgress: 0,
              flCurrentProgress: 0,
              flMaxProgress: 0,
            },
          ],
          vecUnachieved: [
            { strID: "EXAMPLE_ACHIEVEMENT_2", strName: "Second step" },
          ],
          vecAchievedHidden: [],
          nTotal: 2,
          nAchieved: 1,
        },
      },
    ],
  ]);
}

function progressFixture(): string {
  return JSON.stringify({
    nVersion: 3,
    mapCache: [
      [
        444444,
        {
          appid: 444444,
          unlocked: 1,
          total: 2,
          percentage: 50,
          all_unlocked: false,
          cache_time: 1722222222,
          vetted: true,
        },
      ],
      [
        111111,
        {
          appid: 111111,
          unlocked: 15,
          total: 15,
          percentage: 100,
          all_unlocked: true,
          cache_time: 1722222222,
          vetted: true,
        },
      ],
    ],
  });
}
