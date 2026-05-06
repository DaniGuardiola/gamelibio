import { describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import path from "node:path";
import { getShortcutsPath } from "./paths";
import {
  createShortcut,
  createShortcutAppId,
  deleteShortcut,
  parseShortcutsBuffer,
  readRawShortcuts,
  readShortcuts,
  stringifyShortcuts,
  updateShortcut,
  writeShortcuts,
} from "./shortcuts";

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
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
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
    const appId = createShortcutAppId('"/home/deck/Games/example/run.sh"', "Example Game");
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

    expect(created).toMatchObject([{ appId, appName: "Example Game", tags: ["Imported"] }]);
    expect(updated).toMatchObject([{ appId, appName: "Example Game Updated", tags: ["Done"] }]);
    expect(deleted).toEqual([]);
  });

  test("writes shortcuts to the user config path", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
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

  test("returns empty data when shortcuts file is missing", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));

    await expect(readShortcuts(rootPath, "123")).resolves.toEqual([]);
    await expect(readRawShortcuts(rootPath, "123")).resolves.toEqual({ shortcuts: {} });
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
        stringValue("icon", "/home/deck/Games/example-launcher/example-game.ico"),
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
        object("tags", [stringValue("1", "Imported"), stringValue("0", "Backlog")]),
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
