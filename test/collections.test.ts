import { describe, expect, test } from "bun:test";
import { diffCollectionChanges } from "../src/collection-session.ts";
import { mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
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
} from "../src/collections.ts";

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
    const collections = parseCollections(
      parseRawCollectionsNamespace(namespaceJson),
    );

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

test("applies changed filters", () => {
  const namespace = createCollectionInNamespace([], {
    name: "Puzzles",
    filterSpec: { strSearchText: "puzzle" },
  });
  const [collection] = parseCollections(namespace);

  const changed = applyCollections(namespace, [
    { ...collection!, filterSpec: { strSearchText: "arcade" } },
  ]);
  const removed = applyCollections(namespace, [
    { ...collection!, filterSpec: undefined },
  ]);

  expect(parseCollections(changed)[0]!.filterSpec).toEqual({
    strSearchText: "arcade",
  });
  expect(parseCollections(removed)[0]!.filterSpec).toBeUndefined();
});

test.each([{ strSearchText: "puzzle" }, "unknown"])(
  "keeps the filters %p when the object doesn't have the property",
  (filterSpec) => {
    const key = "user-collections.a";
    const stored = { id: "a", name: "A", added: [], removed: [], filterSpec };
    const namespace = parseRawCollectionsNamespace(
      JSON.stringify([[key, { key, value: JSON.stringify(stored) }]]),
    );
    const { filterSpec: _, ...collection } = parseCollections(namespace)[0]!;
    const imported = { version: 1 as const, collections: [collection] };

    for (const [entry] of [
      applyCollections(namespace, [collection]),
      importCollectionsIntoNamespace(namespace, imported),
    ]) {
      expect(JSON.parse(entry![1].value as string)).toEqual(stored);
    }
    if (typeof filterSpec === "string") {
      expect(parseCollections(namespace)[0]).not.toHaveProperty("filterSpec");
    }
  },
);

