import { isDeepStrictEqual } from "node:util";
import { SteamDataParseError } from "./errors.ts";
import { toInt32 } from "./binary-vdf.ts";
import { readFileIfExists } from "./fs.ts";
import { assertSteamUserExists, getCollectionsPath } from "./paths.ts";
import { replaceUserFile } from "./replace-file.ts";
import type {
  CollectionRef,
  CollectionImportOptions,
  CreateCollectionInput,
  ExportedSteamCollection,
  ExportedSteamCollections,
  SteamAppId,
  SteamCloudStorageNamespace,
  SteamCollection,
  SteamRawCollectionEntry,
  SteamUserId,
  WriteOptions,
  WriteResult,
} from "./types.ts";

const KEY_PREFIX = "user-collections.";

/** Read clean collection objects from a user's modern Steam collection file. */
export async function readCollections(
  rootPath: string,
  userId: SteamUserId,
): Promise<SteamCollection[]> {
  const namespace = await readRawCollectionsNamespace(rootPath, userId);
  return parseCollections(namespace);
}

/**
 * Read the raw JSON collection namespace Steam stores in cloudstorage.
 * It's empty for users who never had collections.
 */
export async function readRawCollectionsNamespace(
  rootPath: string,
  userId: SteamUserId,
): Promise<SteamCloudStorageNamespace> {
  await assertSteamUserExists(rootPath, userId);
  const filePath = getCollectionsPath(rootPath, userId);
  const contents = await readFileIfExists(filePath);
  if (!contents) return [];
  return parseRawCollectionsNamespace(contents.toString("utf8"), filePath);
}

/** Parse Steam's raw cloudstorage collection namespace JSON. */
export function parseRawCollectionsNamespace(
  input: string,
  source = "collection namespace",
): SteamCloudStorageNamespace {
  let parsed: unknown;
  try {
    parsed = JSON.parse(input);
  } catch (error) {
    throw new SteamDataParseError(
      `Could not parse ${source}: ${(error as Error).message}`,
    );
  }

  if (!Array.isArray(parsed)) {
    throw new SteamDataParseError(`Expected ${source} to be a JSON array`);
  }

  return parsed as SteamCloudStorageNamespace;
}

