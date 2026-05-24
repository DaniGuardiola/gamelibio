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

> **list**(`options?`): `Promise`\<[`SteamBackup`](../interfaces/SteamBackup.md)[]\>

List collection backups for a user, newest first.

#### Parameters

##### options?

[`SteamUserOptions`](../interfaces/SteamUserOptions.md) = `{}`

#### Returns

`Promise`\<[`SteamBackup`](../interfaces/SteamBackup.md)[]\>

---

### previewPrune()

> **previewPrune**(`options?`): `Promise`\<[`SteamBackup`](../interfaces/SteamBackup.md)[]\>

Preview collection backups that would be deleted by retention options.

#### Parameters

##### options?

[`SteamBackupPruneOptions`](../interfaces/SteamBackupPruneOptions.md) = `{}`

#### Returns

`Promise`\<[`SteamBackup`](../interfaces/SteamBackup.md)[]\>

---

### prune()

> **prune**(`options?`): `Promise`\<[`SteamBackup`](../interfaces/SteamBackup.md)[]\>

Delete collection backups that match retention options.

#### Parameters

##### options?

[`SteamBackupPruneOptions`](../interfaces/SteamBackupPruneOptions.md) = `{}`

#### Returns

`Promise`\<[`SteamBackup`](../interfaces/SteamBackup.md)[]\>

---

### restore()

> **restore**(`backupPath`, `options?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Restore one collection backup.

#### Parameters

##### backupPath

`string`

##### options?

[`SteamUserOptions`](../interfaces/SteamUserOptions.md) = `{}`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### restoreLatest()

> **restoreLatest**(`options?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Restore the newest collection backup.

#### Parameters

##### options?

[`SteamUserOptions`](../interfaces/SteamUserOptions.md) = `{}`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>
