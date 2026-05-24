[**gamelibio**](../README.md)

---

[gamelibio](../README.md) / SteamClient

# Class: SteamClient

High-level API bound to one Steam installation and optional user id.

## Constructors

### Constructor

> **new SteamClient**(`options`): `SteamClient`

#### Parameters

##### options

[`SteamClientOptions`](../interfaces/SteamClientOptions.md)

#### Returns

`SteamClient`

## Properties

### rootPath

> `readonly` **rootPath**: `string`

---

### userId?

> `readonly` `optional` **userId?**: `string`

---

### backupOnWrite

> `readonly` **backupOnWrite**: `boolean`

---

### collections

> `readonly` **collections**: [`SteamCollectionsApi`](SteamCollectionsApi.md)

---

### backups

> `readonly` **backups**: [`SteamBackupsApi`](SteamBackupsApi.md)

---

### artwork

> `readonly` **artwork**: [`SteamArtworkApi`](SteamArtworkApi.md)

---

### shortcuts

> `readonly` **shortcuts**: [`SteamShortcutsApi`](SteamShortcutsApi.md)

---

### libraryCache

> `readonly` **libraryCache**: [`SteamLibraryCacheApi`](SteamLibraryCacheApi.md)

---

### media

> `readonly` **media**: [`SteamMediaApi`](SteamMediaApi.md)

## Methods

### discover()

> `static` **discover**(`options?`): `Promise`\<`SteamClient`\>

Discover one Steam root and create a client for it.

#### Parameters

##### options?

[`SteamDiscoveryOptions`](../interfaces/SteamDiscoveryOptions.md) = `{}`

#### Returns

`Promise`\<`SteamClient`\>

---

### forUser()

> **forUser**(`userId`): `SteamClient`

Return a new client scoped to the same root and another user id.

#### Parameters

##### userId

`string`

#### Returns

`SteamClient`

---

### users()

> **users**(): `Promise`\<`string`[]\>

List numeric Steam user ids found under the installation's userdata directory.

#### Returns

`Promise`\<`string`[]\>

---

### accounts()

> **accounts**(): `Promise`\<[`SteamAccount`](../interfaces/SteamAccount.md)[]\>

Read known Steam accounts with metadata when available.

#### Returns

`Promise`\<[`SteamAccount`](../interfaces/SteamAccount.md)[]\>

---

### resolveUserId()

> **resolveUserId**(`options?`): `Promise`\<`string`\>

Resolve a user id, or require an explicit id when multiple collection users exist.

#### Parameters

##### options?

[`SteamUserOptions`](../interfaces/SteamUserOptions.md) = `{}`

#### Returns

`Promise`\<`string`\>

---

### libraryFolders()

> **libraryFolders**(): `Promise`\<[`SteamLibraryFolder`](../interfaces/SteamLibraryFolder.md)[]\>

Read Steam library folders from steamapps/libraryfolders.vdf.

#### Returns

`Promise`\<[`SteamLibraryFolder`](../interfaces/SteamLibraryFolder.md)[]\>

---

### installedApps()

> **installedApps**(): `Promise`\<[`InstalledSteamApp`](../interfaces/InstalledSteamApp.md)[]\>

Read installed app manifests across all known library folders.

#### Returns

`Promise`\<[`InstalledSteamApp`](../interfaces/InstalledSteamApp.md)[]\>

---

### readCollections()

> **readCollections**(`options?`): `Promise`\<[`SteamCollection`](../interfaces/SteamCollection.md)[]\>

Read clean collection objects for a user.

#### Parameters

##### options?

[`SteamUserOptions`](../interfaces/SteamUserOptions.md) = `{}`

#### Returns

`Promise`\<[`SteamCollection`](../interfaces/SteamCollection.md)[]\>

---

### rawCollections()

> **rawCollections**(`options?`): `Promise`\<[`SteamCloudStorageNamespace`](../type-aliases/SteamCloudStorageNamespace.md)\>

Read the raw collection cloudstorage namespace for advanced callers.

#### Parameters

##### options?

[`SteamUserOptions`](../interfaces/SteamUserOptions.md) = `{}`

#### Returns

`Promise`\<[`SteamCloudStorageNamespace`](../type-aliases/SteamCloudStorageNamespace.md)\>

---

### writeCollections()

> **writeCollections**(`collections`, `options?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Write clean collection objects back into the user's collection namespace.

#### Parameters

##### collections

[`SteamCollection`](../interfaces/SteamCollection.md)[]

##### options?

[`SteamWriteOptions`](../interfaces/SteamWriteOptions.md) = `{}`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### writeRawCollections()

> **writeRawCollections**(`namespace`, `options?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Write a raw collection namespace, with backup enabled by default.

#### Parameters

##### namespace

[`SteamCloudStorageNamespace`](../type-aliases/SteamCloudStorageNamespace.md)

##### options?

[`SteamWriteOptions`](../interfaces/SteamWriteOptions.md) = `{}`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>
