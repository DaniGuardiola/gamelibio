import { describe, expect, mock, test } from "bun:test";
import { access, mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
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
} from "../src/backups.ts";
import { stringifyBinaryVdf } from "../src/binary-vdf.ts";
import { SteamDataParseError, SteamRunningError } from "../src/errors.ts";
import { getShortcutsPath } from "../src/paths.ts";
import {
  createShortcut,
  parseShortcutsBuffer,
  readShortcuts,
  stringifyShortcuts,
} from "../src/shortcuts.ts";
import { SteamClient } from "../src/steam-client.ts";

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

async function createShortcutsFile(
  rootPath: string,
  userId: string,
  appName: string,
): Promise<string> {
  const filePath = getShortcutsPath(rootPath, userId);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, shortcutsFile(appName));
  return filePath;
}

function shortcutsFile(appName: string): Uint8Array {
  return stringifyShortcuts(createShortcut([], { appName, exe: "run.sh" }));
}

function namespace(key: string): string {
  return JSON.stringify([[key, {}]]);
}

const noGuard = { guardSteamProcess: false };

describe("collection backups", () => {
  test("lists and restores backups", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const userId = "123";
    const filePath = await createCollectionFile(
      rootPath,
      userId,
      namespace("current"),
    );
    const backupPath = `${filePath}.2026-05-06T09-00-00-508Z.bak`;
    await writeFile(backupPath, namespace("backup"));

    await expect(
      listCollectionBackups(rootPath, userId),
    ).resolves.toMatchObject([
      {
        path: backupPath,
        originalPath: filePath,
        createdAt: new Date("2026-05-06T09:00:00.508Z"),
      },
    ]);

    await restoreCollectionBackup(rootPath, userId, backupPath, noGuard);
    await expect(readFile(filePath, "utf8")).resolves.toBe(namespace("backup"));
  });

  test("restores the newest backup", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const userId = "123";
    const filePath = await createCollectionFile(
      rootPath,
      userId,
      namespace("current"),
    );
    await writeFile(
      `${filePath}.2026-05-06T09-00-00-508Z.bak`,
      namespace("old"),
    );
    await writeFile(
      `${filePath}.2026-05-06T10-00-00-508Z.bak`,
      namespace("new"),
    );

    await restoreLatestCollectionBackup(rootPath, userId, noGuard);
    await expect(readFile(filePath, "utf8")).resolves.toBe(namespace("new"));
  });

  test("previews and prunes old backups", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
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

test("leaves copies made by hand alone", async () => {
  const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
  const filePath = await createCollectionFile(
    rootPath,
    "123",
    namespace("current"),
  );
  const manualPaths = ["manual", "2026", "2026-02-31T09-00-00-508Z"].map(
    (name) => `${filePath}.${name}.bak`,
  );
  for (const manualPath of manualPaths) {
    await writeFile(manualPath, namespace("manual"));
  }
  await writeFile(
    `${filePath}.2026-01-01T09-00-00-508Z.bak`,
    namespace("latest"),
  );

  await restoreLatestCollectionBackup(rootPath, "123", noGuard);
  expect(await readFile(filePath, "utf8")).toBe(namespace("latest"));
  expect(
    await pruneCollectionBackups(rootPath, "123", { keepLatest: 0 }),
  ).toHaveLength(2);

  expect(await listCollectionBackups(rootPath, "123")).toEqual([]);
  await restoreCollectionBackup(rootPath, "123", manualPaths[0]!, noGuard);
  expect(await readFile(filePath, "utf8")).toBe(namespace("manual"));
});

describe("shortcut backups", () => {
  test("lists and restores backups", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const userId = "123";
    const filePath = await createShortcutsFile(rootPath, userId, "Current");
    const backupPath = `${filePath}.2026-05-06T09-00-00-508Z.bak`;
    await writeFile(backupPath, shortcutsFile("Backup"));

    await expect(listShortcutBackups(rootPath, userId)).resolves.toMatchObject([
      {
        path: backupPath,
        originalPath: filePath,
        createdAt: new Date("2026-05-06T09:00:00.508Z"),
      },
    ]);

    await restoreShortcutBackup(rootPath, userId, backupPath, noGuard);
    expect(await readShortcuts(rootPath, userId)).toMatchObject([
      { appName: "Backup" },
    ]);
  });

  test("restores the newest backup", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const userId = "123";
    const filePath = await createShortcutsFile(rootPath, userId, "Current");
    await writeFile(
      `${filePath}.2026-05-06T09-00-00-508Z.bak`,
      shortcutsFile("Old"),
    );
    await writeFile(
      `${filePath}.2026-05-06T10-00-00-508Z.bak`,
      shortcutsFile("New"),
    );

    await restoreLatestShortcutBackup(rootPath, userId, noGuard);
    expect(await readShortcuts(rootPath, userId)).toMatchObject([
      { appName: "New" },
    ]);
  });

  test("previews shortcut backup prune by age", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const userId = "123";
    const filePath = path.join(
      rootPath,
      "userdata",
      userId,
      "config",
      "shortcuts.vdf",
    );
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

describe("restoring safely", () => {
  test("backs up the file it replaces", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const filePath = await createCollectionFile(
      rootPath,
      "123",
      namespace("current"),
    );
    const shortcutsPath = await createShortcutsFile(rootPath, "123", "Current");
    const backupPath = `${filePath}.2026-05-06T09-00-00-508Z.bak`;
    const shortcutBackupPath = `${shortcutsPath}.2026-05-06T09-00-00-508Z.bak`;
    await writeFile(backupPath, namespace("backup"));
    await writeFile(shortcutBackupPath, shortcutsFile("Backup"));

    const collections = await restoreLatestCollectionBackup(
      rootPath,
      "123",
      noGuard,
    );
    const shortcuts = await restoreLatestShortcutBackup(
      rootPath,
      "123",
      noGuard,
    );

    expect(await readFile(collections.backupPath!, "utf8")).toBe(
      namespace("current"),
    );
    expect(
      parseShortcutsBuffer(await readFile(shortcuts.backupPath!)),
    ).toMatchObject([{ appName: "Current" }]);
    expect(await listCollectionBackups(rootPath, "123")).toHaveLength(2);
  });

  test("rejects files that aren't valid backups", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const filePath = await createCollectionFile(
      rootPath,
      "123",
      namespace("current"),
    );
    const junkPath = path.join(rootPath, "junk.bak");
    await writeFile(junkPath, "junk");

    await expect(
      restoreCollectionBackup(rootPath, "123", junkPath, noGuard),
    ).rejects.toThrow(SteamDataParseError);
    await expect(
      restoreShortcutBackup(rootPath, "123", junkPath, noGuard),
    ).rejects.toThrow(SteamDataParseError);
    expect(await readFile(filePath, "utf8")).toBe(namespace("current"));
  });

  test("restores backups with entries that can't be read", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const contents = JSON.stringify([
      ["user-collections.good", { value: '{"id":"good","name":"Good"}' }],
      ["user-collections.damaged", { value: "" }],
    ]);
    const filePath = await createCollectionFile(rootPath, "123", contents);
    const onSkipped = mock();
    const { collections, backups } = new SteamClient({
      rootPath,
      userId: "123",
      onSkipped,
    });

    await collections.addApps("good", [111111], noGuard);
    await backups.restoreLatest(noGuard);

    expect(await readFile(filePath, "utf8")).toBe(contents);
    expect(onSkipped).toHaveBeenCalledTimes(1);
  });

  test("reports damaged entries before restoring them", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const filePath = await createCollectionFile(
      rootPath,
      "123",
      namespace("current"),
    );
    await createShortcutsFile(rootPath, "123", "Current");
    const backupPath = path.join(rootPath, "manual.bak");
    const messages: string[] = [];
    const steam = new SteamClient({
      rootPath,
      userId: "123",
      onSkipped: (error) => {
        messages.push(error.message);
        throw error;
      },
    });

    await writeFile(
      backupPath,
      JSON.stringify([
        ["user-collections.good", { value: '{"id":"good","name":"Good"}' }],
        ["user-collections.damaged", { value: "{" }],
      ]),
    );
    await expect(steam.backups.restore(backupPath, noGuard)).rejects.toThrow();
    const [good] = createShortcut([], { appName: "Good", exe: "run.sh" });
    await writeFile(
      backupPath,
      stringifyBinaryVdf({ shortcuts: { "0": good!.raw, "1": "damaged" } }),
    );
    await expect(
      steam.shortcuts.restoreBackup(backupPath, noGuard),
    ).rejects.toThrow();

    expect(messages).toHaveLength(2);
    expect(messages[0]).toStartWith(
      "Restoring damaged entry user-collections.damaged",
    );
    expect(messages[1]).toBe(
      "Restoring damaged entry 1: Expected 1 to be an object",
    );
    expect(await readFile(filePath, "utf8")).toBe(namespace("current"));
    expect(await readShortcuts(rootPath, "123")).toMatchObject([
      { appName: "Current" },
    ]);
  });

  test.each([
    [
      ["user-collections.a", { value: '{"id":"a","name":"A"}' }],
      ["key", null],
    ],
    [["user-collections.a", { is_deleted: true }], null],
    [["key", {}], "text"],
  ])("undoes edits of files with odd entries: %j", async (...entries) => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const contents = JSON.stringify(entries);
    const filePath = await createCollectionFile(rootPath, "123", contents);
    const messages: string[] = [];
    const steam = new SteamClient({
      rootPath,
      userId: "123",
      onSkipped: (error) => messages.push(error.message),
    });

    await steam.collections.create({ name: "New" }, noGuard);
    expect(await readFile(filePath, "utf8")).not.toBe(contents);
    await steam.backups.restoreLatest(noGuard);

    expect(await readFile(filePath, "utf8")).toBe(contents);
    expect(messages).toEqual([
      "Restoring damaged entry 1: Expected a key and an object",
    ]);
  });

  test("rejects backups with nothing that can be read", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const filePath = await createCollectionFile(
      rootPath,
      "123",
      namespace("current"),
    );
    await createShortcutsFile(rootPath, "123", "Current");
    const backupPath = path.join(rootPath, "manual.bak");

    for (const contents of [
      '["user-collections.a"]',
      '[["user-collections.a", null]]',
      '[["key", null]]',
      '[["user-collections.a", { "value": "{" }]]',
      '[["user-collections.a", { "value": 5 }]]',
      '[["user-collections.a", {}], ["key", {}]]',
    ]) {
      await writeFile(backupPath, contents);
      await expect(
        restoreCollectionBackup(rootPath, "123", backupPath, noGuard),
      ).rejects.toThrow(SteamDataParseError);
    }
    await writeFile(
      backupPath,
      stringifyBinaryVdf({ shortcuts: { "0": "damaged" } }),
    );
    await expect(
      restoreShortcutBackup(rootPath, "123", backupPath, noGuard),
    ).rejects.toThrow(SteamDataParseError);

    expect(await readFile(filePath, "utf8")).toBe(namespace("current"));
    expect(await readShortcuts(rootPath, "123")).toHaveLength(1);
  });

  // The fake "ps" is a shell script, which Windows can't run.
  test.skipIf(process.platform === "win32")(
    "doesn't write while Steam is running",
    async () => {
      const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
      const filePath = await createCollectionFile(
        rootPath,
        "123",
        namespace("current"),
      );
      const shortcutsPath = await createShortcutsFile(
        rootPath,
        "123",
        "Current",
      );
      await writeFile(
        `${filePath}.2026-05-06T09-00-00-508Z.bak`,
        namespace("backup"),
      );
      await writeFile(
        `${shortcutsPath}.2026-05-06T09-00-00-508Z.bak`,
        shortcutsFile("Backup"),
      );

      const { PATH } = process.env;
      process.env.PATH = await createFakePs(rootPath, "steam");
      try {
        const steam = new SteamClient({ rootPath, userId: "123" });
        await expect(steam.backups.restoreLatest()).rejects.toThrow(
          SteamRunningError,
        );
        await expect(steam.shortcuts.restoreLatestBackup()).rejects.toThrow(
          SteamRunningError,
        );
      } finally {
        process.env.PATH = PATH;
      }

      expect(await readFile(filePath, "utf8")).toBe(namespace("current"));
      expect(await readShortcuts(rootPath, "123")).toMatchObject([
        { appName: "Current" },
      ]);
    },
  );
});

