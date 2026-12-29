import type { SteamDataParseError } from "./errors.ts";

/** Data that can only be read, at any depth. Dates keep their type. */
export type DeepReadonly<T> = T extends Date
  ? T
  : T extends object
    ? { readonly [Key in keyof T]: DeepReadonly<T[Key]> }
    : T;

/** Numeric Steam app id. */
export type SteamAppId = number;
/** Steam3-style local userdata id. */
export type SteamUserId = string;

export type VdfPrimitive = string;
export type VdfValue = VdfPrimitive | VdfObject;
export interface VdfObject {
  [key: string]: VdfValue;
}

export type BinaryVdfPrimitive = string | number;
export type BinaryVdfValue = BinaryVdfPrimitive | BinaryVdfObject;
export interface BinaryVdfObject {
  [key: string]: BinaryVdfValue;
}

/** Clean view of one Steam collection, with raw data preserved. */
export interface SteamCollection {
  id: string;
  name: string;
  appIds: SteamAppId[];
  removedAppIds: SteamAppId[];
  isDeleted: boolean;
  /**
   * Filters of a dynamic collection. Steam decides which apps match, so appIds doesn't have them.
   * When writing, the filters stay if this property is missing, and are removed if it's undefined.
   */
  filterSpec?: Record<string, unknown> | undefined;
  key: string;
  timestamp?: number | undefined;
  version?: string | undefined;
  raw: SteamRawCollectionEntry;
}

/** Input for creating a Steam collection. */
export interface CreateCollectionInput {
  id?: string | undefined;
  name: string;
  appIds?: SteamAppId[] | undefined;
  /** Filters, copied from another dynamic collection. */
  filterSpec?: Record<string, unknown> | undefined;
}

/** Portable collection export data. */
export interface ExportedSteamCollections {
  version: 1;
  collections: ExportedSteamCollection[];
}

/** One portable collection entry. */
export interface ExportedSteamCollection {
  name: string;
  appIds: SteamAppId[];
  id?: string | undefined;
  filterSpec?: Record<string, unknown> | undefined;
}

/** Collection import behavior options. */
export interface CollectionImportOptions {
  mode?: "merge" | "replace" | undefined;
  preserveIds?: boolean | undefined;
}

/** Options for importing collections through a SteamClient, including user selection. */
export interface SteamCollectionImportOptions
  extends CollectionImportOptions, WriteOptions {
  userId?: SteamUserId | undefined;
}

/** Options for SteamClient APIs that only need optional user selection. */
export interface SteamUserOptions {
  userId?: SteamUserId | undefined;
}

/** Value used to find a collection by key or id. */
export type CollectionRef = string;

/** Raw entry object from Steam's collection cloudstorage namespace. */
export interface SteamRawCollectionEntry {
  key: string;
  timestamp?: number | undefined;
  value: string;
  version?: string | undefined;
  conflictResolutionMethod?: string | undefined;
  strMethodId?: string | undefined;
  is_deleted?: boolean | undefined;
  [key: string]: unknown;
}

/** Raw collection namespace JSON shape used by modern Steam clients. */
export type SteamCloudStorageNamespace = Array<
  [string, SteamRawCollectionEntry | Record<string, unknown>]
>;

/** One configured Steam library folder. */
export interface SteamLibraryFolder {
  index: number;
  path: string;
  steamPath: string;
  label: string;
  contentId?: string | undefined;
  totalSize?: bigint | undefined;
  apps: Record<string, bigint>;
  raw: VdfObject;
}

export type SteamLibraryCacheNamespace = Array<
  [string, SteamLibraryCacheSection | Record<string, unknown>]
>;

export interface SteamLibraryCacheSection {
  version?: number | undefined;
  data?: unknown;
  [key: string]: unknown;
}

/** Achievement metadata cached by Steam for one app. */
export interface SteamCachedAchievement {
  id: string;
  name?: string | undefined;
  description?: string | undefined;
  image?: string | undefined;
  achieved: boolean;
  hidden: boolean;
  unlockedAt?: Date | undefined;
  globalPercent?: number | undefined;
  minProgress?: number | undefined;
  currentProgress?: number | undefined;
  maxProgress?: number | undefined;
  raw: Record<string, unknown>;
}

/** Per-app metadata from userdata/<userId>/config/librarycache/<appid>.json. */
export interface SteamLibraryCacheEntry {
  appId: SteamAppId;
  path: string;
  achievements: {
    total: number;
    achieved: number;
    highlighted: SteamCachedAchievement[];
    unachieved: SteamCachedAchievement[];
    achievedHidden: SteamCachedAchievement[];
  };
  raw: SteamLibraryCacheNamespace;
}

/** Global achievement progress row from userdata/<userId>/config/librarycache/achievement_progress.json. */
export interface SteamAchievementProgress {
  appId: SteamAppId;
  unlocked: number;
  total: number;
  percentage: number;
  allUnlocked: boolean;
  cacheTime?: Date | undefined;
  vetted?: boolean | undefined;
  raw: Record<string, unknown>;
}

/** Local artwork files cached by Steam for one app. */
export interface SteamArtworkPaths {
  appId: SteamAppId;
  directoryPath: string;
  header?: string | undefined;
  libraryHeader?: string | undefined;
  capsule?: string | undefined;
  hero?: string | undefined;
  heroBlur?: string | undefined;
  logo?: string | undefined;
  customImages: string[];
  files: string[];
}

