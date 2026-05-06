import { describe, expect, test } from "bun:test";
import { mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  listCollectionBackups,
  listShortcutBackups,
  restoreCollectionBackup,
  restoreLatestCollectionBackup,
  restoreLatestShortcutBackup,
  restoreShortcutBackup,
} from "./backups";

async function createCollectionFile(rootPath: string, userId: string, contents: string): Promise<string> {
  const filePath = path.join(rootPath, "userdata", userId, "config", "cloudstorage", "cloud-storage-namespace-1.json");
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
});
