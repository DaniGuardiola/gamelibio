[**gamelibio**](../README.md)

***

[gamelibio](../README.md) / SteamCollectionEditor

# Class: SteamCollectionEditor

In-memory collection editor. Changes are written only when commit is called.

## Constructors

### Constructor

> **new SteamCollectionEditor**(`rootPath`, `userId`, `namespace`, `writeOptions?`): `SteamCollectionEditor`

#### Parameters

##### rootPath

`string`

##### userId

`string`

##### namespace

[`SteamCloudStorageNamespace`](../type-aliases/SteamCloudStorageNamespace.md)

##### writeOptions?

[`WriteOptions`](../interfaces/WriteOptions.md) = `{}`

#### Returns

`SteamCollectionEditor`

## Methods

### rawCollections()

> **rawCollections**(): [`SteamCloudStorageNamespace`](../type-aliases/SteamCloudStorageNamespace.md)

Return the current in-memory raw namespace.

#### Returns

[`SteamCloudStorageNamespace`](../type-aliases/SteamCloudStorageNamespace.md)

***

### collections()

> **collections**(): [`SteamCollection`](../interfaces/SteamCollection.md)[]

Return current in-memory clean collections.

#### Returns

[`SteamCollection`](../interfaces/SteamCollection.md)[]

***

### preview()

> **preview**(): [`CollectionEditPreview`](../interfaces/CollectionEditPreview.md)

Return a summary of changes currently staged in memory.

#### Returns

[`CollectionEditPreview`](../interfaces/CollectionEditPreview.md)

***

### diff()

> **diff**(): [`CollectionEditDiff`](../interfaces/CollectionEditDiff.md)

Return a detailed dry-run diff of current staged changes.

#### Returns

[`CollectionEditDiff`](../interfaces/CollectionEditDiff.md)

***

### create()

> **create**(`input`): `this`

Create a collection in memory.

#### Parameters

##### input

[`CreateCollectionInput`](../interfaces/CreateCollectionInput.md)

#### Returns

`this`

***

### rename()

> **rename**(`collectionRef`, `name`): `this`

Rename a collection in memory.

#### Parameters

##### collectionRef

`string`

##### name

`string`

#### Returns

`this`

***

### delete()

> **delete**(`collectionRef`): `this`

Soft-delete a collection in memory.

#### Parameters

##### collectionRef

`string`

#### Returns

`this`

***

### addApps()

> **addApps**(`collectionRef`, `appIds`): `this`

Add apps to a collection in memory.

#### Parameters

##### collectionRef

`string`

##### appIds

`number`[]

#### Returns

`this`

***

### removeApps()

> **removeApps**(`collectionRef`, `appIds`): `this`

Remove apps from a collection in memory.

#### Parameters

##### collectionRef

`string`

##### appIds

`number`[]

#### Returns

`this`

***

### commit()

> **commit**(`options?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Write current in-memory namespace to disk.

#### Parameters

##### options?

[`WriteOptions`](../interfaces/WriteOptions.md) = `{}`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

***

### \[asyncDispose\]()

> **\[asyncDispose\]**(): `Promise`\<`void`\>

Commit automatically when used with `await using`.

#### Returns

`Promise`\<`void`\>
