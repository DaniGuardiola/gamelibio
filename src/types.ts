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
  key: string;
  timestamp?: number;
  version?: string;
  raw: SteamRawCollectionEntry;
}

/** Input for creating a Steam collection. */
export interface CreateCollectionInput {
  id?: string;
  name: string;
  appIds?: SteamAppId[];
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
  id?: string;
}

/** Collection import behavior options. */
export interface CollectionImportOptions {
  mode?: "merge" | "replace";
  preserveIds?: boolean;
}

/** Options for importing collections through a SteamClient, including user selection. */
export interface SteamCollectionImportOptions extends CollectionImportOptions, WriteOptions {
  userId?: SteamUserId;
}

/** Options for SteamClient APIs that only need optional user selection. */
export interface SteamUserOptions {
  userId?: SteamUserId;
}

/** Value used to find a collection by key or id. */
export type CollectionRef = string;

/** Raw entry object from Steam's collection cloudstorage namespace. */
export interface SteamRawCollectionEntry {
  key: string;
  timestamp?: number;
  value: string;
  version?: string;
  conflictResolutionMethod?: string;
  strMethodId?: string;
  is_deleted?: boolean;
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
  contentId?: string;
  totalSize?: bigint;
  apps: Record<string, bigint>;
  raw: VdfObject;
}

export type SteamLibraryCacheNamespace = Array<
  [string, SteamLibraryCacheSection | Record<string, unknown>]
>;

export interface SteamLibraryCacheSection {
  version?: number;
  data?: unknown;
  [key: string]: unknown;
}

/** Achievement metadata cached by Steam for one app. */
export interface SteamCachedAchievement {
  id: string;
  name?: string;
  description?: string;
  image?: string;
  achieved: boolean;
  hidden: boolean;
  unlockedAt?: Date;
  globalPercent?: number;
  minProgress?: number;
  currentProgress?: number;
  maxProgress?: number;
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
  cacheTime?: Date;
  vetted?: boolean;
  raw: Record<string, unknown>;
}

/** Local artwork files cached by Steam for one app. */
export interface SteamArtworkPaths {
  appId: SteamAppId;
  directoryPath: string;
  header?: string;
  libraryHeader?: string;
  capsule?: string;
  hero?: string;
  heroBlur?: string;
  logo?: string;
  customImages: string[];
  files: string[];
}

/** Steam screenshot file with optional thumbnail. */
export interface SteamScreenshot {
  appId: SteamAppId;
  path: string;
  thumbnailPath?: string;
  fileName: string;
  createdAt?: Date;
}

/** Steam game recording metadata and local media chunks. */
export interface SteamRecording {
  appId: SteamAppId;
  timelinePath: string;
  videoDirectoryPath?: string;
  chunkPaths: string[];
  recordedAt?: Date;
  startTime?: number;
  endTime?: number;
  rawTimeline?: Record<string, unknown>;
}

/** Installed Steam app parsed from an appmanifest_<appid>.acf file. */
export interface InstalledSteamApp {
  appId: SteamAppId;
  name: string;
  installDir?: string;
  libraryPath: string;
  manifestPath: string;
  sizeOnDisk?: bigint;
  lastUpdated?: Date;
  lastPlayed?: Date;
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
  devkitGameId?: string;
  devkitOverrideAppId?: number;
  lastPlayTime?: Date;
  tags: string[];
  raw: BinaryVdfObject;
}

/** Input for creating a non-Steam shortcut. */
export interface CreateShortcutInput {
  appId?: SteamAppId;
  appName: string;
  exe: string;
  startDir?: string;
  icon?: string;
  shortcutPath?: string;
  launchOptions?: string;
  hidden?: boolean;
  allowDesktopConfig?: boolean;
  allowOverlay?: boolean;
  openVr?: boolean;
  devkit?: boolean;
  devkitGameId?: string;
  devkitOverrideAppId?: number;
  lastPlayTime?: Date;
  tags?: string[];
}

/** Patch for updating a non-Steam shortcut. */
export type UpdateShortcutInput = Partial<Omit<CreateShortcutInput, "appId">>;

/** Options for SteamClient. */
export interface SteamClientOptions {
  rootPath: string;
  userId?: SteamUserId;
  backupOnWrite?: boolean;
}

/** Options for Steam root discovery. */
export interface SteamDiscoveryOptions {
  candidates?: string[];
  userId?: SteamUserId;
  backupOnWrite?: boolean;
}

/** Steam account discovered from userdata and loginusers.vdf. */
export interface SteamAccount {
  userId: SteamUserId;
  steamId64?: string;
  accountName?: string;
  personaName?: string;
  mostRecent: boolean;
  hasCollections: boolean;
  raw?: VdfObject;
}

/** Write behavior options. */
export interface WriteOptions {
  backup?: boolean;
  guardSteamProcess?: boolean;
}

/** Write behavior options for SteamClient APIs, including user selection. */
export interface SteamWriteOptions extends WriteOptions, SteamUserOptions {}

/** Result returned by write operations. */
export interface WriteResult {
  path: string;
  backupPath?: string;
}

/** One timestamped backup file created by gamelibio. */
export interface SteamBackup {
  path: string;
  originalPath: string;
  createdAt?: Date;
}

/** Backup retention options. */
export interface BackupPruneOptions {
  keepLatest?: number;
  olderThan?: Date;
}

/** Backup retention options for SteamClient APIs, including user selection. */
export interface SteamBackupPruneOptions extends BackupPruneOptions, SteamUserOptions {}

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
