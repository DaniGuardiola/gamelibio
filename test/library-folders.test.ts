import { describe, expect, test } from "bun:test";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  parseLibraryFolders,
  readAppManifest,
  readInstalledApps,
  readLibraryFolders,
} from "../src/library-folders.ts";
import { parseVdf } from "../src/vdf.ts";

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
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    await mkdir(path.join(rootPath, "steamapps"), { recursive: true });
    await writeFile(
      path.join(rootPath, "steamapps", "libraryfolders.vdf"),
      `"libraryfolders"
{
	"0"
	{
		"path"		${JSON.stringify(rootPath)}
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

  test("skips and reports app manifests it can't read", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const steamAppsPath = path.join(rootPath, "steamapps");
    await mkdir(steamAppsPath);
    await writeFile(
      path.join(steamAppsPath, "libraryfolders.vdf"),
      `"libraryfolders" { "0" { "path" ${JSON.stringify(rootPath)} } }`,
    );
    await writeFile(
      path.join(steamAppsPath, "appmanifest_111111.acf"),
      '"AppState" { "appid" "111111" "name" "Example Puzzle" }',
    );
    await writeFile(path.join(steamAppsPath, "appmanifest_222222.acf"), "");
    await writeFile(
      path.join(steamAppsPath, "appmanifest_333333.acf"),
      "\0\0\0\0",
    );
    const skipped: string[] = [];

    const apps = await readInstalledApps(rootPath, {
      onSkipped: (error) => skipped.push(error.message),
    });

    expect(apps).toMatchObject([{ appId: 111111 }]);
    expect(skipped).toHaveLength(2);
    expect(skipped.join()).toContain("appmanifest_222222.acf: Missing");
    expect(skipped.join()).toContain("appmanifest_333333.acf: ");
  });

  test("reads a single app manifest", async () => {
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
    const manifestPath = path.join(
      rootPath,
      "steamapps",
      "appmanifest_111111.acf",
    );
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

    await expect(
      readAppManifest(manifestPath, rootPath),
    ).resolves.toMatchObject({
      appId: 111111,
      name: "Example Puzzle",
      libraryPath: rootPath,
      manifestPath,
    });
  });
});
