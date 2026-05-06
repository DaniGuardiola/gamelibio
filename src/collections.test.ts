import { describe, expect, test } from "bun:test";
import { mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  addAppsToCollectionInNamespace,
  applyCollections,
  createCollectionInNamespace,
  deleteCollectionInNamespace,
  exportCollections,
  importCollectionsIntoNamespace,
  parseCollections,
  parseRawCollectionsNamespace,
  readCollections,
  removeAppsFromCollectionInNamespace,
  renameCollectionInNamespace,
  writeCollections,
} from "./collections";

const namespaceJson = JSON.stringify([
  [
    "user-collections.from-tag-Puzzles",
    {
      key: "user-collections.from-tag-Puzzles",
      timestamp: 1711111111,
      value: JSON.stringify({
        id: "from-tag-Puzzles",
        name: "Puzzles",
        added: [111111, 555555],
        removed: [666666],
      }),
      version: "14",
    },
  ],
  [
    "OtherKey",
    {
      key: "OtherKey",
      value: "{}",
    },
  ],
]);

describe("parseCollections", () => {
  test("extracts clean collection objects while preserving raw", () => {
    const collections = parseCollections(parseRawCollectionsNamespace(namespaceJson));

    expect(collections).toMatchObject([
      {
        id: "from-tag-Puzzles",
        name: "Puzzles",
        appIds: [111111, 555555],
        removedAppIds: [666666],
        isDeleted: false,
        key: "user-collections.from-tag-Puzzles",
        version: "14",
      },
    ]);
    expect(collections[0]?.raw.value).toContain("Puzzles");
  });
});

describe("applyCollections", () => {
  test("updates collection values and keeps unrelated keys", () => {
    const namespace = parseRawCollectionsNamespace(namespaceJson);
    const [collection] = parseCollections(namespace);

    const next = applyCollections(namespace, [
      {
        ...collection!,
        name: "Puzzle Games",
        appIds: [111111],
      },
    ]);

    expect(next[1]).toEqual(namespace[1]);
    expect(parseCollections(next)).toMatchObject([
      {
        name: "Puzzle Games",
        appIds: [111111],
        removedAppIds: [666666],
      },
    ]);
  });
});

describe("collection namespace mutations", () => {
  test("creates collections with stable generated ids and unique apps", () => {
    const next = createCollectionInNamespace(parseRawCollectionsNamespace(namespaceJson), {
      name: "Local Co-op",
      appIds: [111111, 111111, 222222],
    });

    expect(parseCollections(next)).toMatchObject([
      {
        id: "uc-local-co-op",
        name: "Local Co-op",
        appIds: [111111, 222222],
      },
      {
        name: "Puzzles",
      },
    ]);
  });

  test("renames, adds, removes, and soft-deletes collections", () => {
    const namespace = parseRawCollectionsNamespace(namespaceJson);
    const renamed = renameCollectionInNamespace(namespace, "from-tag-Puzzles", "Puzzle Games");
    const withApps = addAppsToCollectionInNamespace(renamed, "from-tag-Puzzles", [222222, 111111]);
    const withoutApps = removeAppsFromCollectionInNamespace(withApps, "from-tag-Puzzles", [555555]);
    const deleted = deleteCollectionInNamespace(withoutApps, "from-tag-Puzzles");

    expect(parseCollections(deleted)).toMatchObject([
      {
        name: "Puzzle Games",
        appIds: [111111, 222222],
        removedAppIds: [666666, 555555],
        isDeleted: true,
      },
    ]);
  });
});

describe("collection import and export", () => {
  test("exports active collections to portable data", () => {
    const exported = exportCollections(
      parseCollections(parseRawCollectionsNamespace(namespaceJson)),
    );

    expect(exported).toEqual({
      version: 1,
      collections: [
        {
          id: "from-tag-Puzzles",
          name: "Puzzles",
          appIds: [111111, 555555],
        },
      ],
    });
  });

  test("merges imported collections by name", () => {
    const next = importCollectionsIntoNamespace(parseRawCollectionsNamespace(namespaceJson), {
      version: 1,
      collections: [
        { name: "Puzzles", appIds: [222222] },
        { name: "Arcade", appIds: [333333] },
      ],
    });

    expect(parseCollections(next)).toMatchObject([
      { name: "Arcade", appIds: [333333] },
      { name: "Puzzles", appIds: [222222], removedAppIds: [] },
    ]);
  });

  test("replaces collections when requested", () => {
    const next = importCollectionsIntoNamespace(
      parseRawCollectionsNamespace(namespaceJson),
      {
        version: 1,
        collections: [{ name: "Arcade", appIds: [333333] }],
      },
      { mode: "replace" },
    );

    expect(parseCollections(next)).toMatchObject([
      { name: "Arcade", appIds: [333333], isDeleted: false },
      { name: "Puzzles", isDeleted: true },
    ]);
  });
});

describe("collection file io", () => {
  test("reads and writes collections with a backup by default", async () => {
    const rootPath = await mkdtemp(path.join("/tmp", "gamelibio-"));
    const userId = "123";
    const collectionsPath = path.join(
      rootPath,
      "userdata",
      userId,
      "config",
      "cloudstorage",
      "cloud-storage-namespace-1.json",
    );
    await mkdir(path.dirname(collectionsPath), { recursive: true });
    await writeFile(collectionsPath, namespaceJson);

    const collections = await readCollections(rootPath, userId);
    const result = await writeCollections(
      rootPath,
      userId,
      [{ ...collections[0]!, name: "Puzzle Games" }],
      {
        guardSteamProcess: false,
      },
    );

    expect(result.path).toBe(collectionsPath);
    expect(result.backupPath).toEndWith(".bak");
    await expect(readFile(result.backupPath!, "utf8")).resolves.toBe(namespaceJson);
    await expect(readCollections(rootPath, userId)).resolves.toMatchObject([
      { name: "Puzzle Games" },
    ]);
  });
});
