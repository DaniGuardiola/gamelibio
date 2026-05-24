import { describe, expect, test } from "bun:test";
import { mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { SteamDataNotFoundError } from "./errors";
import { SteamClient } from "./steam-client";

async function createFixture(rootPath: string, userId: string): Promise<string> {
  await mkdir(path.join(rootPath, "steamapps"), { recursive: true });
  await mkdir(path.join(rootPath, "userdata", userId, "config", "cloudstorage"), {
    recursive: true,
  });
  await writeFile(
    path.join(rootPath, "steamapps", "libraryfolders.vdf"),
    `"libraryfolders"
{
	"0"
	{
		"path"		"${rootPath}"
		"label"		""
		"apps"
		{
		}
	}
}
`,
  );
  const collectionsPath = path.join(
    rootPath,
    "userdata",
    userId,
    "config",
    "cloudstorage",
    "cloud-storage-namespace-1.json",
  );
  await writeFile(
    collectionsPath,
    JSON.stringify([
      [
        "user-collections.from-tag-Favorites",
        {
          key: "user-collections.from-tag-Favorites",
          value: JSON.stringify({
            id: "from-tag-Favorites",
            name: "Favorites",
            added: [111111],
            removed: [],
          }),
        },
      ],
    ]),
  );
  return collectionsPath;
}

async function createShortcutsFixture(rootPath: string, userId: string): Promise<void> {
  const shortcutsPath = path.join(rootPath, "userdata", userId, "config", "shortcuts.vdf");
  await mkdir(path.dirname(shortcutsPath), { recursive: true });
  await writeFile(shortcutsPath, shortcutsFixture());
}

async function createLibraryCacheFixture(rootPath: string, userId: string): Promise<void> {
  const cachePath = path.join(rootPath, "userdata", userId, "config", "librarycache");
  await mkdir(cachePath, { recursive: true });
  await writeFile(
    path.join(cachePath, "111111.json"),
    JSON.stringify([
      [
        "achievements",
        {
          version: 2,
          data: {
            vecHighlight: [
              { strID: "EXAMPLE_ACHIEVEMENT", strName: "Example Puzzle", bAchieved: true },
            ],
            vecUnachieved: [],
            vecAchievedHidden: [],
            nTotal: 1,
            nAchieved: 1,
          },
        },
      ],
    ]),
  );
  await writeFile(
    path.join(cachePath, "achievement_progress.json"),
    JSON.stringify({
      mapCache: [
        [111111, { appid: 111111, unlocked: 1, total: 1, percentage: 100, all_unlocked: true }],
      ],
    }),
  );
}

async function createArtworkFixture(rootPath: string): Promise<void> {
  const artworkPath = path.join(rootPath, "appcache", "librarycache", "111111");
  await mkdir(artworkPath, { recursive: true });
  await writeFile(path.join(artworkPath, "header.jpg"), "");
  await writeFile(path.join(artworkPath, "library_600x900.jpg"), "");
}

async function createMediaFixture(rootPath: string, userId: string): Promise<void> {
  const screenshotsPath = path.join(
    rootPath,
    "userdata",
    userId,
    "760",
    "remote",
    "111111",
    "screenshots",
  );
  const thumbnailsPath = path.join(screenshotsPath, "thumbnails");
  await mkdir(thumbnailsPath, { recursive: true });
  await writeFile(path.join(screenshotsPath, "20260503150717_1.jpg"), "");
  await writeFile(path.join(thumbnailsPath, "20260503150717_1.jpg"), "");

  const timelinePath = path.join(rootPath, "userdata", userId, "gamerecordings", "timelines");
  const videoPath = path.join(
    rootPath,
    "userdata",
    userId,
    "gamerecordings",
    "video",
    "bg_111111_20260503_150717",
  );
  await mkdir(timelinePath, { recursive: true });
  await mkdir(videoPath, { recursive: true });
  await writeFile(
    path.join(timelinePath, "timeline_11111120260503_150717.json"),
    JSON.stringify({ daterecorded: "1777811237" }),
  );
  await writeFile(path.join(videoPath, "chunk-stream0-00001.m4s"), "");
}

describe("SteamClient", () => {
  test("wraps low-level readers", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
    await createFixture(rootPath, userId);

    const steam = new SteamClient({ rootPath });

    await expect(steam.users()).resolves.toEqual([userId]);
    await expect(steam.resolveUserId()).resolves.toBe(userId);
    await expect(steam.libraryFolders()).resolves.toHaveLength(1);
    await expect(steam.collections.list()).resolves.toMatchObject([
      { name: "Favorites", appIds: [111111] },
    ]);
  });

  test("reads non-Steam shortcuts", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
    await createFixture(rootPath, userId);
    await createShortcutsFixture(rootPath, userId);

    const steam = new SteamClient({ rootPath });

    await expect(steam.shortcuts.list()).resolves.toMatchObject([
      { appName: "Example Shortcut", tags: ["Launcher"] },
    ]);
  });

  test("writes immediate shortcut changes", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
    await createFixture(rootPath, userId);
    await createShortcutsFixture(rootPath, userId);
    const steam = new SteamClient({ rootPath, userId });

    await steam.shortcuts.create(
      {
        appId: -222222222,
        appName: "Example Extra",
        exe: '"/home/deck/Games/example-extra/run.sh"',
        tags: ["Imported"],
      },
      { userId, guardSteamProcess: false },
    );
    await steam.shortcuts.update(
      -222222222,
      { appName: "Example Extra Updated" },
      {
        userId,
        guardSteamProcess: false,
      },
    );

    await expect(steam.shortcuts.list()).resolves.toMatchObject([
      { appName: "Example Shortcut" },
      { appName: "Example Extra Updated", tags: ["Imported"] },
    ]);
  });

  test("batches shortcut changes into one write", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
    await createFixture(rootPath, userId);
    await createShortcutsFixture(rootPath, userId);
    const steam = new SteamClient({ rootPath, userId });

    await steam.shortcuts.batch(
      (shortcuts) => {
        shortcuts.create({
          appId: -222222222,
          appName: "Example Extra",
          exe: '"/home/deck/Games/example-extra/run.sh"',
        });
        shortcuts.update(-222222222, { tags: ["Imported"] });
        shortcuts.delete(-1);
      },
      { userId, guardSteamProcess: false },
    );

    await expect(steam.shortcuts.list()).resolves.toMatchObject([
      { appName: "Example Extra", tags: ["Imported"] },
    ]);
  });

  test("lists and restores shortcut backups", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
    await createFixture(rootPath, userId);
    await createShortcutsFixture(rootPath, userId);
    const steam = new SteamClient({ rootPath, userId });

    await steam.shortcuts.create(
      {
        appId: -222222222,
        appName: "Example Extra",
        exe: '"/home/deck/Games/example-extra/run.sh"',
      },
      { userId, guardSteamProcess: false },
    );
    const [backup] = await steam.shortcuts.listBackups();

    expect(backup?.path).toEndWith(".bak");
    await steam.shortcuts.restoreBackup(backup!.path);
    await expect(steam.shortcuts.list()).resolves.toMatchObject([{ appName: "Example Shortcut" }]);
  });

  test("reads library cache metadata", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
    await createFixture(rootPath, userId);
    await createLibraryCacheFixture(rootPath, userId);

    const steam = new SteamClient({ rootPath });

    await expect(steam.libraryCache.app(111111)).resolves.toMatchObject({
      achievements: { total: 1, achieved: 1 },
    });
    await expect(steam.libraryCache.list()).resolves.toMatchObject([{ appId: 111111 }]);
    await expect(steam.libraryCache.achievementProgress()).resolves.toMatchObject([
      { appId: 111111, percentage: 100 },
    ]);
  });

  test("reads artwork paths", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    await createArtworkFixture(rootPath);

    const steam = new SteamClient({ rootPath });

    await expect(steam.artwork.app(111111)).resolves.toMatchObject({
      appId: 111111,
      header: path.join(rootPath, "appcache", "librarycache", "111111", "header.jpg"),
      capsule: path.join(rootPath, "appcache", "librarycache", "111111", "library_600x900.jpg"),
    });
    await expect(steam.artwork.list()).resolves.toMatchObject([{ appId: 111111 }]);
  });

  test("reads screenshots", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
    await createFixture(rootPath, userId);
    await createMediaFixture(rootPath, userId);

    const steam = new SteamClient({ rootPath, userId });

    await expect(steam.media.screenshots()).resolves.toMatchObject([
      { appId: 111111, fileName: "20260503150717_1.jpg" },
    ]);
    await expect(steam.media.screenshotsForApp(111111)).resolves.toMatchObject([
      {
        appId: 111111,
        thumbnailPath: path.join(
          rootPath,
          "userdata",
          userId,
          "760",
          "remote",
          "111111",
          "screenshots",
          "thumbnails",
          "20260503150717_1.jpg",
        ),
      },
    ]);
  });

  test("reads recordings", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
    await createFixture(rootPath, userId);
    await createMediaFixture(rootPath, userId);

    const steam = new SteamClient({ rootPath, userId });

    await expect(steam.media.recordings()).resolves.toMatchObject([
      { appId: 111111, chunkPaths: [expect.stringContaining("chunk-stream0-00001.m4s")] },
    ]);
    await expect(steam.media.recordingsForApp(111111)).resolves.toMatchObject([{ appId: 111111 }]);
  });

  test("reads accounts and scopes clients to another user", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123456789";
    await createFixture(rootPath, userId);
    await mkdir(path.join(rootPath, "config"), { recursive: true });
    await writeFile(
      path.join(rootPath, "config", "loginusers.vdf"),
      `"users"
{
  "76561198083722517"
  {
    "AccountName" "tester"
    "PersonaName" "Test User"
    "MostRecent" "1"
  }
}
`,
    );

    const steam = new SteamClient({ rootPath });

    await expect(steam.accounts()).resolves.toMatchObject([
      {
        userId,
        accountName: "tester",
        personaName: "Test User",
        mostRecent: true,
        hasCollections: true,
      },
    ]);
    expect(steam.forUser(userId).userId).toBe(userId);
  });

  test("writes immediate collection changes", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
    const collectionsPath = await createFixture(rootPath, userId);
    const steam = new SteamClient({ rootPath, userId });

    const result = await steam.collections.create(
      { name: "Co-op", appIds: [111111, 222222] },
      { userId, guardSteamProcess: false },
    );
    await steam.collections.addApps("uc-co-op", [333333], {
      userId,
      backup: false,
      guardSteamProcess: false,
    });

    expect(result.backupPath).toEndWith(".bak");
    await expect(readFile(collectionsPath, "utf8")).resolves.toContain("Co-op");
    await expect(steam.collections.list()).resolves.toMatchObject([
      { name: "Co-op", appIds: [111111, 222222, 333333] },
      { name: "Favorites" },
    ]);
  });

  test("batches collection changes into one write", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
    await createFixture(rootPath, userId);
    const steam = new SteamClient({ rootPath, userId });

    await steam.collections.batch(
      (collections) => {
        collections.create({ name: "Co-op", appIds: [111111] });
        collections.addApps("uc-co-op", [222222]);
        collections.rename("uc-co-op", "Local Co-op");
        collections.removeApps("uc-co-op", [111111]);
      },
      { userId, guardSteamProcess: false },
    );

    await expect(steam.collections.list()).resolves.toMatchObject([
      {
        name: "Favorites",
      },
      {
        name: "Local Co-op",
        appIds: [222222],
        removedAppIds: [111111],
      },
    ]);
  });

  test("exports and imports collections", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
    await createFixture(rootPath, userId);
    const steam = new SteamClient({ rootPath, userId });

    await expect(steam.collections.export()).resolves.toEqual({
      version: 1,
      collections: [{ id: "from-tag-Favorites", name: "Favorites", appIds: [111111] }],
    });

    await steam.collections.import(
      {
        version: 1,
        collections: [
          { name: "Favorites", appIds: [222222] },
          { name: "Arcade", appIds: [333333] },
        ],
      },
      { userId, guardSteamProcess: false },
    );

    await expect(steam.collections.list()).resolves.toMatchObject([
      { name: "Arcade", appIds: [333333] },
      { name: "Favorites", appIds: [222222] },
    ]);
  });

  test("previews collection changes without writing", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
    await createFixture(rootPath, userId);
    const steam = new SteamClient({ rootPath, userId });

    const preview = await steam.collections.preview((collections) => {
      collections.create({ name: "Co-op", appIds: [111111] });
      collections.rename("from-tag-Favorites", "Faves");
      collections.addApps("from-tag-Favorites", [222222]);
    });

    expect(preview.created).toMatchObject([{ name: "Co-op" }]);
    expect(preview.renamed).toMatchObject([
      { before: { name: "Favorites" }, after: { name: "Faves" } },
    ]);
    expect(preview.appChanges).toMatchObject([{ addedAppIds: [222222], removedAppIds: [] }]);
    await expect(steam.collections.list()).resolves.toMatchObject([
      { name: "Favorites", appIds: [111111] },
    ]);
  });

  test("accepts user id in options objects", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    await createFixture(rootPath, "123");
    await createFixture(rootPath, "456");
    await createShortcutsFixture(rootPath, "456");
    const steam = new SteamClient({ rootPath });

    const preview = await steam.collections.preview(
      (collections) => {
        collections.rename("from-tag-Favorites", "Other Favorites");
      },
      { userId: "456" },
    );
    const collections = await steam.collections.list({ userId: "456" });
    const shortcuts = await steam.shortcuts.list({ userId: "456" });
    const resolvedUserId = await steam.resolveUserId({ userId: "456" });
    const shortcutBackups = await steam.shortcuts.previewBackupPrune({ userId: "456" });
    const collectionBackups = await steam.backups.previewPrune({ userId: "456" });

    expect(resolvedUserId).toBe("456");
    expect(collections).toMatchObject([{ name: "Favorites" }]);
    expect(shortcuts).toMatchObject([{ appName: "Example Shortcut" }]);
    expect(preview.renamed).toMatchObject([
      { before: { name: "Favorites" }, after: { name: "Other Favorites" } },
    ]);
    expect(shortcutBackups).toEqual([]);
    expect(collectionBackups).toEqual([]);
  });

  test("diffs collection changes without writing", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
    await createFixture(rootPath, userId);
    const steam = new SteamClient({ rootPath, userId });

    const diff = await steam.collections.diff((collections) => {
      collections.create({ name: "Co-op", appIds: [111111] });
      collections.addApps("from-tag-Favorites", [222222]);
    });

    expect(diff.changed).toBe(true);
    expect(diff.before).toMatchObject([{ name: "Favorites", appIds: [111111] }]);
    expect(diff.after).toMatchObject([
      { name: "Co-op" },
      { name: "Favorites", appIds: [111111, 222222] },
    ]);
    expect(diff.rawBefore).not.toEqual(diff.rawAfter);
    await expect(steam.collections.list()).resolves.toMatchObject([
      { name: "Favorites", appIds: [111111] },
    ]);
  });

  test("diffs explicit edit sessions", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
    await createFixture(rootPath, userId);
    const steam = new SteamClient({ rootPath, userId });

    const collections = await steam.collections.edit();
    collections.rename("from-tag-Favorites", "Faves");

    expect(collections.diff()).toMatchObject({
      changed: true,
      renamed: [{ before: { name: "Favorites" }, after: { name: "Faves" } }],
    });
  });

  test("lists and restores collection backups", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
    await createFixture(rootPath, userId);
    const steam = new SteamClient({ rootPath, userId });

    await steam.collections.create(
      { name: "Co-op", appIds: [111111] },
      { userId, guardSteamProcess: false },
    );
    const [backup] = await steam.backups.list();

    expect(backup?.path).toEndWith(".bak");
    await steam.backups.restore(backup!.path);
    await expect(steam.collections.list()).resolves.toMatchObject([{ name: "Favorites" }]);
  });

  test("supports await using edit sessions", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
    await createFixture(rootPath, userId);
    const steam = new SteamClient({ rootPath, userId });

    {
      await using collections = await steam.collections.edit({
        userId,
        backup: false,
        guardSteamProcess: false,
      });
      collections.create({ name: "Disposable", appIds: [111111] });
    }

    await expect(steam.collections.list()).resolves.toMatchObject([
      { name: "Disposable" },
      { name: "Favorites" },
    ]);
  });

  test("asks for explicit user when multiple collection users exist", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    for (const userId of ["1", "2"]) {
      const filePath = path.join(
        rootPath,
        "userdata",
        userId,
        "config",
        "cloudstorage",
        "cloud-storage-namespace-1.json",
      );
      await mkdir(path.dirname(filePath), { recursive: true });
      await writeFile(filePath, "[]");
    }

    await expect(new SteamClient({ rootPath }).resolveUserId()).rejects.toThrow(
      SteamDataNotFoundError,
    );
  });
});

