import { describe, expect, test } from "bun:test";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  parseLibraryFolders,
  readAppManifest,
  readInstalledApps,
  readLibraryFolders,
} from "./library-folders";
import { parseVdf } from "./vdf";

describe("parseLibraryFolders", () => {
  test("maps libraryfolders.vdf into typed folders with raw data", () => {
    const root = parseVdf(`
      "libraryfolders"
      {
        "0"
        {
          "path" "/steam"
          "label" ""
          "contentid" "abc"
          "totalsize" "1000"
          "apps"
          {
            "222222" "5555555555"
          }
        }
      }
    `);

    expect(parseLibraryFolders(root)).toEqual([
      {
        index: 0,
        path: "/steam",
        steamPath: "/steam",
        label: "",
        contentId: "abc",
        totalSize: 1000n,
        apps: {
          "222222": 5555555555n,
        },
        raw: {
          path: "/steam",
          label: "",
          contentid: "abc",
          totalsize: "1000",
          apps: {
            "222222": "5555555555",
          },
        },
      },
    ]);
  });
});

describe("library folder readers", () => {
  test("reads installed app manifests asynchronously", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    await mkdir(path.join(rootPath, "steamapps"), { recursive: true });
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
			"222222"		"5555555555"
		}
	}
}
`,
    );
    await writeFile(
      path.join(rootPath, "steamapps", "appmanifest_222222.acf"),
      `"AppState"
{
	"appid"		"222222"
	"name"		"Example Survival"
	"installdir"		"ExampleSurvival"
	"SizeOnDisk"		"5555555555"
	"LastUpdated"		"1711111111"
}
`,
    );

    await expect(readLibraryFolders(rootPath)).resolves.toHaveLength(1);
    await expect(readInstalledApps(rootPath)).resolves.toMatchObject([
      {
        appId: 222222,
        name: "Example Survival",
        installDir: "ExampleSurvival",
        sizeOnDisk: 5555555555n,
      },
    ]);
  });

  test("reads a single app manifest", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const manifestPath = path.join(rootPath, "steamapps", "appmanifest_111111.acf");
    await mkdir(path.dirname(manifestPath), { recursive: true });
    await writeFile(
      manifestPath,
      `"AppState"
{
	"appid"		"111111"
	"name"		"Example Puzzle"
}
`,
    );

    await expect(readAppManifest(manifestPath, rootPath)).resolves.toMatchObject({
      appId: 111111,
      name: "Example Puzzle",
      libraryPath: rootPath,
      manifestPath,
    });
  });
});
