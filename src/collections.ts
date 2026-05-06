import { SteamDataParseError } from "./errors";
import { createTimestampedBackup, readTextFile, writeTextFileAtomic } from "./fs";
import { getCollectionsPath } from "./paths";
import { assertSteamClosed } from "./process";
import type {
  CollectionRef,
  CollectionImportOptions,
  CreateCollectionInput,
  ExportedSteamCollections,
  SteamAppId,
  SteamCloudStorageNamespace,
  SteamCollection,
  SteamRawCollectionEntry,
  SteamUserId,
  WriteOptions,
  WriteResult,
} from "./types";

/** Read clean collection objects from a user's modern Steam collection file. */
export async function readCollections(
  rootPath: string,
  userId: SteamUserId,
): Promise<SteamCollection[]> {
  const namespace = await readRawCollectionsNamespace(rootPath, userId);
  return parseCollections(namespace);
}

/** Read the raw JSON collection namespace Steam stores in cloudstorage. */
export async function readRawCollectionsNamespace(
  rootPath: string,
  userId: SteamUserId,
): Promise<SteamCloudStorageNamespace> {
  const filePath = getCollectionsPath(rootPath, userId);
  return parseRawCollectionsNamespace(await readTextFile(filePath), filePath);
}

/** Parse Steam's raw cloudstorage collection namespace JSON. */
export function parseRawCollectionsNamespace(
  input: string,
  source = "collection namespace",
): SteamCloudStorageNamespace {
  const parsed: unknown = JSON.parse(input);

  if (!Array.isArray(parsed)) {
    throw new SteamDataParseError(`Expected ${source} to be a JSON array`);
  }

  return parsed as SteamCloudStorageNamespace;
}

/** Convert raw collection namespace entries into clean typed collection objects. */
export function parseCollections(namespace: SteamCloudStorageNamespace): SteamCollection[] {
  const collections: SteamCollection[] = [];

  for (const entry of namespace) {
    if (!Array.isArray(entry) || entry.length < 2 || typeof entry[0] !== "string") continue;

    const [key, raw] = entry;
    if (!key.startsWith("user-collections.") || !isRawCollectionEntry(raw)) continue;

    const value = parseCollectionValue(raw.value, key);
    collections.push({
      id: stringValue(value.id) || key.slice("user-collections.".length),
      name: stringValue(value.name),
      appIds: numberArray(value.added),
      removedAppIds: numberArray(value.removed),
      isDeleted: raw.is_deleted === true,
      key,
      timestamp: numberValue(raw.timestamp),
      version: stringValue(raw.version) || undefined,
      raw,
    });
  }

  return collections.sort((a, b) => a.name.localeCompare(b.name));
}

/** Write a raw collection namespace to disk, creating a backup unless disabled. */
export async function writeRawCollectionsNamespace(
  rootPath: string,
  userId: SteamUserId,
  namespace: SteamCloudStorageNamespace,
  options: WriteOptions = {},
): Promise<WriteResult> {
  const filePath = getCollectionsPath(rootPath, userId);
  if (options.guardSteamProcess !== false) await assertSteamClosed();
  const backupPath = options.backup === false ? undefined : await createTimestampedBackup(filePath);
  await writeTextFileAtomic(filePath, JSON.stringify(namespace));
  return { path: filePath, backupPath };
}

/** Apply clean collection objects to the existing namespace and write it to disk. */
export async function writeCollections(
  rootPath: string,
  userId: SteamUserId,
  collections: SteamCollection[],
  options: WriteOptions = {},
): Promise<WriteResult> {
  const namespace = await readRawCollectionsNamespace(rootPath, userId);
  const next = applyCollections(namespace, collections);
  return await writeRawCollectionsNamespace(rootPath, userId, next, options);
}

/** Apply clean collection object updates to an existing raw namespace in memory. */
export function applyCollections(
  namespace: SteamCloudStorageNamespace,
  collections: SteamCollection[],
): SteamCloudStorageNamespace {
  const byKey = new Map(collections.map((collection) => [collection.key, collection]));

  return namespace.map((entry) => {
    if (!Array.isArray(entry) || typeof entry[0] !== "string") return entry;

    const collection = byKey.get(entry[0]);
    if (!collection || !isRawCollectionEntry(entry[1])) return entry;

    const raw = { ...entry[1] };
    const value = parseCollectionValue(raw.value, raw.key);
    raw.value = JSON.stringify({
      ...value,
      id: collection.id,
      name: collection.name,
      added: collection.appIds,
      removed: collection.removedAppIds,
    });
    raw.is_deleted = collection.isDeleted || undefined;
    raw.timestamp = Math.floor(Date.now() / 1000);
    return [entry[0], raw];
  });
}