/** Convert raw collection namespace entries into clean typed collection objects. */
export function parseCollections(
  namespace: SteamCloudStorageNamespace,
): SteamCollection[] {
  const collections: SteamCollection[] = [];

  for (const entry of namespace) {
    if (
      !Array.isArray(entry) ||
      entry.length < 2 ||
      typeof entry[0] !== "string"
    )
      continue;

    const [key, raw] = entry;
    if (!key.startsWith(KEY_PREFIX) || !isRawCollectionEntry(raw)) continue;

    const value = parseCollectionValue(raw.value, key);
    collections.push({
      id: stringValue(value.id) || key.slice(KEY_PREFIX.length),
      name: stringValue(value.name),
      appIds: numberArray(value.added),
      removedAppIds: numberArray(value.removed),
      isDeleted: raw.is_deleted === true,
      ...(isRecord(value.filterSpec) && { filterSpec: value.filterSpec }),
      key,
      timestamp: numberValue(raw.timestamp),
      version: stringValue(raw.version) || undefined,
      raw,
    });
  }

  return collections.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Split a namespace into the entries that are fine and the ones that can't be read.
 * When collections are damaged, only other collections count as fine.
 */
export function readCollectionEntries(namespace: SteamCloudStorageNamespace): {
  readable: unknown[];
  unreadable: Array<{ index: string; error: unknown }>;
} {
  const collections: unknown[] = [];
  const others: unknown[] = [];
  const unreadable: Array<{ index: string; error: unknown }> = [];
  let hasDamagedCollections = false;

  for (const [index, entry] of namespace.entries()) {
    const [key, raw] = Array.isArray(entry) ? entry : [];
    const isCollection = typeof key === "string" && key.startsWith(KEY_PREFIX);
    try {
      if (typeof key !== "string" || !isRecord(raw)) {
        throw new SteamDataParseError("Expected a key and an object");
      }
      if (parseCollections([entry]).length > 0) {
        collections.push(entry);
      } else if (!isCollection || raw.is_deleted === true) {
        others.push(entry);
      } else {
        throw new SteamDataParseError("Expected value to be text");
      }
    } catch (error) {
      hasDamagedCollections ||= isCollection;
      unreadable.push({ index: isCollection ? key : String(index), error });
    }
  }
  return {
    readable: hasDamagedCollections ? collections : [...collections, ...others],
    unreadable,
  };
}

/** Write a raw collection namespace to disk, creating a backup unless disabled. */
export async function writeRawCollectionsNamespace(
  rootPath: string,
  userId: SteamUserId,
  namespace: SteamCloudStorageNamespace,
  options: WriteOptions = {},
): Promise<WriteResult> {
  const filePath = getCollectionsPath(rootPath, userId);
  return await replaceUserFile(rootPath, userId, filePath, options, () =>
    JSON.stringify(namespace),
  );
}

/** Apply clean collection objects to the existing namespace and write it to disk. */
export async function writeCollections(
  rootPath: string,
  userId: SteamUserId,
  collections: SteamCollection[],
  options: WriteOptions = {},
): Promise<WriteResult> {
  return await updateCollectionsFile(
    rootPath,
    userId,
    (namespace) => applyCollections(namespace, collections),
    options,
  );
}

/** Change a user's collection file based on what it contains when it's written. */
export async function updateCollectionsFile(
  rootPath: string,
  userId: SteamUserId,
  update: (namespace: SteamCloudStorageNamespace) => SteamCloudStorageNamespace,
  options: WriteOptions,
): Promise<WriteResult> {
  const filePath = getCollectionsPath(rootPath, userId);
  return await replaceUserFile(
    rootPath,
    userId,
    filePath,
    options,
    (current) => {
      const contents = current?.toString("utf8") ?? "[]";
      return JSON.stringify(
        update(parseRawCollectionsNamespace(contents, filePath)),
      );
    },
  );
}

/**
 * Apply clean collection object updates to an existing raw namespace in memory.
 * Entries that are already like their object don't change.
 */
export function applyCollections(
  namespace: SteamCloudStorageNamespace,
  collections: SteamCollection[],
): SteamCloudStorageNamespace {
  const byKey = new Map(
    collections.map((collection) => [collection.key, collection]),
  );

  return namespace.map((entry) => {
    if (!Array.isArray(entry) || typeof entry[0] !== "string") return entry;

    const collection = byKey.get(entry[0]);
    if (!collection || !isRawCollectionEntry(entry[1])) return entry;

    const [current] = parseCollections([entry]);
    // These say when an entry changed, not what it has.
    const { raw: _, timestamp, version, ...changes } = collection;
    if (isDeepStrictEqual({ ...current, ...changes }, current)) return entry;

    const raw = { ...entry[1] };
    const value = parseCollectionValue(raw.value, raw.key);
    raw.value = JSON.stringify({
      ...value,
      id: collection.id,
      name: collection.name,
      added: unique(collection.appIds.map(toUnsigned)),
      removed: unique(collection.removedAppIds.map(toUnsigned)),
      // Objects made for 0.0.3 don't have the property, and must not remove the filters.
      ...("filterSpec" in collection && { filterSpec: collection.filterSpec }),
    });
    raw.is_deleted = collection.isDeleted || undefined;
    raw.timestamp = Math.floor(Date.now() / 1000);
    return [entry[0], raw];
  });
}

/** Convert clean collection objects into portable JSON data. */
export function exportCollections(
  collections: SteamCollection[],
): ExportedSteamCollections {
  return {
    version: 1,
    collections: collections
      .filter((collection) => !collection.isDeleted)
      .map((collection) => ({
        id: collection.id,
        name: collection.name,
        appIds: unique(collection.appIds),
        filterSpec: collection.filterSpec,
      })),
  };
}

/** Import portable collection data into a raw namespace without writing to disk. */
export function importCollectionsIntoNamespace(
  namespace: SteamCloudStorageNamespace,
  data: ExportedSteamCollections,
  options: CollectionImportOptions = {},
): SteamCloudStorageNamespace {
  if (data.version !== 1 || !Array.isArray(data.collections)) {
    throw new SteamDataParseError("Unsupported collection export data");
  }

  const replace = options.mode === "replace";
  const current = parseCollections(namespace).filter(
    (collection) => !collection.isDeleted,
  );
  const inputs = mergeByName(data.collections);
  const matches = new Map<ExportedSteamCollection, SteamCollection>();
  // Each one is only matched once, so an import can't undo part of itself. Names go first.
  const matchBy = (field: "name" | "id") => {
    for (const input of inputs) {
      const index = current.findIndex((item) => item[field] === input[field]);
      if (matches.has(input) || index === -1) continue;
      matches.set(input, current.splice(index, 1)[0]!);
    }
  };
  matchBy("name");
  if (options.preserveIds) matchBy("id");

  let next = namespace;
  for (const input of inputs) {
    const { id, name, appIds, filterSpec } = input;
    const match = matches.get(input);
    if (match) {
      next = updateCollectionValue(next, match.key, (value) => ({
        ...value,
        name,
        added: appIds,
        removed: replace ? [] : withoutApps(value.removed, appIds),
        // Data exported before 0.1 doesn't have filters, so merging keeps them.
        ...((replace || filterSpec) && { filterSpec }),
      }));
    } else {
      const canKeepId = options.preserveIds && id && !isLive(next, id);
      next = createCollectionInNamespace(next, {
        id: canKeepId ? id : undefined,
        name,
        appIds,
        filterSpec,
      });
    }
  }

  if (replace) {
    for (const { key } of current) {
      next = deleteCollectionInNamespace(next, key);
    }
  }
  return next;
}

/** Imports match collections by name, so entries with the same name become one. */
function mergeByName(
  collections: ExportedSteamCollection[],
): ExportedSteamCollection[] {
  const byName = new Map<string, ExportedSteamCollection>();
  for (const collection of collections) {
    const name = normalizeCollectionName(collection.name);
    const previous = byName.get(name) ?? { ...collection, appIds: [] };
    const appIds = unique([
      ...previous.appIds,
      ...numberArray(collection.appIds).map(toUnsigned),
    ]);
    const filterSpec = previous.filterSpec ?? collection.filterSpec;
    if (
      collection.filterSpec &&
      !isDeepStrictEqual(filterSpec, collection.filterSpec)
    ) {
      throw new SteamDataParseError(
        `Several dynamic collections are named "${name}". Rename them to import them.`,
      );
    }
    byName.set(name, { ...previous, name, appIds, filterSpec });
  }
  return Array.from(byName.values());
}

/** Create a collection in a raw namespace without writing to disk. */
export function createCollectionInNamespace(
  namespace: SteamCloudStorageNamespace,
  input: CreateCollectionInput,
): SteamCloudStorageNamespace {
  const name = normalizeCollectionName(input.name);
  const id = input.id ?? createCollectionId(name, namespace);
  const key = toCollectionKey(id);

  if (isLive(namespace, key)) {
    throw new SteamDataParseError(`Collection already exists: ${id}`);
  }

  return [
    // Without the deleted one that had this id, if any.
    ...namespace.filter((entry) => !Array.isArray(entry) || entry[0] !== key),
    [
      key,
      {
        key,
        timestamp: nowSeconds(),
        value: JSON.stringify({
          id: key.slice(KEY_PREFIX.length),
          name,
          added: toAppIds(input.appIds ?? []),
          removed: [],
          filterSpec: input.filterSpec,
        }),
        version: nextVersion(namespace),
      },
    ],
  ];
}

/** Rename a collection in a raw namespace without writing to disk. */
export function renameCollectionInNamespace(
  namespace: SteamCloudStorageNamespace,
  collectionRef: CollectionRef,
  name: string,
): SteamCloudStorageNamespace {
  return updateCollectionValue(namespace, collectionRef, (value) => ({
    ...value,
    name: normalizeCollectionName(name),
  }));
}

/** Soft-delete a collection in a raw namespace without writing to disk. */
export function deleteCollectionInNamespace(
  namespace: SteamCloudStorageNamespace,
  collectionRef: CollectionRef,
): SteamCloudStorageNamespace {
  return updateCollectionEntry(namespace, collectionRef, (raw) => ({
    ...raw,
    is_deleted: true,
    timestamp: nowSeconds(),
  }));
}

/** Add apps to a collection in a raw namespace without writing to disk. */
export function addAppsToCollectionInNamespace(
  namespace: SteamCloudStorageNamespace,
  collectionRef: CollectionRef,
  appIds: SteamAppId[],
): SteamCloudStorageNamespace {
  const added = toAppIds(appIds);
  return updateCollectionValue(namespace, collectionRef, (value) => ({
    ...value,
    added: unique([...numberArray(value.added).map(toUnsigned), ...added]),
    removed: withoutApps(value.removed, added),
  }));
}

/** Remove apps from a collection in a raw namespace without writing to disk. */
export function removeAppsFromCollectionInNamespace(
  namespace: SteamCloudStorageNamespace,
  collectionRef: CollectionRef,
  appIds: SteamAppId[],
): SteamCloudStorageNamespace {
  // Without the check for 32 bits, so that wrong ids can be removed too.
  const removed = numberArray(appIds).map(toUnsigned);
  return updateCollectionValue(namespace, collectionRef, (value) => ({
    ...value,
    added: withoutApps(value.added, removed),
    removed: unique([
      ...numberArray(value.removed).map(toUnsigned),
      ...removed,
    ]),
  }));
}

function parseCollectionValue(
  value: string,
  key: string,
): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(value);
    return isRecord(parsed) ? parsed : {};
  } catch (error) {
    throw new SteamDataParseError(
      `Could not parse collection value for ${key}: ${(error as Error).message}`,
    );
  }
}

