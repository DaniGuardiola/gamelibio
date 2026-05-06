[**gamelibio**](../README.md)

***

[gamelibio](../README.md) / SteamMediaApi

# Class: SteamMediaApi

High-level read API for local Steam media.

## Constructors

### Constructor

> **new SteamMediaApi**(`rootPath`, `userId?`): `SteamMediaApi`

#### Parameters

##### rootPath

`string`

##### userId?

`string`

#### Returns

`SteamMediaApi`

## Methods

### screenshots()

> **screenshots**(`userId?`): `Promise`\<[`SteamScreenshot`](../interfaces/SteamScreenshot.md)[]\>

List screenshots across all apps for a user.

#### Parameters

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`SteamScreenshot`](../interfaces/SteamScreenshot.md)[]\>

***

### screenshotsForApp()

> **screenshotsForApp**(`appId`, `userId?`): `Promise`\<[`SteamScreenshot`](../interfaces/SteamScreenshot.md)[]\>

List screenshots for one app and user.

#### Parameters

##### appId

`number`

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`SteamScreenshot`](../interfaces/SteamScreenshot.md)[]\>
