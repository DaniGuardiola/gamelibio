import { describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { stringifyBinaryVdf } from "../src/binary-vdf.ts";
import { SteamDataParseError } from "../src/errors.ts";
import { getShortcutsPath } from "../src/paths.ts";
import type { SteamShortcut } from "../src/types.ts";
import {
  createShortcut,
  createShortcutAppId,
  deleteShortcut,
  parseShortcuts,
  parseShortcutsBuffer,
  readRawShortcuts,
  readShortcuts,
  stringifyShortcuts,
  updateShortcut,
  writeShortcuts,
} from "../src/shortcuts.ts";

describe("shortcuts", () => {
  test("parses shortcuts.vdf into clean shortcut objects", () => {
    expect(parseShortcutsBuffer(shortcutsFixture())).toMatchObject([
      {
        index: 0,
        appId: -123456789,
        appName: "Example Adventure",
        exe: '"/home/deck/Games/example-launcher/example-game"',
        startDir: "/home/deck/Games/example-launcher",
        launchOptions: '"example://launch/123/0"',
        hidden: false,
        allowDesktopConfig: true,
        allowOverlay: true,
        openVr: false,
        devkit: false,
        devkitGameId: "example-importer",
        tags: ["Backlog", "Imported"],
      },
    ]);
  });

  test("reads shortcuts from the user config path", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const userId = "123";
    const shortcutsPath = getShortcutsPath(rootPath, userId);
    await mkdir(path.dirname(shortcutsPath), { recursive: true });
    await writeFile(shortcutsPath, shortcutsFixture());

    await expect(readShortcuts(rootPath, userId)).resolves.toMatchObject([
      { appName: "Example Adventure" },
    ]);
    await expect(readRawShortcuts(rootPath, userId)).resolves.toMatchObject({
      shortcuts: { "0": { AppName: "Example Adventure" } },
    });
  });

  test("round trips shortcuts.vdf writes", () => {
    const [shortcut] = parseShortcutsBuffer(shortcutsFixture());
    const roundTrip = parseShortcutsBuffer(stringifyShortcuts([shortcut!]));

    expect(roundTrip).toMatchObject([
      { appName: "Example Adventure", tags: ["Backlog", "Imported"] },
    ]);
  });

  test("creates, updates, and deletes shortcuts in memory", () => {
    const appId = createShortcutAppId(
      '"/home/deck/Games/example/run.sh"',
      "Example Game",
    );
    const created = createShortcut([], {
      appName: "Example Game",
      exe: '"/home/deck/Games/example/run.sh"',
      startDir: "/home/deck/Games/example",
      tags: ["Imported"],
    });
    const updated = updateShortcut(created, appId, {
      appName: "Example Game Updated",
      tags: ["Done"],
    });
    const deleted = deleteShortcut(updated, appId);

    expect(created).toMatchObject([
      { appId, appName: "Example Game", tags: ["Imported"] },
    ]);
    expect(updated).toMatchObject([
      { appId, appName: "Example Game Updated", tags: ["Done"] },
    ]);
    expect(deleted).toEqual([]);
  });

  test("keeps fields it doesn't know when updating a shortcut", () => {
    const [shortcut] = parseShortcutsBuffer(shortcutsFixture());
    const raw = { ...shortcut!.raw, FlatpakAppID: "org.example.Game" };

    const updated = updateShortcut([{ ...shortcut!, raw }], -123456789, {
      tags: ["Done"],
    });

    expect(parseShortcutsBuffer(stringifyShortcuts(updated))).toMatchObject([
      { tags: ["Done"], raw: { FlatpakAppID: "org.example.Game" } },
    ]);
  });

  test("accepts unsigned app ids", () => {
    const created = createShortcut([], {
      appId: 3000000000,
      appName: "Example Game",
      exe: "run.sh",
    });
    const saved = parseShortcutsBuffer(stringifyShortcuts(created));

    expect(created[0]!.appId).toBe(-1294967296);
    expect(saved[0]!.appId).toBe(-1294967296);
    expect(updateShortcut(saved, 3000000000, { hidden: true })).toMatchObject([
      { appId: -1294967296, hidden: true },
    ]);
    expect(deleteShortcut(saved, 3000000000)).toEqual([]);
  });

  test.each([2 ** 32 + 5, -(2 ** 31) - 1, 5.5, Number.NaN, Infinity])(
    "rejects %p as an app id",
    (appId) => {
      const input = { appId: 5, appName: "Example Game", exe: "run.sh" };
      const shortcuts = createShortcut([], input);

      for (const edit of [
        () => createShortcut([], { ...input, appId }),
        () => updateShortcut(shortcuts, appId, { hidden: true }),
        () => deleteShortcut(shortcuts, appId),
        () => stringifyShortcuts([{ ...shortcuts[0]!, appId }]),
      ]) {
        expect(edit).toThrow(SteamDataParseError);
      }
    },
  );

  test("doesn't write text that would make the file unreadable", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    await mkdir(path.join(rootPath, "userdata", "123"), { recursive: true });
    const shortcuts = createShortcut([], { appName: "Example", exe: "run.sh" });
    const options = { guardSteamProcess: false };
    await writeShortcuts(rootPath, "123", shortcuts, options);
    const [{ appId }] = shortcuts as [SteamShortcut];

    await expect(
      writeShortcuts(
        rootPath,
        "123",
        updateShortcut(shortcuts, appId, { launchOptions: "x\0y" }),
        options,
      ),
    ).rejects.toThrow("null character");
    expect(await readShortcuts(rootPath, "123")).toHaveLength(1);
  });

  test("doesn't choose between shortcuts with the same id", () => {
    const [shortcut] = createShortcut([], { appName: "A", exe: "a", appId: 1 });
    const shortcuts = [shortcut!, shortcut!];

    expect(() => updateShortcut(shortcuts, 1, { hidden: true })).toThrow(
      "Several shortcuts have the id 1",
    );
    expect(() => deleteShortcut(shortcuts, 1)).toThrow(
      "Several shortcuts have the id 1",
    );
  });

  test("keeps the other contents of the file", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const filePath = getShortcutsPath(rootPath, "123");
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, stringifyBinaryVdf({ Shortcuts: {}, other: 7 }));

    await writeShortcuts(rootPath, "123", [], { guardSteamProcess: false });

    expect(await readRawShortcuts(rootPath, "123")).toEqual({
      Shortcuts: {},
      other: 7,
    });
  });

  test.each([
    // A shortcut whose name has a byte that isn't UTF-8.
    ["text", "\0shortcuts\0\x000\0\x01AppName\0caf\xe9\0\b\b\b"],
    ["repeated entries", "\0shortcuts\0\x000\0\b\x000\0\b\b\b"],
  ])("doesn't write when it would lose %s", async (_, contents) => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const filePath = getShortcutsPath(rootPath, "123");
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, contents, "latin1");

    await expect(readRawShortcuts(rootPath, "123")).resolves.toBeDefined();
    await expect(
      writeShortcuts(rootPath, "123", [], { guardSteamProcess: false }),
    ).rejects.toThrow(SteamDataParseError);
    expect(await readFile(filePath, "latin1")).toBe(contents);
  });

  test("clears optional fields updated to undefined", () => {
    const created = createShortcut([], {
      appId: -5,
      appName: "Example Game",
      exe: "run.sh",
      lastPlayTime: new Date("2026-05-03T15:07:17.000Z"),
    });

    const [updated] = updateShortcut(created, -5, { lastPlayTime: undefined });

    expect(updated!.lastPlayTime).toBeUndefined();
    expect(updated!.raw.LastPlayTime).toBe(0);
  });

  test("writes shortcuts to the user config path", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const userId = "123";
    await mkdir(path.join(rootPath, "userdata", userId), { recursive: true });
    const [shortcut] = parseShortcutsBuffer(shortcutsFixture());

    const result = await writeShortcuts(rootPath, userId, [shortcut!], {
      guardSteamProcess: false,
    });

    expect(result.path).toBe(getShortcutsPath(rootPath, userId));
    expect(result.backupPath).toBeUndefined();
    await expect(readShortcuts(rootPath, userId)).resolves.toMatchObject([
      { appName: "Example Adventure" },
    ]);
  });

  test("uses Steam's defaults for missing fields", () => {
    const [shortcut] = parseShortcuts({
      shortcuts: { "0": { appid: -5, AppName: "Example Game", Exe: "run.sh" } },
    });

    expect(shortcut).toMatchObject({
      appId: -5,
      startDir: "",
      hidden: false,
      allowDesktopConfig: true,
      allowOverlay: true,
      tags: [],
    });
  });

  test("ignores the case of field names, and keeps it when writing", () => {
    const raw = { appid: -5, appname: "Example Game", exe: "run.sh" };
    const shortcuts = parseShortcuts({ shortcuts: { "0": raw } });

    const [updated] = updateShortcut(shortcuts, -5, { appName: "New name" });

    expect(shortcuts).toMatchObject([
      { appName: "Example Game", exe: "run.sh" },
    ]);
    expect(updated!.raw).toMatchObject({ appname: "New name", exe: "run.sh" });
    expect(updated!.raw).not.toHaveProperty("AppName");
  });

  test("skips and reports shortcuts it can't read, and keeps them when writing", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const shortcutsPath = getShortcutsPath(rootPath, "123");
    const good = { appid: -5, AppName: "Example Game", Exe: "run.sh" };
    const bad = { appid: -6, AppName: 1, Exe: "other.sh" };
    await mkdir(path.dirname(shortcutsPath), { recursive: true });
    await writeFile(
      shortcutsPath,
      stringifyBinaryVdf({ shortcuts: { "0": bad, "1": good } }),
    );
    const skipped: string[] = [];

    const shortcuts = await readShortcuts(rootPath, "123", {
      onSkipped: (error) => skipped.push(error.message),
    });
    await writeShortcuts(
      rootPath,
      "123",
      updateShortcut(shortcuts, -5, { hidden: true }),
      { guardSteamProcess: false },
    );

    expect(shortcuts).toMatchObject([{ appName: "Example Game" }]);
    expect(skipped).toEqual([
      "Skipped shortcut 0: Expected AppName to be a string",
    ]);
    expect(await readRawShortcuts(rootPath, "123")).toMatchObject({
      shortcuts: { "0": { appid: -5, IsHidden: 1 }, "1": bad },
    });
  });

  test("returns empty data when shortcuts file is missing", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));

    await expect(readShortcuts(rootPath, "123")).resolves.toEqual([]);
    await expect(readRawShortcuts(rootPath, "123")).resolves.toEqual({
      shortcuts: {},
    });
  });
});

function shortcutsFixture(): Uint8Array {
  return binaryVdf([
    object("shortcuts", [
      object("0", [
        int32Value("appid", -123456789),
        stringValue("AppName", "Example Adventure"),
        stringValue("Exe", '"/home/deck/Games/example-launcher/example-game"'),
        stringValue("StartDir", "/home/deck/Games/example-launcher"),
        stringValue(
          "icon",
          "/home/deck/Games/example-launcher/example-game.ico",
        ),
        stringValue("ShortcutPath", ""),
        stringValue("LaunchOptions", '"example://launch/123/0"'),
        int32Value("IsHidden", 0),
        int32Value("AllowDesktopConfig", 1),
        int32Value("AllowOverlay", 1),
        int32Value("openvr", 0),
        int32Value("Devkit", 0),
        stringValue("DevkitGameID", "example-importer"),
        int32Value("DevkitOverrideAppID", 0),
        int32Value("LastPlayTime", 0),
        object("tags", [
          stringValue("1", "Imported"),
          stringValue("0", "Backlog"),
        ]),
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