/** Convert clean collection objects into portable JSON data. */
export function exportCollections(collections: SteamCollection[]): ExportedSteamCollections {
  return {
    version: 1,
    collections: collections
      .filter((collection) => !collection.isDeleted)
      .map((collection) => ({
        id: collection.id,
        name: collection.name,
        appIds: uniqueAppIds(collection.appIds),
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

  let next = namespace;
  if (options.mode === "replace") {
    for (const collection of parseCollections(next).filter((collection) => !collection.isDeleted)) {
      next = deleteCollectionInNamespace(next, collection.key);
    }
  }

  for (const input of data.collections) {
    const name = normalizeCollectionName(input.name);
    const appIds = uniqueAppIds(input.appIds);
    const match = findImportMatch(next, name, options.preserveIds === true ? input.id : undefined);

    if (match) {
      next = setCollectionInNamespace(next, match.key, {
        id: match.id,
        name,
        appIds,
        isDeleted: false,
      });
      continue;
    }

    next = createCollectionInNamespace(next, {
      id: options.preserveIds === true ? input.id : undefined,
      name,
      appIds,
    });
  }

  return next;
}

/** Create a collection in a raw namespace without writing to disk. */
export function createCollectionInNamespace(
  namespace: SteamCloudStorageNamespace,
  input: CreateCollectionInput,
): SteamCloudStorageNamespace {
  const name = normalizeCollectionName(input.name);
  const id = input.id ?? createCollectionId(name, namespace);
  const key = toCollectionKey(id);

  if (findCollectionEntry(namespace, key)) {
    throw new SteamDataParseError(`Collection already exists: ${id}`);
  }

  return [
    ...namespace,
    [
      key,
      {
        key,
        timestamp: nowSeconds(),
        value: JSON.stringify({
          id,
          name,
          added: uniqueAppIds(input.appIds ?? []),
          removed: [],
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
  return updateCollectionValue(namespace, collectionRef, (value) => ({
    ...value,
    added: uniqueAppIds([...numberArray(value.added), ...appIds]),
    removed: numberArray(value.removed).filter((appId) => !appIds.includes(appId)),
  }));
}

/** Remove apps from a collection in a raw namespace without writing to disk. */
export function removeAppsFromCollectionInNamespace(
  namespace: SteamCloudStorageNamespace,
  collectionRef: CollectionRef,
  appIds: SteamAppId[],
): SteamCloudStorageNamespace {
  return updateCollectionValue(namespace, collectionRef, (value) => ({
    ...value,
    added: numberArray(value.added).filter((appId) => !appIds.includes(appId)),
    removed: uniqueAppIds([...numberArray(value.removed), ...appIds]),
  }));
}

function setCollectionInNamespace(
  namespace: SteamCloudStorageNamespace,
  collectionRef: CollectionRef,
  input: { id: string; name: string; appIds: SteamAppId[]; isDeleted: boolean },
): SteamCloudStorageNamespace {
  return updateCollectionEntry(namespace, collectionRef, (raw) => {
    const value = parseCollectionValue(raw.value, raw.key);
    return {
      ...raw,
      is_deleted: input.isDeleted || undefined,
      timestamp: nowSeconds(),
      value: JSON.stringify({
        ...value,
        id: input.id,
        name: input.name,
        added: input.appIds,
        removed: [],
      }),
    };
  });
}

function findImportMatch(
  namespace: SteamCloudStorageNamespace,
  name: string,
  id: string | undefined,
): SteamCollection | undefined {
  const collections = parseCollections(namespace);
  return (
    collections.find((collection) => collection.name === name) ??
    collections.find((collection) => collection.id === id)
  );
}

function parseCollectionValue(value: string, key: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch (error) {
    throw new SteamDataParseError(
      `Could not parse collection value for ${key}: ${(error as Error).message}`,
    );
  }
}

function updateCollectionValue(
  namespace: SteamCloudStorageNamespace,
  collectionRef: CollectionRef,
  update: (value: Record<string, unknown>, raw: SteamRawCollectionEntry) => Record<string, unknown>,
): SteamCloudStorageNamespace {
  return updateCollectionEntry(namespace, collectionRef, (raw) => ({
    ...raw,
    timestamp: nowSeconds(),
    value: JSON.stringify(update(parseCollectionValue(raw.value, raw.key), raw)),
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
    if (!Array.isArray(entry) || entry[0] !== key || !isRawCollectionEntry(entry[1])) return entry;
    return [entry[0], update(entry[1])];
  });
}

function findCollectionKey(
  namespace: SteamCloudStorageNamespace,
  collectionRef: CollectionRef,
): string | undefined {
  const exact = findCollectionEntry(namespace, collectionRef);
  if (exact) return exact[0];

  const key = toCollectionKey(collectionRef);
  const byKey = findCollectionEntry(namespace, key);
  if (byKey) return byKey[0];

  for (const entry of namespace) {
    if (!Array.isArray(entry) || typeof entry[0] !== "string" || !isRawCollectionEntry(entry[1]))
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
    (entry): entry is [string, SteamRawCollectionEntry | Record<string, unknown>] => {
      return Array.isArray(entry) && entry[0] === key;
    },
  );
}

function toCollectionKey(idOrKey: string): string {
  return idOrKey.startsWith("user-collections.") ? idOrKey : `user-collections.${idOrKey}`;
}

function createCollectionId(name: string, namespace: SteamCloudStorageNamespace): string {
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

function uniqueAppIds(appIds: SteamAppId[]): SteamAppId[] {
  return Array.from(new Set(appIds.filter((appId) => Number.isInteger(appId))));
}

function nextVersion(namespace: SteamCloudStorageNamespace): string {
  const versions = namespace
    .map(([, raw]) => Number((raw as SteamRawCollectionEntry).version ?? 0))
    .filter(Number.isFinite);
  return String(Math.max(0, ...versions) + 1);
}

function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

function isRawCollectionEntry(value: unknown): value is SteamRawCollectionEntry {
  return Boolean(
    value &&
    typeof value === "object" &&
    typeof (value as SteamRawCollectionEntry).value === "string",
  );
}

function stringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function numberValue(value: unknown): number | undefined {
  return typeof value === "number" ? value : undefined;
}

function numberArray(value: unknown): SteamAppId[] {
  return Array.isArray(value) ? value.filter((item): item is number => Number.isInteger(item)) : [];
}
