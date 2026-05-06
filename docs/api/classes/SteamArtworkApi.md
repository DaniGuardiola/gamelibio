[**gamelibio**](../README.md)

---

[gamelibio](../README.md) / SteamArtworkApi

# Class: SteamArtworkApi

High-level read API for Steam's cached app artwork paths.

## Constructors

### Constructor

> **new SteamArtworkApi**(`rootPath`): `SteamArtworkApi`

#### Parameters

##### rootPath

`string`

#### Returns

`SteamArtworkApi`

## Methods

### list()

> **list**(): `Promise`\<[`SteamArtworkPaths`](../interfaces/SteamArtworkPaths.md)[]\>

Read cached artwork paths for all apps.

#### Returns

`Promise`\<[`SteamArtworkPaths`](../interfaces/SteamArtworkPaths.md)[]\>

---

### app()

> **app**(`appId`): `Promise`\<[`SteamArtworkPaths`](../interfaces/SteamArtworkPaths.md)\>

Read cached artwork paths for one app.

#### Parameters

##### appId

`number`

#### Returns

`Promise`\<[`SteamArtworkPaths`](../interfaces/SteamArtworkPaths.md)\>
