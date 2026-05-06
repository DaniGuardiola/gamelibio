import { describe, expect, test } from "bun:test";
import { access, mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  listCollectionBackups,
  listShortcutBackups,
  previewCollectionBackupPrune,
  previewShortcutBackupPrune,
  pruneCollectionBackups,
  pruneShortcutBackups,
  restoreCollectionBackup,
  restoreLatestCollectionBackup,
  restoreLatestShortcutBackup,
  restoreShortcutBackup,
  selectBackupsToPrune,
} from "./backups";

async function createCollectionFile(
  rootPath: string,
  userId: string,
  contents: string,
): Promise<string> {
  const filePath = path.join(
    rootPath,
    "userdata",
    userId,
    "config",
    "cloudstorage",
    "cloud-storage-namespace-1.json",
  );
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, contents);
  return filePath;
}

describe("collection backups", () => {
  test("lists and restores backups", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
    const filePath = await createCollectionFile(rootPath, userId, "current");
    const backupPath = `${filePath}.2026-05-06T09-00-00-508Z.bak`;
    await writeFile(backupPath, "backup");

    await expect(listCollectionBackups(rootPath, userId)).resolves.toMatchObject([
      {
        path: backupPath,
        originalPath: filePath,
        createdAt: new Date("2026-05-06T09:00:00.508Z"),
      },
    ]);

    await restoreCollectionBackup(rootPath, userId, backupPath);
    await expect(readFile(filePath, "utf8")).resolves.toBe("backup");
  });

  test("restores the newest backup", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
    const filePath = await createCollectionFile(rootPath, userId, "current");
    await writeFile(`${filePath}.2026-05-06T09-00-00-508Z.bak`, "old");
    await writeFile(`${filePath}.2026-05-06T10-00-00-508Z.bak`, "new");

    await restoreLatestCollectionBackup(rootPath, userId);
    await expect(readFile(filePath, "utf8")).resolves.toBe("new");
  });

  test("previews and prunes old backups", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
    const filePath = await createCollectionFile(rootPath, userId, "current");
    const oldPath = `${filePath}.2026-05-06T09-00-00-508Z.bak`;
    const middlePath = `${filePath}.2026-05-06T10-00-00-508Z.bak`;
    const newestPath = `${filePath}.2026-05-06T11-00-00-508Z.bak`;
    await writeFile(oldPath, "old");
    await writeFile(middlePath, "middle");
    await writeFile(newestPath, "newest");

    await expect(
      previewCollectionBackupPrune(rootPath, userId, { keepLatest: 1 }),
    ).resolves.toMatchObject([{ path: middlePath }, { path: oldPath }]);

    await expect(
      pruneCollectionBackups(rootPath, userId, { keepLatest: 1 }),
    ).resolves.toMatchObject([{ path: middlePath }, { path: oldPath }]);
    await expect(access(newestPath)).resolves.toBeNull();
    await expect(access(middlePath)).rejects.toThrow();
    await expect(access(oldPath)).rejects.toThrow();
  });
});

describe("shortcut backups", () => {
  test("lists and restores backups", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
    const filePath = path.join(rootPath, "userdata", userId, "config", "shortcuts.vdf");
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, "current");
    const backupPath = `${filePath}.2026-05-06T09-00-00-508Z.bak`;
    await writeFile(backupPath, "backup");

    await expect(listShortcutBackups(rootPath, userId)).resolves.toMatchObject([
      {
        path: backupPath,
        originalPath: filePath,
        createdAt: new Date("2026-05-06T09:00:00.508Z"),
      },
    ]);

    await restoreShortcutBackup(rootPath, userId, backupPath);
    await expect(readFile(filePath, "utf8")).resolves.toBe("backup");
  });

  test("restores the newest backup", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
    const filePath = path.join(rootPath, "userdata", userId, "config", "shortcuts.vdf");
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, "current");
    await writeFile(`${filePath}.2026-05-06T09-00-00-508Z.bak`, "old");
    await writeFile(`${filePath}.2026-05-06T10-00-00-508Z.bak`, "new");

    await restoreLatestShortcutBackup(rootPath, userId);
    await expect(readFile(filePath, "utf8")).resolves.toBe("new");
  });

  test("previews shortcut backup prune by age", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
    const filePath = path.join(rootPath, "userdata", userId, "config", "shortcuts.vdf");
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, "current");
    const oldPath = `${filePath}.2026-05-06T09-00-00-508Z.bak`;
    const newPath = `${filePath}.2026-05-06T11-00-00-508Z.bak`;
    await writeFile(oldPath, "old");
    await writeFile(newPath, "new");

    await expect(
      previewShortcutBackupPrune(rootPath, userId, {
        olderThan: new Date("2026-05-06T10:00:00.000Z"),
      }),
    ).resolves.toMatchObject([{ path: oldPath }]);
    await expect(access(oldPath)).resolves.toBeNull();

    await pruneShortcutBackups(rootPath, userId, {
      olderThan: new Date("2026-05-06T10:00:00.000Z"),
    });
    await expect(access(oldPath)).rejects.toThrow();
    await expect(access(newPath)).resolves.toBeNull();
  });
});

describe("backup pruning", () => {
  test("selects nothing when no retention options are provided", () => {
    const backups = [
      { path: "newest", originalPath: "file", createdAt: new Date("2026-05-06T12:00:00.000Z") },
    ];

    expect(selectBackupsToPrune(backups)).toEqual([]);
  });

  test("keeps latest backups before applying age filter", () => {
    const backups = [
      { path: "newest", originalPath: "file", createdAt: new Date("2026-05-06T12:00:00.000Z") },
      { path: "middle", originalPath: "file", createdAt: new Date("2026-05-06T10:00:00.000Z") },
      { path: "oldest", originalPath: "file", createdAt: new Date("2026-05-06T08:00:00.000Z") },
    ];

    expect(
      selectBackupsToPrune(backups, {
        keepLatest: 1,
        olderThan: new Date("2026-05-06T11:00:00.000Z"),
      }),
    ).toMatchObject([{ path: "middle" }, { path: "oldest" }]);
  });
});
