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

> **list**(`options?`): `Promise`\<[`SteamShortcut`](../interfaces/SteamShortcut.md)[]\>

List non-Steam shortcuts for a user.

#### Parameters

##### options?

[`SteamUserOptions`](../interfaces/SteamUserOptions.md) = `{}`

#### Returns

`Promise`\<[`SteamShortcut`](../interfaces/SteamShortcut.md)[]\>

---

### raw()

> **raw**(`options?`): `Promise`\<[`BinaryVdfObject`](../interfaces/BinaryVdfObject.md)\>

Read the raw parsed shortcuts.vdf object.

#### Parameters

##### options?

[`SteamUserOptions`](../interfaces/SteamUserOptions.md) = `{}`

#### Returns

`Promise`\<[`BinaryVdfObject`](../interfaces/BinaryVdfObject.md)\>

---

### listBackups()

> **listBackups**(`options?`): `Promise`\<[`SteamBackup`](../interfaces/SteamBackup.md)[]\>

List shortcut backups for a user, newest first.

#### Parameters

##### options?

[`SteamUserOptions`](../interfaces/SteamUserOptions.md) = `{}`

#### Returns

`Promise`\<[`SteamBackup`](../interfaces/SteamBackup.md)[]\>

---

### previewBackupPrune()

> **previewBackupPrune**(`options?`): `Promise`\<[`SteamBackup`](../interfaces/SteamBackup.md)[]\>

Preview shortcut backups that would be deleted by retention options.

#### Parameters

##### options?

[`SteamBackupPruneOptions`](../interfaces/SteamBackupPruneOptions.md) = `{}`

#### Returns

`Promise`\<[`SteamBackup`](../interfaces/SteamBackup.md)[]\>

---

### pruneBackups()

> **pruneBackups**(`options?`): `Promise`\<[`SteamBackup`](../interfaces/SteamBackup.md)[]\>

Delete shortcut backups that match retention options.

#### Parameters

##### options?

[`SteamBackupPruneOptions`](../interfaces/SteamBackupPruneOptions.md) = `{}`

#### Returns

`Promise`\<[`SteamBackup`](../interfaces/SteamBackup.md)[]\>

---

### restoreBackup()

> **restoreBackup**(`backupPath`, `options?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Restore one shortcut backup.

#### Parameters

##### backupPath

`string`

##### options?

[`SteamUserOptions`](../interfaces/SteamUserOptions.md) = `{}`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### restoreLatestBackup()

> **restoreLatestBackup**(`options?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Restore the newest shortcut backup.

#### Parameters

##### options?

[`SteamUserOptions`](../interfaces/SteamUserOptions.md) = `{}`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### create()

> **create**(`input`, `options?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Create a shortcut and write immediately.

#### Parameters

##### input

[`CreateShortcutInput`](../interfaces/CreateShortcutInput.md)

##### options?

[`SteamWriteOptions`](../interfaces/SteamWriteOptions.md) = `{}`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### update()

> **update**(`appId`, `patch`, `options?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Update a shortcut and write immediately.

#### Parameters

##### appId

`number`

##### patch

[`UpdateShortcutInput`](../type-aliases/UpdateShortcutInput.md)

##### options?

[`SteamWriteOptions`](../interfaces/SteamWriteOptions.md) = `{}`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### delete()

> **delete**(`appId`, `options?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Delete a shortcut and write immediately.

#### Parameters

##### appId

`number`

##### options?

[`SteamWriteOptions`](../interfaces/SteamWriteOptions.md) = `{}`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### batch()

> **batch**(`edit`, `options?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Run multiple edits in memory and write once at the end.

#### Parameters

##### edit

[`ShortcutBatchEdit`](../type-aliases/ShortcutBatchEdit.md)

##### options?

[`SteamWriteOptions`](../interfaces/SteamWriteOptions.md) = `{}`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### edit()

> **edit**(`options?`): `Promise`\<[`SteamShortcutEditor`](SteamShortcutEditor.md)\>

Start an explicit in-memory edit session. Compatible with `await using`.

#### Parameters

##### options?

[`SteamWriteOptions`](../interfaces/SteamWriteOptions.md) = `{}`

#### Returns

`Promise`\<[`SteamShortcutEditor`](SteamShortcutEditor.md)\>
