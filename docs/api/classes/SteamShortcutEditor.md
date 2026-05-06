[**gamelibio**](../README.md)

---

[gamelibio](../README.md) / SteamShortcutEditor

# Class: SteamShortcutEditor

In-memory shortcut editor. Changes are written only when commit is called.

## Constructors

### Constructor

> **new SteamShortcutEditor**(`rootPath`, `userId`, `shortcuts`, `writeOptions?`): `SteamShortcutEditor`

#### Parameters

##### rootPath

`string`

##### userId

`string`

##### shortcuts

[`SteamShortcut`](../interfaces/SteamShortcut.md)[]

##### writeOptions?

[`WriteOptions`](../interfaces/WriteOptions.md) = `{}`

#### Returns

`SteamShortcutEditor`

## Methods

### shortcuts()

> **shortcuts**(): [`SteamShortcut`](../interfaces/SteamShortcut.md)[]

Return current in-memory shortcuts.

#### Returns

[`SteamShortcut`](../interfaces/SteamShortcut.md)[]

---

### create()

> **create**(`input`): `this`

Create a shortcut in memory.

#### Parameters

##### input

[`CreateShortcutInput`](../interfaces/CreateShortcutInput.md)

#### Returns

`this`

---

### update()

> **update**(`appId`, `patch`): `this`

Update a shortcut in memory by app id.

#### Parameters

##### appId

`number`

##### patch

[`UpdateShortcutInput`](../type-aliases/UpdateShortcutInput.md)

#### Returns

`this`

---

### delete()

> **delete**(`appId`): `this`

Delete a shortcut in memory by app id.

#### Parameters

##### appId

`number`

#### Returns

`this`

---

### commit()

> **commit**(`options?`): `Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

Write current in-memory shortcuts to disk.

#### Parameters

##### options?

[`WriteOptions`](../interfaces/WriteOptions.md) = `{}`

#### Returns

`Promise`\<[`WriteResult`](../interfaces/WriteResult.md)\>

---

### \[asyncDispose\]()

> **\[asyncDispose\]**(): `Promise`\<`void`\>

Commit automatically when used with `await using`.

#### Returns

`Promise`\<`void`\>
