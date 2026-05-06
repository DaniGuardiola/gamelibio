[**gamelibio**](../README.md)

---

[gamelibio](../README.md) / SteamBackupsApi

# Class: SteamBackupsApi

High-level API for collection backups.

## Constructors

### Constructor

> **new SteamBackupsApi**(`rootPath`, `userId`): `SteamBackupsApi`

#### Parameters

##### rootPath

`string`

##### userId

`string` \| `undefined`

#### Returns

`SteamBackupsApi`

## Methods

### list()

> **list**(`userId?`): `Promise`\<[`SteamBackup`](../interfaces/SteamBackup.md)[]\>

List collection backups for a user, newest first.

#### Parameters

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`SteamBackup`](../interfaces/SteamBackup.md)[]\>

---

### previewPrune()

> **previewPrune**(`options?`, `userId?`): `Promise`\<[`SteamBackup`](../interfaces/SteamBackup.md)[]\>

Preview collection backups that would be deleted by retention options.

#### Parameters

##### options?

[`BackupPruneOptions`](../interfaces/BackupPruneOptions.md) = `{}`

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`SteamBackup`](../interfaces/SteamBackup.md)[]\>

---

### prune()

> **prune**(`options?`, `userId?`): `Promise`\<[`SteamBackup`](../interfaces/SteamBackup.md)[]\>

Delete collection backups that match retention options.

#### Parameters

##### options?

[`BackupPruneOptions`](../interfaces/BackupPruneOptions.md) = `{}`

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`SteamBackup`](../interfaces/SteamBackup.md)[]\>

---

### restore()

> **restore**(`backupPath`, `userId?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Restore one collection backup.

#### Parameters

##### backupPath

`string`

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### restoreLatest()

> **restoreLatest**(`userId?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Restore the newest collection backup.

#### Parameters

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>
