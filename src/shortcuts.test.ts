import { describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import path from "node:path";
import { getShortcutsPath } from "./paths";
import { parseShortcutsBuffer, readRawShortcuts, readShortcuts } from "./shortcuts";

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

    await expect(readShortcuts(rootPath, userId)).resolves.toMatchObject([{ appName: "Example Adventure" }]);
    await expect(readRawShortcuts(rootPath, userId)).resolves.toMatchObject({ shortcuts: { "0": { AppName: "Example Adventure" } } });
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
