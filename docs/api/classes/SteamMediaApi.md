[**gamelibio**](../README.md)

---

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

> **screenshots**(`options?`): `Promise`\<[`SteamScreenshot`](../interfaces/SteamScreenshot.md)[]\>

List screenshots across all apps for a user.

#### Parameters

##### options?

[`SteamUserOptions`](../interfaces/SteamUserOptions.md) = `{}`

#### Returns

`Promise`\<[`SteamScreenshot`](../interfaces/SteamScreenshot.md)[]\>

---

### screenshotsForApp()

> **screenshotsForApp**(`appId`, `options?`): `Promise`\<[`SteamScreenshot`](../interfaces/SteamScreenshot.md)[]\>

List screenshots for one app and user.

#### Parameters

##### appId

`number`

##### options?

[`SteamUserOptions`](../interfaces/SteamUserOptions.md) = `{}`

#### Returns

`Promise`\<[`SteamScreenshot`](../interfaces/SteamScreenshot.md)[]\>

---

### recordings()

> **recordings**(`options?`): `Promise`\<[`SteamRecording`](../interfaces/SteamRecording.md)[]\>

List game recordings across all apps for a user.

#### Parameters

##### options?

[`SteamUserOptions`](../interfaces/SteamUserOptions.md) = `{}`

#### Returns

`Promise`\<[`SteamRecording`](../interfaces/SteamRecording.md)[]\>

---

### recordingsForApp()

> **recordingsForApp**(`appId`, `options?`): `Promise`\<[`SteamRecording`](../interfaces/SteamRecording.md)[]\>

List game recordings for one app and user.

#### Parameters

##### appId

`number`

##### options?

[`SteamUserOptions`](../interfaces/SteamUserOptions.md) = `{}`

#### Returns

`Promise`\<[`SteamRecording`](../interfaces/SteamRecording.md)[]\>
