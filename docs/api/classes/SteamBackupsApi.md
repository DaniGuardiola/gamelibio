[**gamelibio**](../README.md)

***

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

***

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

***

### restoreLatest()

> **restoreLatest**(`userId?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Restore the newest collection backup.

#### Parameters

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>