function shortcutsFixture(): Uint8Array {
  return binaryVdf([
    object("shortcuts", [
      object("0", [
        int32Value("appid", -1),
        stringValue("AppName", "Example Shortcut"),
        stringValue("Exe", '"/home/deck/Games/example-shortcut/run.sh"'),
        stringValue("StartDir", "/home/deck"),
        stringValue("icon", ""),
        stringValue("ShortcutPath", ""),
        stringValue("LaunchOptions", ""),
        int32Value("IsHidden", 0),
        int32Value("AllowDesktopConfig", 1),
        int32Value("AllowOverlay", 1),
        int32Value("openvr", 0),
        int32Value("Devkit", 0),
        stringValue("DevkitGameID", ""),
        int32Value("DevkitOverrideAppID", 0),
        int32Value("LastPlayTime", 0),
        object("tags", [stringValue("0", "Launcher")]),
      ]),
    ]),
  ]);
}

function binaryVdf(fields: number[][]): Uint8Array {
  return new Uint8Array(fields.flat());
}

function object(key: string, fields: number[][]): number[] {
  return field(0, key, fields.flat().concat(8));
}

function stringValue(key: string, value: string): number[] {
  return field(1, key, cstring(value));
}

function int32Value(key: string, value: number): number[] {
  const buffer = new ArrayBuffer(4);
  new DataView(buffer).setInt32(0, value, true);
  return field(2, key, Array.from(new Uint8Array(buffer)));
}

function field(type: number, key: string, value: number[]): number[] {
  return [type, ...cstring(key), ...value];
}

function cstring(value: string): number[] {
  return [...new TextEncoder().encode(value), 0];
}
