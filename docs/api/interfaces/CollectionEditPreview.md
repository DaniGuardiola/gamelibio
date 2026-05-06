[**gamelibio**](../README.md)

***

[gamelibio](../README.md) / CollectionEditPreview

# Interface: CollectionEditPreview

Summary of collection changes between two in-memory states.

## Extended by

- [`CollectionEditDiff`](CollectionEditDiff.md)

## Properties

### created

> **created**: [`SteamCollection`](SteamCollection.md)[]

***

### deleted

> **deleted**: [`SteamCollection`](SteamCollection.md)[]

***

### renamed

> **renamed**: `object`[]

#### before

> **before**: [`SteamCollection`](SteamCollection.md)

#### after

> **after**: [`SteamCollection`](SteamCollection.md)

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