function updateCollectionValue(
  namespace: SteamCloudStorageNamespace,
  collectionRef: CollectionRef,
  update: (value: Record<string, unknown>) => Record<string, unknown>,
): SteamCloudStorageNamespace {
  const key = findCollectionKey(namespace, collectionRef);
  if (key && !isLive(namespace, key)) {
    throw new SteamDataParseError(`Collection is deleted: ${collectionRef}`);
  }
  return updateCollectionEntry(namespace, collectionRef, (raw) => ({
    ...raw,
    timestamp: nowSeconds(),
    value: JSON.stringify(update(parseCollectionValue(raw.value, raw.key))),
  }));
}

function updateCollectionEntry(
  namespace: SteamCloudStorageNamespace,
  collectionRef: CollectionRef,
  update: (raw: SteamRawCollectionEntry) => SteamRawCollectionEntry,
): SteamCloudStorageNamespace {
  const key = findCollectionKey(namespace, collectionRef);
  if (!key) {
    throw new SteamDataParseError(`Collection not found: ${collectionRef}`);
  }

  return namespace.map((entry) => {
    if (
      !Array.isArray(entry) ||
      entry[0] !== key ||
      !isRawCollectionEntry(entry[1])
    )
      return entry;
    return [entry[0], update(entry[1])];
  });
}

