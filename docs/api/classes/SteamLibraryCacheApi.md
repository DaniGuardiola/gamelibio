[**gamelibio**](../README.md)

---

[gamelibio](../README.md) / SteamLibraryCacheApi

# Class: SteamLibraryCacheApi

High-level read API for Steam's per-user library cache.

## Constructors

### Constructor

> **new SteamLibraryCacheApi**(`rootPath`, `userId?`): `SteamLibraryCacheApi`

#### Parameters

##### rootPath

`string`

##### userId?

`string`

#### Returns

`SteamLibraryCacheApi`

## Methods

### list()

> **list**(`options?`): `Promise`\<[`SteamLibraryCacheEntry`](../interfaces/SteamLibraryCacheEntry.md)[]\>

Read all per-app library cache entries for a user.

#### Parameters

##### options?

[`SteamUserOptions`](../interfaces/SteamUserOptions.md) = `{}`

#### Returns

`Promise`\<[`SteamLibraryCacheEntry`](../interfaces/SteamLibraryCacheEntry.md)[]\>

---

### app()

> **app**(`appId`, `options?`): `Promise`\<[`SteamLibraryCacheEntry`](../interfaces/SteamLibraryCacheEntry.md) \| `undefined`\>

Read one per-app library cache entry for a user.

#### Parameters

##### appId

`number`

##### options?

[`SteamUserOptions`](../interfaces/SteamUserOptions.md) = `{}`

#### Returns

`Promise`\<[`SteamLibraryCacheEntry`](../interfaces/SteamLibraryCacheEntry.md) \| `undefined`\>

---

### achievementProgress()

> **achievementProgress**(`options?`): `Promise`\<[`SteamAchievementProgress`](../interfaces/SteamAchievementProgress.md)[]\>

Read global achievement progress cache for a user.

#### Parameters

##### options?

[`SteamUserOptions`](../interfaces/SteamUserOptions.md) = `{}`

#### Returns

`Promise`\<[`SteamAchievementProgress`](../interfaces/SteamAchievementProgress.md)[]\>
