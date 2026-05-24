[**gamelibio**](../README.md)

---

[gamelibio](../README.md) / SteamCollectionsApi

# Class: SteamCollectionsApi

High-level collection API. Methods write immediately unless used inside batch/edit.

## Constructors

### Constructor

> **new SteamCollectionsApi**(`rootPath`, `userId`, `backupOnWrite`): `SteamCollectionsApi`

#### Parameters

##### rootPath

`string`

##### userId

`string` \| `undefined`

##### backupOnWrite

`boolean`

#### Returns

`SteamCollectionsApi`

## Methods

### list()

> **list**(`options?`): `Promise`\<[`SteamCollection`](../interfaces/SteamCollection.md)[]\>

Read clean collection objects.

#### Parameters

##### options?

[`SteamUserOptions`](../interfaces/SteamUserOptions.md) = `{}`

#### Returns

`Promise`\<[`SteamCollection`](../interfaces/SteamCollection.md)[]\>

---

### raw()

> **raw**(`options?`): `Promise`\<[`SteamCloudStorageNamespace`](../type-aliases/SteamCloudStorageNamespace.md)\>

Read the raw collection namespace.

#### Parameters

##### options?

[`SteamUserOptions`](../interfaces/SteamUserOptions.md) = `{}`

#### Returns

`Promise`\<[`SteamCloudStorageNamespace`](../type-aliases/SteamCloudStorageNamespace.md)\>

---

### export()

> **export**(`options?`): `Promise`\<[`ExportedSteamCollections`](../interfaces/ExportedSteamCollections.md)\>

Export active collections to portable JSON data.

#### Parameters

##### options?

[`SteamUserOptions`](../interfaces/SteamUserOptions.md) = `{}`

#### Returns

`Promise`\<[`ExportedSteamCollections`](../interfaces/ExportedSteamCollections.md)\>

---

### import()

> **import**(`data`, `options?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Import portable collection data and write immediately.

#### Parameters

##### data

[`ExportedSteamCollections`](../interfaces/ExportedSteamCollections.md)

##### options?

[`SteamCollectionImportOptions`](../interfaces/SteamCollectionImportOptions.md) = `{}`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### create()

> **create**(`input`, `options?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Create a collection and write immediately.

#### Parameters

##### input

[`CreateCollectionInput`](../interfaces/CreateCollectionInput.md)

##### options?

[`SteamWriteOptions`](../interfaces/SteamWriteOptions.md) = `{}`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### rename()

> **rename**(`collectionRef`, `name`, `options?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Rename a collection and write immediately.

#### Parameters

##### collectionRef

`string`

##### name

`string`

##### options?

[`SteamWriteOptions`](../interfaces/SteamWriteOptions.md) = `{}`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### delete()

> **delete**(`collectionRef`, `options?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Soft-delete a collection and write immediately.

#### Parameters

##### collectionRef

`string`

##### options?

[`SteamWriteOptions`](../interfaces/SteamWriteOptions.md) = `{}`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### addApps()

> **addApps**(`collectionRef`, `appIds`, `options?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Add apps to a collection and write immediately.

#### Parameters

##### collectionRef

`string`

##### appIds

`number`[]

##### options?

[`SteamWriteOptions`](../interfaces/SteamWriteOptions.md) = `{}`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### removeApps()

> **removeApps**(`collectionRef`, `appIds`, `options?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Remove apps from a collection and write immediately.

#### Parameters

##### collectionRef

`string`

##### appIds

`number`[]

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

[`BatchEdit`](../type-aliases/BatchEdit.md)

##### options?

[`SteamWriteOptions`](../interfaces/SteamWriteOptions.md) = `{}`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### preview()

> **preview**(`edit`, `options?`): `Promise`\<[`CollectionEditPreview`](../interfaces/CollectionEditPreview.md)\>

Preview multiple edits without writing them.

#### Parameters

##### edit

[`BatchEdit`](../type-aliases/BatchEdit.md)

##### options?

[`SteamWriteOptions`](../interfaces/SteamWriteOptions.md) = `{}`

#### Returns

`Promise`\<[`CollectionEditPreview`](../interfaces/CollectionEditPreview.md)\>

---

### diff()

> **diff**(`edit`, `options?`): `Promise`\<[`CollectionEditDiff`](../interfaces/CollectionEditDiff.md)\>

Return a detailed dry-run diff without writing.

#### Parameters

##### edit

[`BatchEdit`](../type-aliases/BatchEdit.md)

##### options?

[`SteamWriteOptions`](../interfaces/SteamWriteOptions.md) = `{}`

#### Returns

`Promise`\<[`CollectionEditDiff`](../interfaces/CollectionEditDiff.md)\>

---

### edit()

> **edit**(`options?`): `Promise`\<[`SteamCollectionEditor`](SteamCollectionEditor.md)\>

Start an explicit in-memory edit session. Compatible with `await using`.

#### Parameters

##### options?

[`SteamWriteOptions`](../interfaces/SteamWriteOptions.md) = `{}`

#### Returns

`Promise`\<[`SteamCollectionEditor`](SteamCollectionEditor.md)\>