function findCollectionKey(
  namespace: SteamCloudStorageNamespace,
  collectionRef: CollectionRef,
): string | undefined {
  const key = toCollectionKey(collectionRef);
  const byKey = findCollectionEntry(namespace, key);
  if (byKey) return byKey[0];

  for (const entry of namespace) {
    if (
      !Array.isArray(entry) ||
      typeof entry[0] !== "string" ||
      !entry[0].startsWith(KEY_PREFIX) ||
      !isRawCollectionEntry(entry[1])
    )
      continue;
    const value = parseCollectionValue(entry[1].value, entry[0]);
    if (value.id === collectionRef) return entry[0];
  }

  return undefined;
}

function findCollectionEntry(
  namespace: SteamCloudStorageNamespace,
  key: string,
): [string, SteamRawCollectionEntry | Record<string, unknown>] | undefined {
  return namespace.find(
    (
      entry,
    ): entry is [string, SteamRawCollectionEntry | Record<string, unknown>] => {
      return Array.isArray(entry) && entry[0] === key;
    },
  );
}

/** Whether there is a collection with an id or key, and it isn't deleted. */
function isLive(
  namespace: SteamCloudStorageNamespace,
  idOrKey: string,
): boolean {
  const entry = findCollectionEntry(namespace, toCollectionKey(idOrKey));
  return entry !== undefined && entry[1]?.is_deleted !== true;
}

function toCollectionKey(idOrKey: string): string {
  return idOrKey.startsWith(KEY_PREFIX) ? idOrKey : `${KEY_PREFIX}${idOrKey}`;
}

/** Generate an unused collection id from a name. */
export function createCollectionId(
  name: string,
  namespace: SteamCloudStorageNamespace,
): string {
  const base = `uc-${slugify(name) || "collection"}`;
  let candidate = base;
  let suffix = 2;

  while (findCollectionKey(namespace, candidate)) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }

  return candidate;
}

function normalizeCollectionName(name: string): string {
  const normalized = name.trim();
  if (normalized.length === 0) {
    throw new SteamDataParseError("Collection name is required");
  }
  return normalized;
}

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function unique(appIds: SteamAppId[]): SteamAppId[] {
  return Array.from(new Set(appIds));
}

/** Collections have unsigned ids, but the ones of shortcuts are signed in shortcuts.vdf. */
function toUnsigned(appId: SteamAppId): SteamAppId {
  return appId < 0 ? appId >>> 0 : appId;
}

/** Check and convert app ids that come from the caller. */
function toAppIds(appIds: SteamAppId[]): SteamAppId[] {
  return unique(appIds.map((appId) => toInt32(appId) >>> 0));
}

function withoutApps(value: unknown, appIds: SteamAppId[]): SteamAppId[] {
  return numberArray(value).filter(
    (appId) => !appIds.includes(toUnsigned(appId)),
  );
}

function nextVersion(namespace: SteamCloudStorageNamespace): string {
  const versions = namespace
    .map((entry) => (Array.isArray(entry) ? entry[1] : undefined))
    .map((raw) => (isRecord(raw) ? Number(raw.version ?? 0) : 0))
    .filter(Number.isFinite);
  return String(Math.max(0, ...versions) + 1);
}

function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

function isRawCollectionEntry(
  value: unknown,
): value is SteamRawCollectionEntry {
  return Boolean(
    value &&
    typeof value === "object" &&
    typeof (value as SteamRawCollectionEntry).value === "string",
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function numberValue(value: unknown): number | undefined {
  return typeof value === "number" ? value : undefined;
}

function numberArray(value: unknown): SteamAppId[] {
  return Array.isArray(value)
    ? value.filter((item): item is number => Number.isInteger(item))
    : [];
}
