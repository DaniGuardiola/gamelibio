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

> **list**(`userId?`): `Promise`\<[`SteamCollection`](../interfaces/SteamCollection.md)[]\>

Read clean collection objects.

#### Parameters

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`SteamCollection`](../interfaces/SteamCollection.md)[]\>

---

### raw()

> **raw**(`userId?`): `Promise`\<[`SteamCloudStorageNamespace`](../type-aliases/SteamCloudStorageNamespace.md)\>

Read the raw collection namespace.

#### Parameters

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`SteamCloudStorageNamespace`](../type-aliases/SteamCloudStorageNamespace.md)\>

---

### export()

> **export**(`userId?`): `Promise`\<[`ExportedSteamCollections`](../interfaces/ExportedSteamCollections.md)\>

Export active collections to portable JSON data.

#### Parameters

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`ExportedSteamCollections`](../interfaces/ExportedSteamCollections.md)\>

---

### import()

> **import**(`data`, `options?`, `userId?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Import portable collection data and write immediately.

#### Parameters

##### data

[`ExportedSteamCollections`](../interfaces/ExportedSteamCollections.md)

##### options?

[`CollectionImportOptions`](../interfaces/CollectionImportOptions.md) & [`WriteOptions`](../interfaces/WriteOptions.md) = `{}`

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### create()

> **create**(`input`, `options?`, `userId?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Create a collection and write immediately.

#### Parameters

##### input

[`CreateCollectionInput`](../interfaces/CreateCollectionInput.md)

##### options?

[`WriteOptions`](../interfaces/WriteOptions.md) = `{}`

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### rename()

> **rename**(`collectionRef`, `name`, `options?`, `userId?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Rename a collection and write immediately.

#### Parameters

##### collectionRef

`string`

##### name

`string`

##### options?

[`WriteOptions`](../interfaces/WriteOptions.md) = `{}`

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### delete()

> **delete**(`collectionRef`, `options?`, `userId?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Soft-delete a collection and write immediately.

#### Parameters

##### collectionRef

`string`

##### options?

[`WriteOptions`](../interfaces/WriteOptions.md) = `{}`

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### addApps()

> **addApps**(`collectionRef`, `appIds`, `options?`, `userId?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Add apps to a collection and write immediately.

#### Parameters

##### collectionRef

`string`

##### appIds

`number`[]

##### options?

[`WriteOptions`](../interfaces/WriteOptions.md) = `{}`

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### removeApps()

> **removeApps**(`collectionRef`, `appIds`, `options?`, `userId?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Remove apps from a collection and write immediately.

#### Parameters

##### collectionRef

`string`

##### appIds

`number`[]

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

[`BatchEdit`](../type-aliases/BatchEdit.md)

##### options?

[`WriteOptions`](../interfaces/WriteOptions.md) = `{}`

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### preview()

> **preview**(`edit`, `options?`, `userId?`): `Promise`\<[`CollectionEditPreview`](../interfaces/CollectionEditPreview.md)\>

Preview multiple edits without writing them.

#### Parameters

##### edit

[`BatchEdit`](../type-aliases/BatchEdit.md)

##### options?

[`WriteOptions`](../interfaces/WriteOptions.md) = `{}`

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`CollectionEditPreview`](../interfaces/CollectionEditPreview.md)\>

---

### diff()

> **diff**(`edit`, `options?`, `userId?`): `Promise`\<[`CollectionEditDiff`](../interfaces/CollectionEditDiff.md)\>

Return a detailed dry-run diff without writing.

#### Parameters

##### edit

[`BatchEdit`](../type-aliases/BatchEdit.md)

##### options?

[`WriteOptions`](../interfaces/WriteOptions.md) = `{}`

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`CollectionEditDiff`](../interfaces/CollectionEditDiff.md)\>

---

### edit()

> **edit**(`options?`, `userId?`): `Promise`\<[`SteamCollectionEditor`](SteamCollectionEditor.md)\>

Start an explicit in-memory edit session. Compatible with `await using`.

#### Parameters

##### options?

[`WriteOptions`](../interfaces/WriteOptions.md) = `{}`

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`SteamCollectionEditor`](SteamCollectionEditor.md)\>