async function createFakePs(parent: string, output: string): Promise<string> {
  const directory = path.join(parent, "bin");
  await mkdir(directory);
  await writeFile(path.join(directory, "ps"), `#!/bin/sh\necho "${output}"\n`, {
    mode: 0o755,
  });
  return directory;
}

describe("backup pruning", () => {
  test("selects nothing when no retention options are provided", () => {
    const backups = [
      {
        path: "newest",
        originalPath: "file",
        createdAt: new Date("2026-05-06T12:00:00.000Z"),
      },
    ];

    expect(selectBackupsToPrune(backups)).toEqual([]);
  });

  test("rejects values that would delete too much or nothing", () => {
    for (const keepLatest of [Number.NaN, -1, 1.5, null as never]) {
      expect(() => selectBackupsToPrune([], { keepLatest })).toThrow(
        RangeError,
      );
    }
    expect(() =>
      selectBackupsToPrune([], { olderThan: new Date("never") }),
    ).toThrow(RangeError);
  });

  test("keeps latest backups before applying age filter", () => {
    const backups = [
      {
        path: "newest",
        originalPath: "file",
        createdAt: new Date("2026-05-06T12:00:00.000Z"),
      },
      {
        path: "middle",
        originalPath: "file",
        createdAt: new Date("2026-05-06T10:00:00.000Z"),
      },
      {
        path: "oldest",
        originalPath: "file",
        createdAt: new Date("2026-05-06T08:00:00.000Z"),
      },
    ];

    expect(
      selectBackupsToPrune(backups, {
        keepLatest: 1,
        olderThan: new Date("2026-05-06T11:00:00.000Z"),
      }),
    ).toMatchObject([{ path: "middle" }, { path: "oldest" }]);
  });
});