describe("collection namespace mutations", () => {
  test("creates collections with stable generated ids and unique apps", () => {
    const next = createCollectionInNamespace(
      parseRawCollectionsNamespace(namespaceJson),
      {
        name: "Local Co-op",
        appIds: [111111, 111111, 222222],
      },
    );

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
    const renamed = renameCollectionInNamespace(
      namespace,
      "from-tag-Puzzles",
      "Puzzle Games",
    );
    const withApps = addAppsToCollectionInNamespace(
      renamed,
      "from-tag-Puzzles",
      [222222, 111111],
    );
    const withoutApps = removeAppsFromCollectionInNamespace(
      withApps,
      "from-tag-Puzzles",
      [555555],
    );
    const deleted = deleteCollectionInNamespace(
      withoutApps,
      "from-tag-Puzzles",
    );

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

describe("collection edits", () => {
  const namespace = createCollectionInNamespace([], { id: "a", name: "A" });

  test("saves the signed app ids of shortcuts as unsigned ones", () => {
    const added = addAppsToCollectionInNamespace(namespace, "a", [-123456789]);
    const removed = removeAppsFromCollectionInNamespace(
      added,
      "a",
      [-123456789],
    );
    const [collection] = parseCollections(namespace);
    const applied = applyCollections(namespace, [
      { ...collection!, appIds: [-123456789] },
    ]);

    expect(parseCollections(added)[0]!.appIds).toEqual([4171510507]);
    expect(parseCollections(applied)[0]!.appIds).toEqual([4171510507]);
    expect(parseCollections(removed)).toMatchObject([
      { appIds: [], removedAppIds: [4171510507] },
    ]);
    expect(() =>
      addAppsToCollectionInNamespace(namespace, "a", [Number.NaN]),
    ).toThrow("Expected a 32-bit integer");
  });

  test.each([
    {
      name: "with contents",
      entries: deleteCollectionInNamespace(namespace, "a"),
    },
    {
      name: "without contents",
      entries: [["user-collections.a", { is_deleted: true }]] as const,
    },
  ])("rejects changes to a deleted collection $name", ({ entries }) => {
    const deleted = [...entries] as typeof namespace;

    expect(() => addAppsToCollectionInNamespace(deleted, "a", [1])).toThrow(
      "Collection is deleted: a",
    );
    expect(() => renameCollectionInNamespace(deleted, "a", "B")).toThrow(
      "Collection is deleted: a",
    );
    const created = createCollectionInNamespace(deleted, {
      id: "a",
      name: "B",
    });
    expect(parseCollections(created)).toMatchObject([
      { id: "a", name: "B", isDeleted: false },
    ]);
    expect(created).toHaveLength(1);
    expect(diffCollectionChanges(deleted, created)).toMatchObject({
      created: [{ id: "a", name: "B" }],
      deleted: [],
      renamed: [],
      appChanges: [],
    });
  });

  test("never changes entries that aren't collections", () => {
    const other = [["showcases.1", { key: "showcases.1", value: "{}" }]];

    expect(() =>
      deleteCollectionInNamespace(other as typeof namespace, "showcases.1"),
    ).toThrow("Collection not found");
  });

  test("leaves entries alone when their collection didn't change", () => {
    const [collection] = parseCollections(namespace);
    const same = applyCollections(namespace, [
      { ...collection!, timestamp: 1, version: "1" },
    ]);

    expect(same[0]).toBe(namespace[0]);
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
    const next = importCollectionsIntoNamespace(
      parseRawCollectionsNamespace(namespaceJson),
      {
        version: 1,
        collections: [
          { name: "Puzzles", appIds: [222222] },
          { name: "Arcade", appIds: [333333] },
        ],
      },
    );

    expect(parseCollections(next)).toMatchObject([
      { name: "Arcade", appIds: [333333] },
      { name: "Puzzles", appIds: [222222], removedAppIds: [666666] },
    ]);
  });

  test.each(["merge", "replace"] as const)(
    "updates the live collection, not a deleted one with the same name (%s)",
    (mode) => {
      const old = createCollectionInNamespace([], { id: "a", name: "Co-op" });
      const namespace = createCollectionInNamespace(
        deleteCollectionInNamespace(old, "a"),
        { id: "b", name: "Co-op" },
      );
      const next = importCollectionsIntoNamespace(
        namespace,
        { version: 1, collections: [{ name: "Co-op", appIds: [111111] }] },
        { mode },
      );

      expect(parseCollections(next)).toMatchObject([
        { id: "a", appIds: [], isDeleted: true },
        { id: "b", appIds: [111111], isDeleted: false },
      ]);
    },
  );

  test("brings back a deleted collection with its id, even without contents", () => {
    const next = importCollectionsIntoNamespace(
      [["user-collections.a", { key: "a", is_deleted: true }]],
      { version: 1, collections: [{ id: "a", name: "A", appIds: [111111] }] },
      { preserveIds: true },
    );

    expect(next).toHaveLength(1);
    expect(parseCollections(next)).toMatchObject([
      { id: "a", appIds: [111111], isDeleted: false },
    ]);
  });

  test("matches every collection by name before matching by id", () => {
    const next = importCollectionsIntoNamespace(
      createCollectionInNamespace([], {
        id: "a",
        name: "Old",
        filterSpec: { search: "old" },
      }),
      {
        version: 1,
        collections: [
          { id: "a", name: "New", appIds: [111111] },
          { id: "b", name: "Old", appIds: [222222] },
        ],
      },
      { preserveIds: true },
    );

    expect(parseCollections(next)).toMatchObject([
      { id: "uc-new", name: "New", appIds: [111111] },
      { id: "a", name: "Old", appIds: [222222], filterSpec: { search: "old" } },
    ]);
  });

  test("can update a collection with ids that are out of range", () => {
    const namespace = createCollectionInNamespace([], { id: "a", name: "A" });
    const next = importCollectionsIntoNamespace(namespace, {
      version: 1,
      collections: [{ name: "A", appIds: [2 ** 40, 111111] }],
    });
    const removed = removeAppsFromCollectionInNamespace(next, "a", [
      2 ** 40,
      Number.NaN,
    ]);

    expect(parseCollections(next)[0]!.appIds).toEqual([2 ** 40, 111111]);
    expect(parseCollections(removed)).toMatchObject([
      { appIds: [111111], removedAppIds: [2 ** 40] },
    ]);
    expect(JSON.stringify(removed)).not.toContain("null");
  });

  test("doesn't overwrite a collection it just imported", () => {
    const next = importCollectionsIntoNamespace(
      createCollectionInNamespace([], { id: "b", name: "B" }),
      {
        version: 1,
        collections: [
          { id: "a", name: "B", appIds: [111111] },
          { id: "b", name: "C", appIds: [222222] },
        ],
      },
      { preserveIds: true },
    );

    expect(parseCollections(next)).toMatchObject([
      { id: "b", name: "B", appIds: [111111] },
      { id: "uc-c", name: "C", appIds: [222222] },
    ]);
  });

  test("keeps the apps of all imported collections with the same name", () => {
    const next = importCollectionsIntoNamespace([], {
      version: 1,
      collections: [
        { name: "Arcade", appIds: [111111, 222222] },
        { name: "Arcade ", appIds: [222222, 333333] },
      ],
    });

    expect(parseCollections(next)).toMatchObject([
      { name: "Arcade", appIds: [111111, 222222, 333333] },
    ]);
  });

  test("exports and imports the filters of dynamic collections", () => {
    const filterSpec = { nFormatVersion: 2, strSearchText: "puzzle" };
    const collections = parseCollections(
      createCollectionInNamespace([], { name: "Puzzles", filterSpec }),
    );
    const exported = exportCollections(collections);

    const created = importCollectionsIntoNamespace([], exported);
    const updated = importCollectionsIntoNamespace(
      parseRawCollectionsNamespace(namespaceJson),
      exported,
    );

    expect(exported.collections).toMatchObject([{ filterSpec }]);
    expect(parseCollections(created)).toMatchObject([
      { name: "Puzzles", filterSpec },
    ]);
    expect(parseCollections(updated)).toMatchObject([
      { name: "Puzzles", id: "from-tag-Puzzles", filterSpec },
    ]);
  });

  test("rejects dynamic collections with the same name and other filters", () => {
    const data = {
      version: 1 as const,
      collections: [
        { id: "a", name: "Same", appIds: [], filterSpec: { search: "a" } },
        { id: "b", name: "Same", appIds: [], filterSpec: { search: "b" } },
      ],
    };

    expect(() =>
      importCollectionsIntoNamespace([], data, { preserveIds: true }),
    ).toThrow('Several dynamic collections are named "Same"');
  });

  test("replaces a dynamic collection with a normal one", () => {
    const filterSpec = { strSearchText: "puzzle" };
    const namespace = createCollectionInNamespace([], {
      name: "Puzzles",
      filterSpec,
    });
    const data = {
      version: 1 as const,
      collections: [{ name: "Puzzles", appIds: [111111] }],
    };

    const replaced = importCollectionsIntoNamespace(namespace, data, {
      mode: "replace",
    });
    const merged = importCollectionsIntoNamespace(namespace, data);

    expect(parseCollections(replaced)).toMatchObject([{ appIds: [111111] }]);
    expect(parseCollections(replaced)[0]!.filterSpec).toBeUndefined();
    expect(parseCollections(merged)).toMatchObject([
      { appIds: [111111], filterSpec },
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
    const rootPath = await mkdtemp(path.join(tmpdir(), "gamelibio-"));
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
    await expect(readFile(result.backupPath!, "utf8")).resolves.toBe(
      namespaceJson,
    );
    await expect(readCollections(rootPath, userId)).resolves.toMatchObject([
      { name: "Puzzle Games" },
    ]);
  });
});
