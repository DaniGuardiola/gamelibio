[**gamelibio**](../README.md)

---

[gamelibio](../README.md) / SteamShortcutsApi

# Class: SteamShortcutsApi

High-level read API for non-Steam shortcuts.

## Constructors

### Constructor

> **new SteamShortcutsApi**(`rootPath`, `userId?`, `backupOnWrite?`): `SteamShortcutsApi`

#### Parameters

##### rootPath

`string`

##### userId?

`string`

##### backupOnWrite?

`boolean` = `true`

#### Returns

`SteamShortcutsApi`

## Methods

### list()

> **list**(`userId?`): `Promise`\<[`SteamShortcut`](../interfaces/SteamShortcut.md)[]\>

List non-Steam shortcuts for a user.

#### Parameters

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`SteamShortcut`](../interfaces/SteamShortcut.md)[]\>

---

### raw()

> **raw**(`userId?`): `Promise`\<[`BinaryVdfObject`](../interfaces/BinaryVdfObject.md)\>

Read the raw parsed shortcuts.vdf object.

#### Parameters

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`BinaryVdfObject`](../interfaces/BinaryVdfObject.md)\>

---

### listBackups()

> **listBackups**(`userId?`): `Promise`\<[`SteamBackup`](../interfaces/SteamBackup.md)[]\>

List shortcut backups for a user, newest first.

#### Parameters

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`SteamBackup`](../interfaces/SteamBackup.md)[]\>

---

### previewBackupPrune()

> **previewBackupPrune**(`options?`, `userId?`): `Promise`\<[`SteamBackup`](../interfaces/SteamBackup.md)[]\>

Preview shortcut backups that would be deleted by retention options.

#### Parameters

##### options?

[`BackupPruneOptions`](../interfaces/BackupPruneOptions.md) = `{}`

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`SteamBackup`](../interfaces/SteamBackup.md)[]\>

---

### pruneBackups()

> **pruneBackups**(`options?`, `userId?`): `Promise`\<[`SteamBackup`](../interfaces/SteamBackup.md)[]\>

Delete shortcut backups that match retention options.

#### Parameters

##### options?

[`BackupPruneOptions`](../interfaces/BackupPruneOptions.md) = `{}`

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`SteamBackup`](../interfaces/SteamBackup.md)[]\>

---

### restoreBackup()

> **restoreBackup**(`backupPath`, `userId?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Restore one shortcut backup.

#### Parameters

##### backupPath

`string`

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### restoreLatestBackup()

> **restoreLatestBackup**(`userId?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Restore the newest shortcut backup.

#### Parameters

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### create()

> **create**(`input`, `options?`, `userId?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Create a shortcut and write immediately.

#### Parameters

##### input

[`CreateShortcutInput`](../interfaces/CreateShortcutInput.md)

##### options?

[`WriteOptions`](../interfaces/WriteOptions.md) = `{}`

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### update()

> **update**(`appId`, `patch`, `options?`, `userId?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Update a shortcut and write immediately.

#### Parameters

##### appId

`number`

##### patch

[`UpdateShortcutInput`](../type-aliases/UpdateShortcutInput.md)

##### options?

[`WriteOptions`](../interfaces/WriteOptions.md) = `{}`

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### delete()

> **delete**(`appId`, `options?`, `userId?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Delete a shortcut and write immediately.

#### Parameters

##### appId

`number`

##### options?

[`WriteOptions`](../interfaces/WriteOptions.md) = `{}`

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### batch()

> **batch**(`edit`, `options?`, `userId?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Run multiple edits in memory and write once at the end.

#### Parameters

##### edit

[`ShortcutBatchEdit`](../type-aliases/ShortcutBatchEdit.md)

##### options?

[`WriteOptions`](../interfaces/WriteOptions.md) = `{}`

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### edit()

> **edit**(`options?`, `userId?`): `Promise`\<[`SteamShortcutEditor`](SteamShortcutEditor.md)\>

Start an explicit in-memory edit session. Compatible with `await using`.

#### Parameters

##### options?

[`WriteOptions`](../interfaces/WriteOptions.md) = `{}`

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`SteamShortcutEditor`](SteamShortcutEditor.md)\>
