[**gamelibio**](../README.md)

***

[gamelibio](../README.md) / CollectionEditDiff

# Interface: CollectionEditDiff

Detailed dry-run diff for collection edits.

## Extends

- [`CollectionEditPreview`](CollectionEditPreview.md)

## Properties

### created

> **created**: [`SteamCollection`](SteamCollection.md)[]

#### Inherited from

[`CollectionEditPreview`](CollectionEditPreview.md).[`created`](CollectionEditPreview.md#created)

***

### deleted

> **deleted**: [`SteamCollection`](SteamCollection.md)[]

#### Inherited from

[`CollectionEditPreview`](CollectionEditPreview.md).[`deleted`](CollectionEditPreview.md#deleted)

***

### renamed

> **renamed**: `object`[]

#### before

> **before**: [`SteamCollection`](SteamCollection.md)

#### after

> **after**: [`SteamCollection`](SteamCollection.md)

#### Inherited from

[`CollectionEditPreview`](CollectionEditPreview.md).[`renamed`](CollectionEditPreview.md#renamed)

***

### appChanges

> **appChanges**: `object`[]

#### before

> **before**: [`SteamCollection`](SteamCollection.md)

#### after

> **after**: [`SteamCollection`](SteamCollection.md)

#### addedAppIds

> **addedAppIds**: `number`[]

#### removedAppIds

> **removedAppIds**: `number`[]

#### Inherited from

[`CollectionEditPreview`](CollectionEditPreview.md).[`appChanges`](CollectionEditPreview.md#appchanges)

***

### changed

> **changed**: `boolean`

***

### before

> **before**: [`SteamCollection`](SteamCollection.md)[]

***

### after

> **after**: [`SteamCollection`](SteamCollection.md)[]

***

### rawBefore

> **rawBefore**: [`SteamCloudStorageNamespace`](../type-aliases/SteamCloudStorageNamespace.md)

***

### rawAfter

> **rawAfter**: [`SteamCloudStorageNamespace`](../type-aliases/SteamCloudStorageNamespace.md)
