import { expect, mock, test } from "bun:test";
import * as fs from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { SteamDataError, SteamDataNotFoundError } from "../src/errors.ts";
import { getCollectionsPath, getShortcutsPath } from "../src/paths.ts";
import { SteamClient } from "../src/steam-client.ts";

const { chmod, lstat, mkdir, mkdtemp, readFile, readdir, rename, stat } = fs;
const { symlink, writeFile } = fs;

const noGuard = { guardSteamProcess: false };
const shortcut = { appId: 17, appName: "Example", exe: "run.sh" };

async function createClient(): Promise<SteamClient> {
  const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
  await mkdir(path.join(rootPath, "userdata", "1"), { recursive: true });
  const steam = new SteamClient({ rootPath, userId: "1" });
  await steam.shortcuts.create(shortcut, noGuard);
  await steam.collections.create({ name: "One" }, noGuard);
  return steam;
}

async function listTree(folder: string): Promise<string[]> {
  return (await readdir(folder, { recursive: true })).sort();
}

function changes(steam: SteamClient): Array<() => Promise<unknown>> {
  return [
    () => steam.shortcuts.create({ appName: "New", exe: "new.sh" }, noGuard),
    () => steam.shortcuts.restoreLatestBackup(noGuard),
    () => steam.shortcuts.pruneBackups({ keepLatest: 0 }),
    () => steam.collections.create({ name: "New" }, noGuard),
    () => steam.backups.restoreLatest(noGuard),
    () => steam.backups.prune({ keepLatest: 0 }),
  ];
}

test.each(["", "0", "..", "1/../1", "notes"])(
  "rejects %p as a user id",
  async (userId) => {
    const steam = await createClient();
    const userDataPath = path.join(steam.rootPath, "userdata");
    await mkdir(path.join(userDataPath, "0"));
    await mkdir(path.join(userDataPath, "notes"));
    const before = await listTree(steam.rootPath);

    for (const change of changes(steam.forUser(userId))) {
      await expect(change()).rejects.toThrow(SteamDataNotFoundError);
    }
    expect(await listTree(steam.rootPath)).toEqual(before);
    expect(await steam.users()).toEqual(["1"]);
  },
);

test("doesn't change the files of a user through a link to its folder", async () => {
  const steam = await createClient();
  const { rootPath } = steam;
  await steam.shortcuts.update(17, { hidden: true }, noGuard);
  await steam.collections.create({ name: "Two" }, noGuard);
  await symlink("1", path.join(rootPath, "userdata", "2"));
  await mkdir(path.join(rootPath, "userdata", "3"));
  await symlink("../1/config", path.join(rootPath, "userdata", "3", "config"));
  const before = await listTree(rootPath);

  for (const userId of ["2", "3"]) {
    for (const change of changes(steam.forUser(userId))) {
      await expect(change()).rejects.toThrow(SteamDataError);
    }
  }
  expect(await listTree(rootPath)).toEqual(before);
  expect(await steam.shortcuts.list()).toHaveLength(1);
});

test("keeps a file that is a link, and what it links to", async () => {
  const steam = await createClient();
  const filePath = getShortcutsPath(steam.rootPath, "1");
  const targetPath = path.join(steam.rootPath, "shortcuts.vdf");
  await rename(filePath, targetPath);
  await symlink(targetPath, filePath);

  await expect(steam.shortcuts.delete(17, noGuard)).rejects.toThrow(filePath);
  expect((await lstat(filePath)).isSymbolicLink()).toBe(true);
  expect(await steam.shortcuts.list()).toHaveLength(1);
});

test("applies parallel writes made through two paths of the same folder", async () => {
  const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
  await mkdir(path.join(rootPath, "userdata", "1"), { recursive: true });
  await symlink(rootPath, `${rootPath}-link`);

  await Promise.all(
    [rootPath, `${rootPath}-link`].map((root) =>
      new SteamClient({ rootPath: root }).collections.create(
        { name: root },
        noGuard,
      ),
    ),
  );

  const steam = new SteamClient({ rootPath });
  expect(await steam.collections.list()).toHaveLength(2);
  expect(await steam.backups.list()).toHaveLength(1);
});

// Windows doesn't have these permissions.
test.skipIf(process.platform === "win32")(
  "keeps private files private",
  async () => {
    const steam = await createClient();
    const filePath = getShortcutsPath(steam.rootPath, "1");
    await chmod(filePath, 0o600);

    const result = await steam.shortcuts.update(17, { hidden: true }, noGuard);

    expect((await stat(filePath)).mode & 0o777).toBe(0o600);
    expect((await stat(result.backupPath!)).mode & 0o777).toBe(0o600);
  },
);

test("leaves nothing behind when the disk is full", async () => {
  const steam = await createClient();
  const filePath = getCollectionsPath(steam.rootPath, "1");
  const folder = path.dirname(filePath);
  await steam.collections.create({ name: "Two" }, noGuard);
  const before = await listTree(folder);
  const contents = await readFile(filePath);

  const original = { ...fs };
  await mock.module("node:fs/promises", () => ({
    ...original,
    writeFile: async (target: string, data: Buffer, options?: object) => {
      await writeFile(target, data.subarray(0, 4), options);
      throw new Error("ENOSPC");
    },
  }));
  try {
    await expect(
      steam.collections.create({ name: "Three" }, noGuard),
    ).rejects.toThrow("ENOSPC");
  } finally {
    await mock.module("node:fs/promises", () => original);
  }

  expect(await listTree(folder)).toEqual(before);
  expect(await readFile(filePath)).toEqual(contents);
  await steam.backups.restoreLatest(noGuard);
  expect(await steam.collections.list()).toMatchObject([{ name: "One" }]);
});

test("leaves no new backup when the file can't be replaced", async () => {
  const steam = await createClient();
  const original = { ...fs };
  await mock.module("node:fs/promises", () => ({
    ...original,
    rename: async (from: string, to: string) => {
      if (!to.endsWith(".bak")) throw new Error("EPERM");
      await rename(from, to);
    },
  }));
  try {
    await expect(
      steam.collections.create({ name: "Two" }, noGuard),
    ).rejects.toThrow("EPERM");
  } finally {
    await mock.module("node:fs/promises", () => original);
  }

  expect(await steam.backups.list()).toEqual([]);
  expect(await steam.collections.list()).toHaveLength(1);
});

test("doesn't take a failing disk for a missing file", async () => {
  const steam = await createClient();
  const original = { ...fs };
  await mock.module("node:fs/promises", () => ({
    ...original,
    readFile: () =>
      Promise.reject(Object.assign(new Error("Disk error"), { code: "EIO" })),
  }));
  try {
    await expect(
      steam.collections.create({ name: "Two" }, noGuard),
    ).rejects.toThrow("Disk error");
    await expect(steam.collections.list()).rejects.toThrow("Disk error");
  } finally {
    await mock.module("node:fs/promises", () => original);
  }

  expect(await steam.collections.list()).toMatchObject([{ name: "One" }]);
});

test("restores the latest backup in parallel like one after the other", async () => {
  const steam = await createClient();
  await steam.shortcuts.create({ appName: "Two", exe: "two.sh" }, noGuard);
  await steam.collections.create({ name: "Two" }, noGuard);

  await Promise.all([
    steam.shortcuts.restoreLatestBackup(noGuard),
    steam.shortcuts.restoreLatestBackup(noGuard),
    steam.backups.restoreLatest(noGuard),
    steam.backups.restoreLatest(noGuard),
  ]);

  expect(await steam.shortcuts.list()).toHaveLength(2);
  expect(await steam.collections.list()).toHaveLength(2);
});