/** Steam screenshot file with optional thumbnail. */
export interface SteamScreenshot {
  appId: SteamAppId;
  path: string;
  thumbnailPath?: string | undefined;
  fileName: string;
  createdAt?: Date | undefined;
}

/** Steam game recording metadata and local media chunks. */
export interface SteamRecording {
  appId: SteamAppId;
  timelinePath: string;
  videoDirectoryPath?: string | undefined;
  chunkPaths: string[];
  recordedAt?: Date | undefined;
  startTime?: number | undefined;
  endTime?: number | undefined;
  rawTimeline?: Record<string, unknown> | undefined;
}

/** Installed Steam app parsed from an appmanifest_<appid>.acf file. */
export interface InstalledSteamApp {
  appId: SteamAppId;
  name: string;
  installDir?: string | undefined;
  libraryPath: string;
  manifestPath: string;
  sizeOnDisk?: bigint | undefined;
  lastUpdated?: Date | undefined;
  lastPlayed?: Date | undefined;
  raw: VdfObject;
}

/** Non-Steam shortcut parsed from userdata/<userId>/config/shortcuts.vdf. */
export interface SteamShortcut {
  index: number;
  appId: SteamAppId;
  appName: string;
  exe: string;
  startDir: string;
  icon: string;
  shortcutPath: string;
  launchOptions: string;
  hidden: boolean;
  allowDesktopConfig: boolean;
  allowOverlay: boolean;
  openVr: boolean;
  devkit: boolean;
  devkitGameId?: string | undefined;
  devkitOverrideAppId?: number | undefined;
  lastPlayTime?: Date | undefined;
  tags: string[];
  raw: BinaryVdfObject;
}

/** Input for creating a non-Steam shortcut. */
export interface CreateShortcutInput {
  appId?: SteamAppId | undefined;
  appName: string;
  exe: string;
  startDir?: string | undefined;
  icon?: string | undefined;
  shortcutPath?: string | undefined;
  launchOptions?: string | undefined;
  hidden?: boolean | undefined;
  allowDesktopConfig?: boolean | undefined;
  allowOverlay?: boolean | undefined;
  openVr?: boolean | undefined;
  devkit?: boolean | undefined;
  devkitGameId?: string | undefined;
  devkitOverrideAppId?: number | undefined;
  lastPlayTime?: Date | undefined;
  tags?: readonly string[] | undefined;
}

/** Patch for updating a non-Steam shortcut. */
export type UpdateShortcutInput = Partial<Omit<CreateShortcutInput, "appId">>;

/** Options for reads that go on when they find entries they can't read. */
export interface SteamReadOptions {
  /** Called for every entry that can't be read. By default, each one is a process warning. */
  onSkipped?: ((error: SteamDataParseError) => void) | undefined;
}

/** Options for SteamClient. */
export interface SteamClientOptions extends SteamReadOptions {
  rootPath: string;
  userId?: SteamUserId | undefined;
  backupOnWrite?: boolean | undefined;
}

/** Options for Steam root discovery. */
export interface SteamDiscoveryOptions extends SteamReadOptions {
  candidates?: string[] | undefined;
  userId?: SteamUserId | undefined;
  backupOnWrite?: boolean | undefined;
}

/** Steam account discovered from userdata and loginusers.vdf. */
export interface SteamAccount {
  userId: SteamUserId;
  steamId64?: string | undefined;
  accountName?: string | undefined;
  personaName?: string | undefined;
  mostRecent: boolean;
  hasCollections: boolean;
  raw?: VdfObject | undefined;
}

/** Write behavior options. */
export interface WriteOptions {
  backup?: boolean | undefined;
  guardSteamProcess?: boolean | undefined;
}

/** Write behavior options for SteamClient APIs, including user selection. */
export interface SteamWriteOptions extends WriteOptions, SteamUserOptions {}

/** Result returned by write operations. */
export interface WriteResult {
  path: string;
  /** Backup of what the file contained before. */
  backupPath?: string | undefined;
}

/** One timestamped backup file created by gamelibio. */
export interface SteamBackup {
  path: string;
  originalPath: string;
  createdAt?: Date | undefined;
}

/** Backup retention options. */
export interface BackupPruneOptions {
  keepLatest?: number | undefined;
  olderThan?: Date | undefined;
}

/** Backup retention options for SteamClient APIs, including user selection. */
export interface SteamBackupPruneOptions
  extends BackupPruneOptions, SteamUserOptions {}

/** Summary of collection changes between two in-memory states. */
export interface CollectionEditPreview {
  created: SteamCollection[];
  deleted: SteamCollection[];
  renamed: Array<{
    before: SteamCollection;
    after: SteamCollection;
  }>;
  appChanges: Array<{
    before: SteamCollection;
    after: SteamCollection;
    addedAppIds: SteamAppId[];
    removedAppIds: SteamAppId[];
  }>;
}

/** Detailed dry-run diff for collection edits. */
export interface CollectionEditDiff extends CollectionEditPreview {
  changed: boolean;
  before: SteamCollection[];
  after: SteamCollection[];
  rawBefore: SteamCloudStorageNamespace;
  rawAfter: SteamCloudStorageNamespace;
}
