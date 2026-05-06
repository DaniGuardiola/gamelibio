[**gamelibio**](../README.md)

***

[gamelibio](../README.md) / SteamShortcutsApi

# Class: SteamShortcutsApi

High-level read API for non-Steam shortcuts.

## Constructors

### Constructor

> **new SteamShortcutsApi**(`rootPath`, `userId?`): `SteamShortcutsApi`

#### Parameters

##### rootPath

`string`

##### userId?

`string`

#### Returns

`SteamShortcutsApi`

## Methods

### list()

> **list**(`userId?`): `Promise`\<[`SteamShortcut`](../interfaces/SteamShortcut.md)[]\>

List non-Steam shortcuts for a user.

#### Parameters

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`SteamShortcut`](../interfaces/SteamShortcut.md)[]\>

***

### raw()

> **raw**(`userId?`): `Promise`\<[`BinaryVdfObject`](../interfaces/BinaryVdfObject.md)\>

Read the raw parsed shortcuts.vdf object.

#### Parameters

##### userId?

`string` \| `undefined`

#### Returns

`Promise`\<[`BinaryVdfObject`](../interfaces/BinaryVdfObject.md)\>
