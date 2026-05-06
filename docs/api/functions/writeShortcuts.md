[**gamelibio**](../README.md)

***

[gamelibio](../README.md) / writeShortcuts

# Function: writeShortcuts()

> **writeShortcuts**(`rootPath`, `userId`, `shortcuts`, `options?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Write non-Steam shortcuts to disk, creating a backup unless disabled.

## Parameters

### rootPath

`string`

### userId

`string`

### shortcuts

[`SteamShortcut`](../interfaces/SteamShortcut.md)[]

### options?

[`WriteOptions`](../interfaces/WriteOptions.md) = `{}`

## Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>
